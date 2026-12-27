import { NOOK_CONFIG } from '../config/nook.config.js';
import { uniqueToken } from '../data/factory.js';
import { grantNookPermissions, resetNookAppState } from '../helpers/adb.js';
import { expect, test } from '../helpers/nook-test.js';

test.describe(
  '01 — Login & Auth (PIN Setup, Lock/Unlock, Today at a Glance, Navigation)',
  { tag: ['@smoke', '@p0', '@auth'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    test('fresh install 6-digit PIN setup unlocks to Home and disables FLAG_SECURE', async ({
      device,
      lockPage,
      homePage,
      settingsPage,
    }) => {
      resetNookAppState(device.id);
      await device.launchApp(NOOK_CONFIG.appPackage);

      await lockPage.setupNewPin(NOOK_CONFIG.testPin);
      await homePage.expectLoaded();
      await homePage.expectTodayAtAGlance();

      // Disable Screenshot Protection (FLAG_SECURE) & set Auto-Lock to 5 min for downstream specs
      await homePage.openMoreItem('Settings & Themes');
      await settingsPage.expectLoaded();
      await settingsPage.disableScreenshotProtection();
      await settingsPage.setAutoLock('5 min');
    });

    test('returning launch rejects wrong PIN and unlocks with valid 6-digit PIN', async ({
      device,
      lockPage,
      homePage,
    }) => {
      grantNookPermissions(device.id);

      await lockPage.expectLaunchScreen();
      await lockPage.openPinPadFromLaunch();

      await lockPage.enterDigits(NOOK_CONFIG.wrongPin);
      await lockPage.expectIncorrectPinError();

      await lockPage.enterDigits(NOOK_CONFIG.testPin);
      await homePage.expectLoaded();
    });

    test('Home Today at a Glance, Scratchpad, 12-module launcher, More sheet, and Lock Now', async ({
      screen,
      lockPage,
      homePage,
      settingsPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.expectLoaded();
      await homePage.expectTodayAtAGlance();

      const scratchNote = `Parking Slot ${uniqueToken('SCR')}`;
      await homePage.writeScratchpad(scratchNote);
      await expect(screen.getByText(scratchNote, { exact: false }).first()).toBeVisible();
      await homePage.clearScratchpad();

      for (const label of [
        'Sticky Notes',
        'Tasks',
        'Fitness',
        'Calendar',
        'Journal',
        'Automotive',
      ]) {
        const tile = screen.getByText(label, { exact: true }).first();
        await tile.scrollIntoViewIfNeeded({ maxSwipes: 6, direction: 'up' });
        await expect(tile).toBeVisible();
      }

      await homePage.openMoreMenu();
      await expect(screen.getByText('Archive', { exact: true })).toBeVisible();
      await expect(screen.getByText('Trash', { exact: true })).toBeVisible();
      await expect(screen.getByText('Settings & Themes', { exact: true })).toBeVisible();

      await screen.getByText('Settings & Themes', { exact: true }).tap();
      await settingsPage.expectLoaded();
      await settingsPage.lockNow();

      await lockPage.expectLaunchScreen();
    });

    test(
      'Home Edit mode customize/reset categories and Today at a Glance quick-jump pills',
      { tag: ['@regression'] },
      async ({ lockPage, homePage, tasksPage, fitnessPage }) => {
        await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
        await homePage.goHome();

        // Enter Home Edit mode -> verify Customize Categories -> Reset -> exit Edit mode
        await homePage.toggleHomeEditMode();
        await homePage.expectEditModeAndReset();
        await homePage.toggleHomeEditMode();

        // Tap Today at a Glance quick-jump pills (TASKS -> Tasks, FITNESS -> Fitness)
        await homePage.tapGlancePill('TASKS');
        await tasksPage.expectLoaded();

        await homePage.goHome();
        await homePage.tapGlancePill('FITNESS');
        await fitnessPage.expectLoaded();
      }
    );
  }
);
