import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class CalendarPage extends BasePage {
  get heading() {
    return this.screen.getByText('Calendar', { exact: true }).first();
  }

  get todayPill() {
    return this.screen.getByText('Today', { exact: true }).first();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.todayPill).toBeVisible({ timeout: 10_000 });
  }

  async expectLegendVisible(): Promise<void> {
    await expect(this.screen.getByText('Birthdays', { exact: true })).toBeVisible();
    await expect(this.screen.getByText('Tamil Festivals', { exact: true })).toBeVisible();
    await expect(this.screen.getByText('Tasks', { exact: true })).toBeVisible();
    await expect(this.screen.getByText('Fitness', { exact: true })).toBeVisible();
  }

  async tapToday(): Promise<void> {
    await this.todayPill.tap();
  }

  async selectDayOfMonth(dayNum: number): Promise<void> {
    await this.screen.getByText(String(dayNum), { exact: true }).first().tap();
  }

  async tapTaskOnSelectedDate(taskTitle: string): Promise<void> {
    const item = await this.scrollToText(taskTitle, { maxSwipes: 6 });
    await item.tap();
  }

  async expectTaskVisibleOnSelectedDate(taskTitle: string): Promise<void> {
    await this.scrollToText(taskTitle, { maxSwipes: 6 });
    await expect(this.screen.getByText(taskTitle, { exact: true }).first()).toBeVisible();
  }

  async expectFitnessLoggedVisible(): Promise<void> {
    await this.scrollToText('Fitness Logged', { maxSwipes: 8 });
    await expect(this.screen.getByText('Fitness Logged', { exact: true })).toBeVisible();
  }

  async navigateNextMonth(): Promise<void> {
    const monthHeader = this.screen
      .getByText(
        /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/
      )
      .first();
    const monthBox = await monthHeader.boundingBox();
    const { width } = await this.device.screenSize();
    await this.screen.tap(
      Math.round(width - (await this.dp(42))),
      Math.round(monthBox.y + monthBox.height / 2)
    );
  }

  async navigatePrevMonth(): Promise<void> {
    const monthHeader = this.screen
      .getByText(
        /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/
      )
      .first();
    const monthBox = await monthHeader.boundingBox();
    await this.screen.tap(await this.dp(42), Math.round(monthBox.y + monthBox.height / 2));
  }

  async tapQuickAddTask(): Promise<void> {
    const btn = await this.scrollToText('Task', { maxSwipes: 6 });
    await btn.tap();
  }

  async expectBirthdaySyncedVisible(nameOrLabel: string): Promise<void> {
    const row = await this.scrollToText(nameOrLabel, { exact: false, maxSwipes: 8 });
    await expect(row).toBeVisible({ timeout: 8_000 });
  }
}
