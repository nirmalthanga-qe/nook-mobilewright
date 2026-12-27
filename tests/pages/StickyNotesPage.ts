import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

/**
 * Sticky Notes screen (simplified to Sticky Notes only in Nook v2.2.10,
 * with expanded pastel paper color choices in v2.2.13).
 */
export class StickyNotesPage extends BasePage {
  get heading() {
    return this.screen.getByText('Sticky Notes', { exact: true }).first();
  }

  get addStickyButton() {
    return this.screen.getByText('Sticky', { exact: true });
  }

  get searchInput() {
    return this.screen.getByPlaceholder('Search sticky notes...');
  }

  get titleInput() {
    return this.screen.getByPlaceholder('Title (optional)...');
  }

  get bodyInput() {
    return this.screen.getByPlaceholder('Write a quick sticky note...');
  }

  get saveButton() {
    return this.screen.getByText('Save', { exact: true });
  }

  get cancelButton() {
    return this.screen.getByText('Cancel', { exact: true });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addStickyButton).toBeVisible({ timeout: 10_000 });
  }

  async createStickyNote(
    title: string,
    body: string,
    opts?: { pickAlternateColor?: boolean }
  ): Promise<void> {
    await this.addStickyButton.tap();
    await expect(this.bodyInput).toBeVisible({ timeout: 5_000 });
    if (opts?.pickAlternateColor) {
      const titleBox = await this.titleInput.boundingBox();
      // Tap 3rd pastel swatch above title input (expanded colors v2.2.13)
      await this.screen.tap(
        await this.dp(140),
        Math.max(await this.dp(80), Math.round(titleBox.y - (await this.dp(26))))
      );
    }
    if (title) {
      await this.titleInput.fill(title);
    }
    await this.bodyInput.fill(body);
    await this.hideKeyboardIfVisible();
    await this.saveButton.tap();
    await expect(this.screen.getByText(title || body, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async toggleArchiveFilter(): Promise<void> {
    const stickyBox = await this.addStickyButton.boundingBox();
    // "Sticky" text sits inside the "+ Sticky" pill; Lock icon is ~58dp left, Archive icon is ~105dp left
    await this.screen.tap(
      Math.round(stickyBox.x - (await this.dp(105))),
      Math.round(stickyBox.y + stickyBox.height / 2)
    );
  }

  async swipeRightToArchive(titleOrBody: string): Promise<void> {
    const card = await this.scrollToText(titleOrBody, { exact: false, maxSwipes: 6 });
    const box = await card.boundingBox();
    const { width } = await this.device.screenSize();
    await this.screen.swipe('right', {
      startX: Math.round(box.x + box.width * 0.2),
      startY: Math.round(box.y + box.height / 2),
      distance: Math.round(width * 0.45),
      duration: 300,
    });
    const confirmArchive = this.screen.getByText(/^(Archive|Unarchive)$/i).last();
    if (await confirmArchive.isVisible({ timeout: 4_000 })) {
      await confirmArchive.tap();
    }
  }

  async expectMakeFullNoteVisibleInOpenedSticky(): Promise<void> {
    await expect(this.screen.getByText('Make Full Note', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
  }

  async openStickyNote(titleOrBody: string): Promise<void> {
    const card = await this.scrollToText(titleOrBody, { exact: false, maxSwipes: 6 });
    await card.tap();
    await expect(this.bodyInput).toBeVisible({ timeout: 5_000 });
  }

  async editOpenedSticky(nextTitle: string, nextBody: string): Promise<void> {
    await this.titleInput.fill(nextTitle);
    await this.bodyInput.fill(nextBody);
    await this.hideKeyboardIfVisible();
    await this.saveButton.tap();
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.hideKeyboardIfVisible();
  }

  async clearSearch(): Promise<void> {
    await this.searchInput.clear();
    await this.hideKeyboardIfVisible();
  }

  async swipeLeftToTrash(titleOrBody: string): Promise<void> {
    const card = await this.scrollToText(titleOrBody, { exact: false, maxSwipes: 6 });
    const box = await card.boundingBox();
    const { width } = await this.device.screenSize();
    const startX = Math.round(box.x + box.width * 0.85);
    const distance = Math.min(Math.round(width * 0.4), Math.max(120, startX - 40));
    await this.screen.swipe('left', {
      startX,
      startY: Math.round(box.y + box.height / 2),
      distance,
      duration: 300,
    });
    const confirmTrash = this.screen.getByText(/^Move to Trash$/i).last();
    if (await confirmTrash.isVisible({ timeout: 4_000 })) {
      await confirmTrash.tap();
    }
  }

  async expectUndoSnackbarAndTapUndo(): Promise<void> {
    const undoBtn = this.screen.getByText('UNDO', { exact: true });
    await expect(undoBtn).toBeVisible({ timeout: 5_000 });
    await undoBtn.tap();
  }
}
