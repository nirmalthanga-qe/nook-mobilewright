import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class ArchivePage extends BasePage {
  get heading() {
    return this.screen.getByText('Archive', { exact: true }).first();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
  }

  async expectEmpty(): Promise<void> {
    await expect(this.screen.getByText('Archive is empty', { exact: true })).toBeVisible({
      timeout: 8_000,
    });
  }

  async unarchiveFirstItem(): Promise<void> {
    await this.screen.getByText('Unarchive', { exact: true }).first().tap();
  }

  async moveFirstArchivedItemToTrash(): Promise<void> {
    await this.screen.getByText('Trash', { exact: true }).first().tap();
  }
}
