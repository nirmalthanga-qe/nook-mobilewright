import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export type AutoLockOption = 'Immediate' | '30 sec' | '1 min' | '5 min';
export type PaletteName =
  'Nook Sage' | 'Ocean Blue' | 'Royal Purple' | 'Sunset Amber' | 'Rose Coral' | 'Pure Black OLED';

export class SettingsPage extends BasePage {
  get heading() {
    return this.screen.getByText('Settings', { exact: true }).first();
  }

  get lockNowButton() {
    return this.screen.getByText('Lock Now', { exact: true });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.lockNowButton).toBeVisible({ timeout: 10_000 });
  }

  async expectMobileOnlyOfflineBanner(): Promise<void> {
    await expect(this.screen.getByText(/Offline AES-256 Vault/i)).toBeVisible({ timeout: 5_000 });
    await expect(this.screen.getByText(/Zero cloud servers/i)).toBeVisible({ timeout: 5_000 });
    // v2.2.11 restored mobile-only mode (no P2P MacBook Wi-Fi Sync section)
    await expect(this.screen.getByText('MacBook Wi-Fi Sync (LAN Only)')).toBeHidden();
  }

  async setGreetingName(name: string): Promise<void> {
    await this.scrollToText('Greeting Name', { direction: 'down', maxSwipes: 6 });
    const input = this.screen.getByPlaceholder('Nirmal');
    await input.fill(name);
    await this.hideKeyboardIfVisible();
  }

  private async findSwitchAlignedWith(labelText: string) {
    await this.scrollToText(labelText, { maxSwipes: 8, direction: 'up' });
    const switches = this.screen.getByRole('switch');
    const count = await switches.count();
    const labelBox = await this.screen.getByText(labelText, { exact: true }).boundingBox();
    const labelMidY = labelBox.y + labelBox.height / 2;
    const rowTolerance = await this.dp(50);

    let bestIndex = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < count; i++) {
      const sw = switches.nth(i);
      const box = await sw.boundingBox();
      const swMidY = box.y + box.height / 2;
      const dist = Math.abs(swMidY - labelMidY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    }
    if (bestIndex >= 0 && bestDist < rowTolerance) {
      return switches.nth(bestIndex);
    }
    throw new Error(`Could not locate switch aligned with "${labelText}"`);
  }

  async toggleDarkMode(): Promise<void> {
    const sw = await this.findSwitchAlignedWith('Dark Mode');
    const before = await sw.isChecked();
    await sw.tap();
    if (before) {
      await expect(sw).not.toBeChecked({ timeout: 5_000 });
    } else {
      await expect(sw).toBeChecked({ timeout: 5_000 });
    }
  }

  async selectPalette(palette: PaletteName): Promise<void> {
    const card = await this.scrollToText(palette, { maxSwipes: 5, direction: 'up' });
    await card.tap();
  }

  /**
   * Disables Android FLAG_SECURE ("Block Screenshots & Recents") so MobileWright
   * visual screenshots capture real frames instead of black screens.
   */
  async disableScreenshotProtection(): Promise<void> {
    const sw = await this.findSwitchAlignedWith('Block Screenshots & Recents');
    if (await sw.isChecked()) {
      await sw.tap();
      await expect(sw).not.toBeChecked({ timeout: 5_000 });
    }
  }

  async setAutoLock(option: AutoLockOption): Promise<void> {
    await this.scrollToText('Auto-Lock Timeout');
    const chip = this.screen.getByText(option, { exact: true });
    await chip.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
    await chip.tap();
  }

  async lockNow(): Promise<void> {
    await this.scrollToText('Lock Now', { direction: 'down', maxSwipes: 10 });
    await this.lockNowButton.tap();
  }

  async openChangePinModal(): Promise<void> {
    const row = await this.scrollToText('Change Vault PIN', { maxSwipes: 8, direction: 'up' });
    await row.tap();
    await expect(this.screen.getByText('Change Vault PIN (6 Digits)')).toBeVisible({
      timeout: 5_000,
    });
  }

  async closeDialog(): Promise<void> {
    await this.screen.getByText('Cancel', { exact: true }).tap();
  }

  async scrollToCustomIconLibrary(): Promise<void> {
    await this.scrollToText('Custom Icon Library', { maxSwipes: 10, direction: 'up' });
    await expect(this.screen.getByText('Upload Custom Logo', { exact: true })).toBeVisible();
  }

  async scrollToEncryptedBackup(): Promise<void> {
    await this.scrollToText('Encrypted Backup (.phub)', { maxSwipes: 12, direction: 'up' });
    await expect(this.screen.getByText('Export Backup', { exact: true })).toBeVisible();
    await expect(this.screen.getByText('Restore', { exact: true })).toBeVisible();
  }

  async openExportBackupDialog(): Promise<void> {
    await this.scrollToEncryptedBackup();
    await this.screen.getByText('Export Backup', { exact: true }).tap();
    await expect(this.screen.getByText('Encrypt & Export Backup')).toBeVisible({ timeout: 5_000 });
  }

  async openRestoreBackupDialog(): Promise<void> {
    await this.scrollToEncryptedBackup();
    await this.screen.getByText('Restore', { exact: true }).tap();
    await expect(this.screen.getByText('Restore Encrypted Backup')).toBeVisible({ timeout: 5_000 });
  }

  async changeVaultPin(currentPin: string, nextPin: string): Promise<void> {
    await this.openChangePinModal();
    await this.screen.getByPlaceholder('Current PIN').fill(currentPin, { mask: true });
    await this.screen.getByPlaceholder('New 6-digit PIN').fill(nextPin, { mask: true });
    await this.screen.getByPlaceholder('Confirm 6-digit PIN').fill(nextPin, { mask: true });
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Update PIN', { exact: true }).tap();
    await expect(this.screen.getByText('PIN Updated', { exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await this.screen.getByText('OK', { exact: true }).tap();
  }

  async startUploadCustomLogo(): Promise<void> {
    await this.scrollToCustomIconLibrary();
    await this.screen.getByText('Upload Custom Logo', { exact: true }).tap();
  }

  async saveUploadedCustomLogoName(label: string): Promise<void> {
    const input = this.screen.getByPlaceholder('Logo name (e.g. Pushup, Gym, Spotify)');
    await expect(input).toBeVisible({ timeout: 10_000 });
    await input.fill(label);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save', { exact: true }).tap();
    await expect(this.screen.getByText(label, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async submitBackupPassword(password: string, mode: 'export' | 'import'): Promise<void> {
    await this.screen.getByPlaceholder('Backup password...').fill(password, { mask: true });
    await this.hideKeyboardIfVisible();
    await this.screen
      .getByText(mode === 'export' ? 'Export' : 'Choose File', { exact: true })
      .tap();
  }
}
