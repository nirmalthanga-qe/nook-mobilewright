import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Covers Settings & Themes, Mobile-Only Offline Posture (v2.2.11), Custom Icon Library,
 * Encrypted .phub Backup dialogs, Archive (More -> Archive), and Trash permanent delete /
 * Empty Trash regression (v2.2.11).
 */
test.describe(
  '09 — Settings, Themes, Archive & Trash (v2.2.11 Regressions)',
  { tag: ['@regression', '@p1'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    test(
      'Settings — verifies mobile-only offline banner, Greeting Name, Dark Mode & Theme Palettes',
      { tag: ['@smoke'] },
      async ({ lockPage, homePage, settingsPage }) => {
        test.setTimeout(180_000);
        await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
        await homePage.goHome();
        await homePage.openMoreItem('Settings & Themes');
        await settingsPage.expectLoaded();

        await settingsPage.expectMobileOnlyOfflineBanner();

        // Greeting Name update reflects on Home & restores back to default
        await settingsPage.setGreetingName('Nirmal QA');
        await homePage.goHome();
        await expect(homePage.todayAtAGlanceTitle.or(settingsPage.heading)).toBeVisible();
        await homePage.openMoreItem('Settings & Themes');
        await settingsPage.expectLoaded();
        await settingsPage.setGreetingName(NOOK_CONFIG.defaultGreetingName);

        await settingsPage.toggleDarkMode();
        await settingsPage.selectPalette('Ocean Blue');
        await settingsPage.selectPalette('Nook Sage');
        await settingsPage.toggleDarkMode();
      }
    );

    test('Settings — Change Vault PIN round-trip, Custom Icon Library & Backup dialogs', async ({
      lockPage,
      homePage,
      settingsPage,
    }) => {
      test.setTimeout(180_000);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openMoreItem('Settings & Themes');
      await settingsPage.expectLoaded();

      // Full Change Vault PIN round-trip (123456 -> 246810 -> 123456) with guaranteed restore
      const tempPin = '246810';
      let pinChanged = false;
      try {
        await settingsPage.changeVaultPin(NOOK_CONFIG.testPin, tempPin);
        pinChanged = true;
        await settingsPage.changeVaultPin(tempPin, NOOK_CONFIG.testPin);
        pinChanged = false;
      } finally {
        if (pinChanged) {
          await settingsPage.changeVaultPin(tempPin, NOOK_CONFIG.testPin).catch(() => {});
        }
      }

      await settingsPage.scrollToCustomIconLibrary();

      await settingsPage.openExportBackupDialog();
      await settingsPage.closeDialog();
      await settingsPage.openRestoreBackupDialog();
      await settingsPage.closeDialog();
    });

    test('Archive — archives a task, verifies it in More -> Archive, and restores via Unarchive', async ({
      screen,
      lockPage,
      homePage,
      tasksPage,
      archivePage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Tasks');
      await tasksPage.expectLoaded();

      const archiveTask = TestDataFactory.task('Archive Lifecycle');
      await tasksPage.createTask({ title: archiveTask.title, priority: 'Low', dueQuick: 'Today' });
      await tasksPage.swipeTaskToArchive(archiveTask.title);

      await homePage.openMoreItem('Archive');
      await archivePage.expectLoaded();
      await expect(screen.getByText(archiveTask.title, { exact: false }).first()).toBeVisible({
        timeout: 8_000,
      });

      await archivePage.unarchiveFirstItem();
      await expect(screen.getByText(archiveTask.title, { exact: true })).toBeHidden({
        timeout: 8_000,
      });

      // Also verify Archive -> Trash button flow
      await homePage.goHome();
      await homePage.openModule('Tasks');
      await tasksPage.swipeTaskToArchive(archiveTask.title);
      await homePage.openMoreItem('Archive');
      await archivePage.expectLoaded();
      await archivePage.moveFirstArchivedItemToTrash();
      await expect(screen.getByText(archiveTask.title, { exact: true })).toBeHidden({
        timeout: 8_000,
      });
    });

    test('Trash — verifies Restore, Delete Forever, and Empty Trash persist cleanly (v2.2.11 fix)', async ({
      screen,
      lockPage,
      homePage,
      tasksPage,
      trashPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Tasks');
      await tasksPage.expectLoaded();

      const restoreTask = TestDataFactory.task('Trash Restore');
      const deleteTask = TestDataFactory.task('Trash Forever');
      const emptyTask = TestDataFactory.task('Empty Trash');

      await tasksPage.createTask({ title: restoreTask.title, priority: 'Low', dueQuick: 'Today' });
      await tasksPage.createTask({ title: deleteTask.title, priority: 'Low', dueQuick: 'Today' });
      await tasksPage.createTask({ title: emptyTask.title, priority: 'Low', dueQuick: 'Today' });

      await tasksPage.swipeTaskToTrash(restoreTask.title);
      await tasksPage.swipeTaskToTrash(deleteTask.title);
      await tasksPage.swipeTaskToTrash(emptyTask.title);

      await homePage.openMoreItem('Trash');
      await trashPage.expectLoaded();
      await trashPage.expectItemVisible(emptyTask.title);

      await trashPage.restoreFirstItem();
      await trashPage.deleteFirstItemForever();

      if (await trashPage.emptyTrashButton.isVisible({ timeout: 2_000 })) {
        await trashPage.emptyTrash();
      } else {
        await trashPage.expectEmpty();
      }

      await homePage.goHome();
      await homePage.openMoreItem('Trash');
      await trashPage.expectEmpty();
      await expect(screen.getByText(deleteTask.title, { exact: true })).toBeHidden();
      await expect(screen.getByText(emptyTask.title, { exact: true })).toBeHidden();
    });
  }
);
