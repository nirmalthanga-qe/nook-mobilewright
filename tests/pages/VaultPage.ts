import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class VaultPage extends BasePage {
  get heading() {
    return this.screen.getByText('Photo Vault', { exact: true }).first();
  }

  get importPhotosButton() {
    return this.screen.getByText('Import Photos', { exact: true });
  }

  get privateCameraButton() {
    return this.screen.getByText('Private Camera', { exact: true });
  }

  get addAlbumButton() {
    return this.screen.getByText('Album', { exact: true }).first();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.importPhotosButton).toBeVisible({ timeout: 10_000 });
    await expect(this.privateCameraButton).toBeVisible({ timeout: 10_000 });
  }

  /**
   * Unlocks Photo Vault if a secondary Vault PIN was left enabled by an earlier run.
   */
  async unlockIfLocked(pin: string): Promise<void> {
    if (
      await this.screen
        .getByText('Photo Vault Locked', { exact: true })
        .isVisible({ timeout: 2_000 })
    ) {
      await this.unlockVaultWithPin(pin);
    }
  }

  async createAlbum(albumName: string): Promise<void> {
    const allChip = this.screen.getByText(/^All \(/).first();
    await this.scrollChipStripTo(allChip, this.addAlbumButton, 6);
    await this.addAlbumButton.tap();
    await expect(this.screen.getByText('New Vault Album', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByPlaceholder('Album name (e.g. Passports, Family)').fill(albumName);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Create', { exact: true }).tap();
    await expect(this.screen.getByText(albumName, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async openVaultPinModal(): Promise<void> {
    await this.screen
      .getByText('Add Lock', { exact: true })
      .or(this.screen.getByText('Vault PIN', { exact: true }))
      .first()
      .tap();
    await expect(this.screen.getByPlaceholder('New 6-digit Vault PIN')).toBeVisible({
      timeout: 5_000,
    });
  }

  async enableSecondaryVaultPin(pin: string): Promise<void> {
    await this.openVaultPinModal();
    const curInput = this.screen.getByPlaceholder('Current Vault PIN');
    if (await curInput.isVisible({ timeout: 1_500 })) {
      await curInput.fill(pin);
    }
    await this.screen.getByPlaceholder('New 6-digit Vault PIN').fill(pin);
    await this.screen.getByPlaceholder('Confirm 6-digit Vault PIN').fill(pin);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save PIN', { exact: true }).tap();
    // Verifying current PIN + saving new PIN runs PBKDF2 twice on Android
    await expect(this.screen.getByText('Vault Lock Enabled', { exact: true })).toBeVisible({
      timeout: 25_000,
    });
    const okBtn = this.screen.getByText('OK', { exact: true }).last();
    await okBtn.tap();
    if (
      await this.screen
        .getByText('Vault Lock Enabled', { exact: true })
        .isVisible({ timeout: 1_000 })
    ) {
      await this.screen.getByText('OK', { exact: true }).last().tap();
    }
    await expect(this.screen.getByText('Vault Lock Enabled', { exact: true })).toBeHidden({
      timeout: 5_000,
    });
  }

  async unlockVaultWithPin(pin: string): Promise<void> {
    await expect(this.screen.getByText('Photo Vault Locked', { exact: true })).toBeVisible({
      timeout: 8_000,
    });
    for (const digit of pin) {
      await this.screen.getByText(digit, { exact: true }).last().tap();
    }
    await this.expectLoaded();
  }

  async disableSecondaryVaultPin(currentPin: string): Promise<void> {
    await this.openVaultPinModal();
    const curInput = this.screen.getByPlaceholder('Current Vault PIN');
    if (await curInput.isVisible({ timeout: 2_000 })) {
      await curInput.fill(currentPin);
      await this.hideKeyboardIfVisible();
    }
    await this.screen.getByText('Disable', { exact: true }).tap();
    const confirmDisable = this.screen.getByText(/^Disable$/i).last();
    if (await confirmDisable.isVisible({ timeout: 3_000 })) {
      await confirmDisable.tap();
    }
  }

  async startImportSinglePhoto(): Promise<void> {
    await this.importPhotosButton.tap();
    const singleOpt = this.screen.getByText(/Pick & Crop|Single/i).first();
    if (await singleOpt.isVisible({ timeout: 3_000 })) {
      await singleOpt.tap();
    }
  }

  async dismissEncryptedSavedAlert(): Promise<void> {
    const okBtn = this.screen.getByText('OK', { exact: true }).first();
    if (await okBtn.isVisible({ timeout: 8_000 })) {
      await okBtn.tap();
    }
  }

  async openFirstPhotoAndRename(caption: string): Promise<void> {
    const { width, height } = await this.device.screenSize();
    // Tap first grid tile below album chips
    await this.screen.tap(Math.round(width * 0.25), Math.round(height * 0.42));
    const captionInput = this.screen.getByPlaceholder('Rename photo / add caption...');
    await expect(captionInput).toBeVisible({ timeout: 8_000 });
    await captionInput.fill(caption);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save', { exact: true }).tap();
    await this.goBack();
  }
}
