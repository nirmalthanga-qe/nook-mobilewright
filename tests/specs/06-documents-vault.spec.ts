import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

test.describe('06 — Documents, Banking & Photo Vault', { tag: ['@regression', '@p1'] }, () => {
  test.describe.configure({ mode: 'serial' });

  const data = TestDataFactory.documents();

  test('creates encrypted ID card and Insurance policy', async ({
    lockPage,
    homePage,
    documentsPage,
  }) => {
    test.setTimeout(180_000);
    await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
    await homePage.goHome();
    await homePage.openModule('Documents');
    await documentsPage.expectLoaded();

    await documentsPage.createIdDocument(data.idCard);
    await documentsPage.createInsurancePolicy(data.insurance);
  });

  test('creates Banking card (mask/reveal), Banking Account, and Custom Document Type', async ({
    screen,
    lockPage,
    homePage,
    documentsPage,
  }) => {
    test.setTimeout(240_000);
    await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
    await homePage.goHome();
    await homePage.openModule('Documents');
    await documentsPage.expectLoaded();

    await documentsPage.createBankingCard(data.banking);

    // Masked CVV by default -> tap eye icon to unmask -> verify real CVV & re-mask
    await expect(screen.getByText('•••', { exact: true }).first()).toBeVisible();
    await documentsPage.toggleRevealOnCard(data.banking.cardName);
    await expect(screen.getByText(data.banking.cvv, { exact: true }).first()).toBeVisible({
      timeout: 8_000,
    });
    await documentsPage.toggleRevealOnCard(data.banking.cardName);

    // Banking Account kind (IFSC + Branch/UPI)
    await documentsPage.createBankingAccount({
      bankName: 'ICICI',
      accountLabel: `Primary Savings ${data.customType}`,
      accountNumber: '001122334455',
      ifscCode: 'ICIC0000123',
      branchOrUpi: 'nirmal@icici',
    });

    await documentsPage.createCustomDocumentType(data.customType);
    await expect(screen.getByText(data.customType, { exact: false }).first()).toBeVisible();
  });

  test('opens Photo Vault, creates an encrypted album, and exercises secondary Vault PIN lock/unlock/disable', async ({
    screen,
    lockPage,
    homePage,
    vaultPage,
  }) => {
    test.setTimeout(240_000);
    await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
    await homePage.goHome();
    await homePage.openModule('Photo Vault');
    const vaultPin = '246810';
    await vaultPage.unlockIfLocked(vaultPin);
    await vaultPage.expectLoaded();

    await vaultPage.createAlbum(data.vaultAlbum);
    await expect(screen.getByText(data.vaultAlbum, { exact: false }).first()).toBeVisible();

    // Enable separate 6-digit Photo Vault PIN -> leave & re-enter -> unlock -> disable cleanly
    let vaultPinEnabled = false;
    try {
      await vaultPage.enableSecondaryVaultPin(vaultPin);
      vaultPinEnabled = true;
      await homePage.goHome();
      await homePage.openModule('Photo Vault');
      await vaultPage.unlockVaultWithPin(vaultPin);
      await vaultPage.disableSecondaryVaultPin(vaultPin);
      vaultPinEnabled = false;
    } finally {
      if (vaultPinEnabled) {
        await vaultPage.disableSecondaryVaultPin(vaultPin).catch(() => {});
      }
    }
  });
});
