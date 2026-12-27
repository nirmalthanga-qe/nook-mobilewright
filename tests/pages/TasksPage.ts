import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export type TaskPriorityLabel = 'Low' | 'Medium' | 'High';
export type TaskFilterLabel = 'Pending' | 'Today' | 'Done' | 'All';

export class TasksPage extends BasePage {
  get heading() {
    return this.screen.getByText('Tasks', { exact: true }).first();
  }

  get addTaskButton() {
    return this.screen.getByText('Task', { exact: true });
  }

  get titleInput() {
    return this.screen.getByPlaceholder('What needs to be done?');
  }

  get detailsInput() {
    return this.screen.getByPlaceholder('Optional notes or details...');
  }

  get saveTaskButton() {
    return this.screen.getByText('Save Task', { exact: true });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addTaskButton).toBeVisible({ timeout: 10_000 });
  }

  async createTask(opts: {
    title: string;
    details?: string;
    priority?: TaskPriorityLabel;
    dueQuick?: 'Today' | 'Tomorrow' | '+7 Days' | 'Clear';
    repeatDaily?: boolean;
  }): Promise<void> {
    await this.addTaskButton.tap();
    await expect(this.screen.getByText('New Task', { exact: true })).toBeVisible({
      timeout: 5_000,
    });

    await this.titleInput.fill(opts.title);
    if (opts.details) {
      await this.detailsInput.fill(opts.details);
    }
    await this.hideKeyboardIfVisible();

    if (opts.priority) {
      await this.screen.getByText(opts.priority, { exact: true }).tap();
    }

    if (opts.dueQuick) {
      await this.screen.getByText(opts.dueQuick, { exact: true }).tap();
    }

    if (opts.repeatDaily) {
      await this.screen.getByText(/Tap for reminder \/ repeat|Pick Date, Reminder & Repeat/).tap();
      await expect(this.screen.getByText('Repeat', { exact: true })).toBeVisible({
        timeout: 5_000,
      });
      await this.screen.getByText('Repeat', { exact: true }).tap();
      await this.screen.getByText('Daily', { exact: true }).tap();
      await this.screen.getByText(/^Set \d{2}-\d{2}-\d{4}|^Set \d{4}-\d{2}-\d{2}/).tap();
    }

    await this.saveTaskButton.tap();
    await expect(this.screen.getByText(opts.title, { exact: true }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async filterBy(label: TaskFilterLabel): Promise<void> {
    await this.screen.getByText(label, { exact: false }).first().tap();
  }

  async editTask(existingTitle: string, nextTitle: string): Promise<void> {
    const row = await this.scrollToText(existingTitle, { maxSwipes: 6 });
    await row.tap();
    await expect(this.screen.getByText('Edit Task', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.titleInput.fill(nextTitle);
    await this.hideKeyboardIfVisible();
    await this.saveTaskButton.tap();
    await expect(this.screen.getByText(nextTitle, { exact: true }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async completeTaskInList(title: string): Promise<void> {
    const row = await this.scrollToText(title, { maxSwipes: 6 });
    const box = await row.boundingBox();
    // Circle checkbox icon sits ~43dp from the left edge of the screen inside the task card
    await this.screen.tap(await this.dp(43), Math.round(box.y + box.height / 2));
  }

  async swipeTaskToTrash(title: string): Promise<void> {
    const row = await this.scrollToText(title, { maxSwipes: 6 });
    await row.swipe({ direction: 'left' });
    const confirmTrash = this.screen.getByText(/^Move to Trash$/i).last();
    if (await confirmTrash.isVisible({ timeout: 3_000 })) {
      await confirmTrash.tap();
    }
  }

  async swipeTaskToArchive(title: string): Promise<void> {
    const row = await this.scrollToText(title, { maxSwipes: 6 });
    await row.swipe({ direction: 'right' });
    const confirmArchive = this.screen.getByText(/^(Archive|Unarchive)$/i).last();
    if (await confirmArchive.isVisible({ timeout: 3_000 })) {
      await confirmArchive.tap();
    }
  }
}
