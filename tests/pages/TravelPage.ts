import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class TravelPage extends BasePage {
  get heading() {
    return this.screen.getByText('Travel', { exact: true }).first();
  }

  get addItemButton() {
    return this.screen.getByText('Item', { exact: true }).first();
  }

  get addCategoryButton() {
    return this.screen.getByText('Category', { exact: true }).first();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addItemButton).toBeVisible({ timeout: 10_000 });
  }

  async addPackingItem(name: string, category?: string): Promise<void> {
    await this.scrollToText('Item', { direction: 'down', maxSwipes: 6 });
    await this.addItemButton.tap();
    await this.screen
      .getByPlaceholder('Item name (e.g. Trekking Bag, Toothbrush, T-Shirts, Pen)')
      .fill(name);
    await this.hideKeyboardIfVisible();
    if (category) {
      const catChip = this.screen.getByText(category, { exact: true }).last();
      if (await catChip.isVisible({ timeout: 2_000 })) {
        await catChip.tap();
      }
    }
    await this.screen.getByText('Save Item', { exact: true }).tap();
    const added = await this.scrollToText(name, { maxSwipes: 6 });
    await expect(added).toBeVisible({ timeout: 8_000 });
  }

  async addCustomCategory(name: string): Promise<void> {
    await this.scrollToText('Category', { direction: 'down', maxSwipes: 6 });
    await this.addCategoryButton.tap();
    await this.screen
      .getByPlaceholder('Category name (e.g. Electronics, Medicine, Trekking)')
      .fill(name);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save', { exact: true }).last().tap();
    await expect(this.screen.getByText(name, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async togglePackingItem(name: string): Promise<void> {
    const item = await this.scrollToText(name, { maxSwipes: 8 });
    await item.tap();
  }

  async resetChecklist(): Promise<void> {
    const resetBtn = await this.scrollToText('Reset', { direction: 'down', maxSwipes: 8 });
    await resetBtn.tap();
  }

  async setTripNotes(notes: string): Promise<void> {
    await this.scrollToText('Trip Notes', { maxSwipes: 10 });
    await this.screen
      .getByPlaceholder('Flight numbers, hotel booking, reminders, emergency contacts...')
      .fill(notes);
    await this.hideKeyboardIfVisible();
  }

  async addPlaceToVisit(placeName: string, note?: string): Promise<void> {
    await this.scrollToText('Place name...', { exact: false, maxSwipes: 10 }).catch(() => {});
    const input = this.screen.getByPlaceholder('Place name...');
    await input.scrollIntoViewIfNeeded({ maxSwipes: 10, direction: 'up' });
    await input.fill(placeName);
    if (note) {
      await this.screen.getByPlaceholder('Note (opt)').fill(note);
    }
    await this.hideKeyboardIfVisible();
    // Tap the add button next to Place input
    const inputBox = await input.boundingBox();
    const { width } = await this.device.screenSize();
    await this.screen.tap(Math.round(width - 42), Math.round(inputBox.y + inputBox.height / 2));
    await expect(this.screen.getByText(placeName, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async addItineraryItem(opts: {
    day?: string;
    time?: string;
    title: string;
    location?: string;
  }): Promise<void> {
    const activityInput = this.screen.getByPlaceholder('Activity / plan...');
    await activityInput.scrollIntoViewIfNeeded({ maxSwipes: 10, direction: 'up' });
    if (opts.day) {
      await this.screen.getByPlaceholder('Day 1').fill(opts.day);
    }
    if (opts.time) {
      await this.screen.getByPlaceholder('Time (e.g. 9 AM)').fill(opts.time);
    }
    await activityInput.fill(opts.title);
    if (opts.location) {
      await this.screen.getByPlaceholder('Location (opt)').fill(opts.location);
    }
    await this.hideKeyboardIfVisible();
    const box = await activityInput.boundingBox();
    const { width } = await this.device.screenSize();
    await this.screen.tap(Math.round(width - 42), Math.round(box.y + box.height / 2));
    await expect(this.screen.getByText(opts.title, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async togglePlaceVisited(placeName: string): Promise<void> {
    const place = await this.scrollToText(placeName, { exact: false, maxSwipes: 8 });
    await place.tap();
  }

  async expectCustomLogoInItemModal(logoLabel: string): Promise<void> {
    await this.scrollToText('Item', { direction: 'down', maxSwipes: 10 });
    await this.addItemButton.tap();
    await expect(this.screen.getByText(logoLabel, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
    await this.screen.getByText('Cancel', { exact: true }).tap();
  }
}
