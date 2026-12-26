import type { Device, Locator, Screen } from 'mobilewright';

export abstract class BasePage {
  constructor(
    protected readonly screen: Screen,
    protected readonly device: Device
  ) {}

  async scrollToText(
    text: string | RegExp,
    opts: { exact?: boolean; maxSwipes?: number; direction?: 'up' | 'down' } = {}
  ): Promise<Locator> {
    const locator = this.screen.getByText(text, { exact: opts.exact ?? true }).first();
    await locator.scrollIntoViewIfNeeded({
      maxSwipes: opts.maxSwipes ?? 8,
      direction: opts.direction ?? 'up',
    });
    return locator;
  }

  async hideKeyboardIfVisible(): Promise<void> {
    try {
      await this.screen.keyboard.hide();
    } catch {
      // Keyboard already hidden
    }
  }

  async goBack(): Promise<void> {
    await this.screen.goBack();
  }
}
