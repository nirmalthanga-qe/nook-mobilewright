import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

/**
 * Trash screen (permanent delete & Empty Trash regression-hardened in Nook v2.2.11).
 */
export class TrashPage extends BasePage {
  get heading() {
    return this.screen.getByText('Trash', { exact: true }).first();
  }

  get emptyTrashButton() {
    return this.screen.getByText('Empty Trash', { exact: true });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
  }

  async expectEmpty(): Promise<void> {
    await expect(this.screen.getByText('Trash is empty', { exact: true })).toBeVisible({
      timeout: 10_000,
    });
  }

  async expectItemVisible(title: string): Promise<void> {
    const item = await this.scrollToText(title, { exact: false, maxSwipes: 6 });
    await expect(item).toBeVisible({ timeout: 8_000 });
  }

  async restoreFirstItem(): Promise<void> {
    await this.screen.getByText('Restore', { exact: true }).first().tap();
  }

  async deleteFirstItemForever(): Promise<void> {
    // Tap the destructive permanent-delete icon/button next to Restore
    const restoreBox = await this.screen
      .getByText('Restore', { exact: true })
      .first()
      .boundingBox();
    const { width } = await this.device.screenSize();
    await this.screen.tap(
      Math.round(width - (await this.dp(42))),
      Math.round(restoreBox.y + restoreBox.height / 2)
    );
    await expect(this.screen.getByText('Delete Permanently', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByText('Delete Forever', { exact: true }).tap();
  }

  async emptyTrash(): Promise<void> {
    await this.emptyTrashButton.tap();
    // Confirm Android Alert dialog ("Empty Trash")
    await this.screen.getByText('Empty Trash', { exact: true }).last().tap();
    await this.expectEmpty();
  }
}
