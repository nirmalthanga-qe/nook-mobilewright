import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { resetNookAppState } from '../helpers/adb.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Enterprise mobile edge-case & security tests:
 * - Cold process kill & relaunch persistence (encrypted SQLite survives restart)
 * - Tamil Unicode, Emoji & long-text AES-256 round-trip encryption
 * - Immediate Auto-Lock when backgrounding via Android HOME button
 * - Brute-force 5x wrong PIN lockout cooldown timer enforcement (isolated clean state)
 */
test.describe(
  '10 — Mobile Edge Cases, Persistence & Security',
  { tag: ['@security', '@regression', '@edge'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    test('encrypted Sticky Note survives full cold kill and relaunch', async ({
      device,
      lockPage,
      homePage,
      stickyNotesPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Sticky Notes');
      await stickyNotesPage.expectLoaded();

      const persistNote = TestDataFactory.stickyNote({ body: 'Cold restart AES-256 SQLite check' });
      await stickyNotesPage.createStickyNote(persistNote.title, persistNote.body);

      // Force-stop & cold relaunch Nook
      await device.terminateApp(NOOK_CONFIG.appPackage);
      await device.launchApp(NOOK_CONFIG.appPackage);

      await lockPage.unlockWithPin(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Sticky Notes');
      await stickyNotesPage.expectLoaded();

      const persisted = await stickyNotesPage.scrollToText(persistNote.title, {
        exact: false,
        maxSwipes: 6,
      });
      await expect(persisted).toBeVisible({ timeout: 10_000 });
    });

    test('handles Tamil Unicode, Emoji, and long-text input cleanly across encryption', async ({
      screen,
      lockPage,
      homePage,
      stickyNotesPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Sticky Notes');
      await stickyNotesPage.expectLoaded();

      const boundary = TestDataFactory.unicodeBoundary();
      await stickyNotesPage.createStickyNote(boundary.tamilTitle, boundary.tamilBody);
      await expect(screen.getByText(boundary.tamilTitle, { exact: false }).first()).toBeVisible({
        timeout: 8_000,
      });
    });

    test('Immediate Auto-Lock locks Nook when sent to background via Android HOME', async ({
      device,
      screen,
      lockPage,
      homePage,
      settingsPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openMoreItem('Settings & Themes');
      await settingsPage.expectLoaded();

      await settingsPage.setAutoLock('Immediate');

      // Background the app via Android HOME, then resume it
      await screen.pressButton('HOME');
      await device.launchApp(NOOK_CONFIG.appPackage);

      // Must land back on Launch Lock Screen
      await lockPage.expectLaunchScreen();

      // Unlock and restore 5 min Auto-Lock so subsequent runs aren't impacted
      await lockPage.unlockWithPin(NOOK_CONFIG.testPin);
      await homePage.openMoreItem('Settings & Themes');
      await settingsPage.expectLoaded();
      await settingsPage.setAutoLock('5 min');
    });

    test('triggers lockout cooldown after 5 consecutive wrong PIN attempts and resets cleanly', async ({
      device,
      screen,
      lockPage,
      homePage,
      settingsPage,
    }) => {
      // Isolate negative lockout test so it never leaves the device locked for other runs
      resetNookAppState(device.id);
      await device.launchApp(NOOK_CONFIG.appPackage);
      await lockPage.setupNewPin(NOOK_CONFIG.testPin);
      await homePage.expectLoaded();

      await homePage.openMoreItem('Settings & Themes');
      await settingsPage.expectLoaded();
      await settingsPage.disableScreenshotProtection();
      await settingsPage.lockNow();

      await lockPage.expectLaunchScreen();
      await lockPage.openPinPadFromLaunch();

      // 5 consecutive wrong attempts must trigger cooldown lockout
      for (let attempt = 1; attempt <= 5; attempt++) {
        await lockPage.enterDigits(NOOK_CONFIG.wrongPin);
        await lockPage.expectIncorrectPinError();
      }

      await expect(screen.getByText(/Locked for \d+s/)).toBeVisible({ timeout: 8_000 });

      // Clean reset back to unlocked-ready PIN state
      resetNookAppState(device.id);
      await device.launchApp(NOOK_CONFIG.appPackage);
      await lockPage.setupNewPin(NOOK_CONFIG.testPin);
      await homePage.expectLoaded();
    });
  }
);
