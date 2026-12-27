import { expect } from '@mobilewright/test';
import { NOOK_CONFIG } from '../config/nook.config.js';
import { BasePage } from './BasePage.js';

export class LockPage extends BasePage {
  get setupTitle() {
    return this.screen.getByText('Set Up Your PIN');
  }

  get confirmTitle() {
    return this.screen.getByText('Confirm Your PIN');
  }

  get pinLaunchButton() {
    return this.screen.getByText('PIN', { exact: true });
  }

  get usePinFallbackButton() {
    return this.screen.getByText(/Use PIN/i);
  }

  get fingerprintLaunchButton() {
    return this.screen.getByText('Fingerprint', { exact: true });
  }

  get unlockSubtitle() {
    return this.screen.getByText(/Enter your \d-digit PIN to unlock/);
  }

  get backToLaunchButton() {
    return this.screen.getByText('Back', { exact: true });
  }

  digitKey(digit: string) {
    return this.screen.getByText(digit, { exact: true }).last();
  }

  async enterDigits(pin: string): Promise<void> {
    for (const digit of pin) {
      await this.digitKey(digit).tap();
    }
  }

  async expectSetupScreen(): Promise<void> {
    await expect(this.setupTitle).toBeVisible({ timeout: 20_000 });
  }

  async expectLaunchScreen(): Promise<void> {
    await expect(this.pinLaunchButton).toBeVisible({ timeout: 20_000 });
    await expect(this.fingerprintLaunchButton).toBeVisible();
  }

  async setupNewPin(pin: string = NOOK_CONFIG.testPin): Promise<void> {
    await this.expectSetupScreen();
    await this.enterDigits(pin);
    await expect(this.confirmTitle).toBeVisible({ timeout: 10_000 });
    await this.enterDigits(pin);
  }

  async openPinPadFromLaunch(): Promise<void> {
    if (await this.pinLaunchButton.isVisible({ timeout: 2_000 })) {
      await this.pinLaunchButton.tap();
    } else if (await this.usePinFallbackButton.isVisible({ timeout: 1_500 })) {
      await this.usePinFallbackButton.tap();
    }
    await expect(this.unlockSubtitle).toBeVisible({ timeout: 10_000 });
  }

  async unlockWithPin(pin: string = NOOK_CONFIG.testPin): Promise<void> {
    await this.openPinPadFromLaunch();
    await this.enterDigits(pin);
  }

  async expectIncorrectPinError(): Promise<void> {
    await expect(this.screen.getByText(/Incorrect PIN|Locked for/)).toBeVisible({
      timeout: 10_000,
    });
  }

  /**
   * Idempotent unlock helper: handles fresh install (Set Up PIN),
   * returning launch (Fingerprint | PIN), Use PIN fallback, direct PIN keypad, or already unlocked.
   */
  async ensureUnlocked(pin: string = NOOK_CONFIG.testPin): Promise<void> {
    if (await this.screen.getByText('More', { exact: true }).isVisible({ timeout: 2_000 })) {
      return;
    }

    await expect
      .poll(
        async () => {
          if (await this.setupTitle.isVisible()) return 'setup';
          if (await this.pinLaunchButton.isVisible()) return 'launch';
          if (await this.usePinFallbackButton.isVisible()) return 'fallback';
          if (await this.unlockSubtitle.isVisible()) return 'pin';
          if (await this.screen.getByText('More', { exact: true }).isVisible()) return 'home';
          return 'waiting';
        },
        { timeout: 25_000, intervals: [300, 500, 1000] }
      )
      .not.toBe('waiting');

    if (await this.screen.getByText('More', { exact: true }).isVisible()) {
      return;
    }
    if (await this.setupTitle.isVisible()) {
      await this.setupNewPin(pin);
    } else if (
      (await this.pinLaunchButton.isVisible()) ||
      (await this.usePinFallbackButton.isVisible())
    ) {
      await this.unlockWithPin(pin);
    } else if (await this.unlockSubtitle.isVisible()) {
      await this.enterDigits(pin);
    }

    await expect(this.screen.getByText('More', { exact: true }).last()).toBeVisible({
      timeout: 15_000,
    });
  }
}
