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
      // On Android API 36+, screen.keyboard.hide() can stall 5s inside RN modals;
      // checking isVisible() and sending BACK dismisses Gboard cleanly in ~350ms.
      if (await this.screen.keyboard.isVisible()) {
        await this.screen.pressButton('BACK');
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    } catch {
      // Keyboard already hidden
    }
  }

  async goBack(): Promise<void> {
    await this.screen.goBack();
  }

  /**
   * Converts React Native density-independent pixels (dp, assuming ~412dp logical width)
   * into the coordinate space returned by `device.screenSize()` (dp or physical px).
   */
  protected async dp(value: number): Promise<number> {
    const { width } = await this.device.screenSize();
    return Math.round(value * (width / 412));
  }

  /**
   * Swipes a horizontal ScrollView chip strip (e.g. Categories or Moods) to the left
   * until `target` becomes visible.
   */
  protected async scrollChipStripTo(
    anchor: Locator,
    target: Locator,
    maxSwipes = 5
  ): Promise<void> {
    if (await target.isVisible({ timeout: 1_000 })) return;
    const { width } = await this.device.screenSize();
    const box = await anchor.boundingBox();
    const y = Math.round(box.y + box.height / 2);
    for (let i = 0; i < maxSwipes; i++) {
      await this.screen.swipe('left', {
        startX: Math.round(width * 0.85),
        startY: y,
        distance: Math.round(width * 0.65),
        duration: 280,
      });
      // Let horizontal ScrollView deceleration settle before checking or tapping chip bounds
      await new Promise((resolve) => setTimeout(resolve, 450));
      if (await target.isVisible({ timeout: 1_000 })) return;
    }
  }
}
