import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class FavoritesPage extends BasePage {
  get heading() {
    return this.screen.getByText('My Favorites', { exact: true }).first();
  }

  get addButton() {
    return this.screen.getByText('Add', { exact: true }).first();
  }

  get searchInput() {
    return this.screen.getByPlaceholder('Search favorites (e.g. God, Color, Food, Car...)');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addButton).toBeVisible({ timeout: 10_000 });
  }

  async addFavorite(keyLabel: string, value: string, category?: string): Promise<void> {
    await this.addButton.tap();
    await this.screen.getByPlaceholder('e.g. Color, God, Food, Season, Car...').fill(keyLabel);
    const textFields = this.screen.getByRole('textfield');
    const count = await textFields.count();
    await textFields.nth(Math.min(1, count - 1)).fill(value);
    await this.hideKeyboardIfVisible();

    if (category) {
      const chip = this.screen.getByText(category, { exact: true }).last();
      if (await chip.isVisible({ timeout: 2_000 })) {
        await chip.tap();
      }
    }

    const saveBtn = await this.scrollToText('Save Favorite', { maxSwipes: 4 });
    await saveBtn.tap();
    await expect(this.screen.getByText(value, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async addCategory(name: string): Promise<void> {
    await this.hideKeyboardIfVisible();
    const addCatBtn = this.screen.getByText('Category', { exact: true }).first();
    const allChip = this.screen.getByText(/^All \(/).first();
    await this.scrollChipStripTo(allChip, addCatBtn, 6);
    await addCatBtn.tap();
    await this.screen.getByPlaceholder('Category name (e.g. Gadgets, Sports...)').fill(name);
    await this.hideKeyboardIfVisible();
    await this.screen
      .getByText(/Save|Add/, { exact: false })
      .last()
      .tap();
    await expect(this.screen.getByText(name, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.hideKeyboardIfVisible();
  }

  async expectCustomLogoInAddModal(logoLabel: string): Promise<void> {
    await this.addButton.tap();
    const logo = await this.scrollToText(logoLabel, { exact: false, maxSwipes: 5 });
    await expect(logo).toBeVisible({ timeout: 8_000 });
    await this.screen.getByText('Cancel', { exact: true }).tap();
  }
}
