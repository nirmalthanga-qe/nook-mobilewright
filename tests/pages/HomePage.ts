import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export type HomeModuleLabel =
  | 'Who Am I?'
  | 'My Favorites'
  | 'Sticky Notes'
  | 'Tasks'
  | 'Fitness'
  | 'Calendar'
  | 'Photo Vault'
  | 'Documents'
  | 'Automotive'
  | 'Travel'
  | 'Journal'
  | 'Contacts';

export type MoreItemLabel = 'Archive' | 'Trash' | 'Settings & Themes';

export class HomePage extends BasePage {
  get homeTab() {
    return this.screen.getByText('Home', { exact: true }).last();
  }

  get moreTab() {
    return this.screen.getByText('More', { exact: true }).last();
  }

  get todayAtAGlanceTitle() {
    return this.screen.getByText('Today at a Glance', { exact: true });
  }

  get scratchpadInput() {
    return this.screen.getByPlaceholder('Quick rough notes, parking slot, phone number...');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.homeTab).toBeVisible({ timeout: 15_000 });
    await expect(this.moreTab).toBeVisible({ timeout: 10_000 });
    await expect(
      this.todayAtAGlanceTitle.or(this.screen.getByText('Who Am I?', { exact: true }))
    ).toBeVisible({ timeout: 10_000 });
  }

  async expectTodayAtAGlance(): Promise<void> {
    await this.scrollToText('Today at a Glance', { direction: 'down', maxSwipes: 6 });
    await expect(this.todayAtAGlanceTitle).toBeVisible({ timeout: 10_000 });
    await expect(this.screen.getByText('TASKS', { exact: true })).toBeVisible();
    await expect(this.screen.getByText('FITNESS', { exact: true })).toBeVisible();
  }

  async tapGlancePill(pill: 'TASKS' | 'FITNESS' | 'JOURNAL'): Promise<void> {
    await this.expectTodayAtAGlance();
    await this.screen.getByText(pill, { exact: true }).tap();
  }

  async toggleHomeEditMode(): Promise<void> {
    await this.scrollToText('Today at a Glance', { direction: 'down', maxSwipes: 6 });
    const { width } = await this.device.screenSize();
    const dateHeader = this.screen
      .getByText(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),/)
      .first();
    const dateBox = await dateHeader.boundingBox();
    // Edit icon sits in top-right header row aligned with the greeting/date block (left of Lock icon)
    const x = Math.round(width - (await this.dp(82)));
    const y = Math.max(await this.dp(48), Math.round(dateBox.y - (await this.dp(8))));
    await this.screen.tap(x, y);
  }

  async expectEditModeAndReset(): Promise<void> {
    await expect(this.screen.getByText('Customize Categories', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByText('Reset', { exact: true }).tap();
  }

  async writeScratchpad(text: string): Promise<void> {
    await this.scrollToText('Scratchpad', { direction: 'up', maxSwipes: 8 });
    await this.scratchpadInput.fill(text);
    const doneBtn = this.screen.getByText('Done', { exact: true });
    if (await doneBtn.isVisible({ timeout: 1_500 })) {
      await doneBtn.tap();
    } else {
      await this.hideKeyboardIfVisible();
    }
  }

  async clearScratchpad(): Promise<void> {
    await this.scrollToText('Scratchpad', { direction: 'up', maxSwipes: 8 });
    const clearBtn = this.screen.getByText('Clear', { exact: true });
    if (await clearBtn.isVisible({ timeout: 2_000 })) {
      await clearBtn.tap();
    }
  }

  async goHome(): Promise<void> {
    await this.homeTab.tap();
    await this.expectLoaded();
  }

  async openModule(moduleName: HomeModuleLabel): Promise<void> {
    // Try scrolling down first (most modules live below Today at a Glance), then up if already scrolled past
    const tile = this.screen.getByText(moduleName, { exact: true }).first();
    if (!(await tile.isVisible({ timeout: 1_500 }))) {
      try {
        await tile.scrollIntoViewIfNeeded({ maxSwipes: 6, direction: 'up' });
      } catch {
        await tile.scrollIntoViewIfNeeded({ maxSwipes: 6, direction: 'down' });
      }
    }
    await tile.tap();
  }

  async openMoreMenu(): Promise<void> {
    await this.moreTab.tap();
    await expect(this.screen.getByText('Settings & Themes', { exact: true })).toBeVisible({
      timeout: 10_000,
    });
  }

  async openMoreItem(item: MoreItemLabel): Promise<void> {
    await this.openMoreMenu();
    await this.screen.getByText(item, { exact: true }).tap();
  }
}
