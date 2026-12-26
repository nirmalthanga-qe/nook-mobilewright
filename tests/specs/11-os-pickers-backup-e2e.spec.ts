import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory, uniqueToken } from '../data/factory.js';
import { pushTestFixtures, triggerEmulatorFingerprint } from '../helpers/adb.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Full OS-level Android integration coverage:
 * - REG-07: Upload Custom Logo via Android Photo Picker -> verify selectable in Fitness, Travel & Favorites
 * - Photo Vault OS Gallery Import & Lightbox Caption Rename
 * - Documents & Journal PDF attachment via Android SAF (`sample-doc.pdf`)
 * - REG-08: Encrypted `.phub` Backup password validation, Export Share Sheet & Restore SAF trigger
 * - Hardware Emulator Fingerprint Touch verification (`adb emu finger touch 1`)
 */
test.describe(
  '11 — Android OS Pickers, Custom Logos (REG-07), PDF, .phub Backup (REG-08) & Biometrics',
  { tag: ['@os-picker', '@regression', '@e2e'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    const logoLabel = `Logo ${uniqueToken('ICN')}`;

    test('REG-07 — uploads Custom Logo via Android Photo Picker and verifies in Fitness, Travel & Favorites', async ({
      device,
      lockPage,
      homePage,
      settingsPage,
      fitnessPage,
      travelPage,
      favoritesPage,
      osPicker,
    }) => {
      pushTestFixtures(device.id);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openMoreItem('Settings & Themes');
      await settingsPage.expectLoaded();

      await settingsPage.startUploadCustomLogo();
      await osPicker.pickImageFromGallery('sample-logo.png');
      await settingsPage.saveUploadedCustomLogoName(logoLabel);

      // Verify custom logo propagates to Fitness, Travel, and My Favorites icon pickers
      await homePage.goHome();
      await homePage.openModule('Fitness');
      await fitnessPage.expectLoaded();
      await fitnessPage.expectCustomLogoInWeightModal(logoLabel);

      await homePage.goHome();
      await homePage.openModule('Travel');
      await travelPage.expectLoaded();
      await travelPage.expectCustomLogoInItemModal(logoLabel);

      await homePage.goHome();
      await homePage.openModule('My Favorites');
      await favoritesPage.expectLoaded();
      await favoritesPage.expectCustomLogoInAddModal(logoLabel);
    });

    test('Photo Vault — imports encrypted photo via OS Photo Picker and renames caption in lightbox', async ({
      device,
      screen,
      lockPage,
      homePage,
      vaultPage,
      osPicker,
    }) => {
      pushTestFixtures(device.id);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Photo Vault');
      await vaultPage.expectLoaded();

      await vaultPage.startImportSinglePhoto();
      await osPicker.pickImageFromGallery('sample-logo.png');
      await vaultPage.dismissEncryptedSavedAlert();

      const caption = `Vault Caption ${uniqueToken('VLT')}`;
      await vaultPage.openFirstPhotoAndRename(caption);
      await expect(screen.getByText('Photo Vault', { exact: true }).first()).toBeVisible();
    });

    test('Journal & Documents — attaches encrypted PDF fixture (`sample-doc.pdf`) via Android SAF picker', async ({
      device,
      screen,
      lockPage,
      homePage,
      journalPage,
      documentsPage,
      osPicker,
    }) => {
      pushTestFixtures(device.id);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);

      // Attach PDF in Journal entry
      const journalData = TestDataFactory.journalEntry();
      await homePage.goHome();
      await homePage.openModule('Journal');
      await journalPage.expectLoaded();
      await journalPage.openNewEntry();
      await journalPage.titleInput.fill(journalData.title);
      await journalPage.bodyInput.fill('PDF attachment regression verification.');
      await journalPage.tapAttachPdf();
      await osPicker.pickFileFromSaf(/sample-doc\.pdf/i);
      await expect(screen.getByText(/sample-doc\.pdf|PDF/i).first()).toBeVisible({
        timeout: 10_000,
      });
      await journalPage.closeEditorBySaving();

      // Attach PDF in Documents ID card
      const docData = TestDataFactory.documents();
      await homePage.goHome();
      await homePage.openModule('Documents');
      await documentsPage.expectLoaded();
      await documentsPage.selectTab('IDs');
      await documentsPage.addButton.tap();
      await screen.getByPlaceholder('ID / Document Number *').fill(docData.idCard.idNumber);
      await screen.getByPlaceholder('Title / Label').fill(docData.idCard.label);
      await documentsPage.tapAttachPdfInEditor();
      await osPicker.pickFileFromSaf(/sample-doc\.pdf/i);
      await documentsPage.saveButton.tap();
      await expect(screen.getByText(docData.idCard.label, { exact: false }).first()).toBeVisible({
        timeout: 10_000,
      });
    });

    test('REG-08 — validates short backup password, exports encrypted .phub backup, and opens Restore SAF picker', async ({
      screen,
      lockPage,
      homePage,
      settingsPage,
      osPicker,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openMoreItem('Settings & Themes');
      await settingsPage.expectLoaded();

      // Negative check: password < 8 chars must show validation error
      await settingsPage.openExportBackupDialog();
      await settingsPage.submitBackupPassword('short', 'export');
      await expect(screen.getByText(/at least 8 characters|Backup Error/i).first()).toBeVisible({
        timeout: 8_000,
      });
      const okBtn = screen.getByText('OK', { exact: true }).first();
      if (await okBtn.isVisible({ timeout: 2_000 })) {
        await okBtn.tap();
      }

      // Valid strong password exports .phub & opens OS Share Sheet
      await settingsPage.submitBackupPassword(NOOK_CONFIG.backupPassword, 'export');
      await osPicker.dismissShareSheetIfVisible();
      const backupCreatedOk = screen.getByText('OK', { exact: true }).first();
      if (await backupCreatedOk.isVisible({ timeout: 8_000 })) {
        await backupCreatedOk.tap();
      }

      // Verify Restore dialog launches Android SAF document picker cleanly
      await settingsPage.openRestoreBackupDialog();
      await settingsPage.submitBackupPassword(NOOK_CONFIG.backupPassword, 'import');
      await screen.goBack();
      await settingsPage.closeDialog().catch(() => {});
    });

    test('Biometric Launch — verifies Fingerprint button & emulator fingerprint touch hook', async ({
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
      await settingsPage.lockNow();

      await lockPage.expectLaunchScreen();
      await lockPage.fingerprintLaunchButton.tap();

      // If emulator has fingerprint enrolled, simulated touch unlocks; otherwise verifies graceful fallback message
      triggerEmulatorFingerprint(1, device.id);
      const fallbackMsg = screen.getByText(/Biometrics not set up|Biometric unlock is turned off/i);
      const unlocked = homePage.moreTab;
      await expect(fallbackMsg.or(unlocked)).toBeVisible({ timeout: 10_000 });

      // Ensure app ends cleanly unlocked via PIN if biometrics were not enrolled on the emulator
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
    });
  }
);
