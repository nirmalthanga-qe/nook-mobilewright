import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class WhoAmIPage extends BasePage {
  get heading() {
    return this.screen.getByText('Who Am I?', { exact: true }).first();
  }

  get addButton() {
    return this.screen.getByText('Add', { exact: true }).first();
  }

  get searchInput() {
    return this.screen.getByPlaceholder('Search your identity fields...');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addButton).toBeVisible({ timeout: 10_000 });
  }

  async addField(keyLabel: string, value: string, category?: string): Promise<void> {
    await this.addButton.tap();
    await this.screen.getByPlaceholder('e.g. Name, Birthday, Blood Group...').fill(keyLabel);
    const textFields = this.screen.getByRole('textfield');
    const count = await textFields.count();
    // Second textfield in the Add Field sheet is the Value input
    await textFields.nth(Math.min(1, count - 1)).fill(value);
    await this.hideKeyboardIfVisible();

    if (category) {
      const chip = this.screen.getByText(category, { exact: true }).last();
      if (await chip.isVisible({ timeout: 2_000 })) {
        await chip.tap();
      }
    }

    await this.screen.getByText('Add Field', { exact: true }).tap();
    await expect(this.screen.getByText(keyLabel, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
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
    await this.screen.getByPlaceholder('Category name (e.g. Education, Goals...)').fill(name);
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

  async editFieldValue(fieldKey: string, nextValue: string): Promise<void> {
    const row = await this.scrollToText(fieldKey, { exact: false, maxSwipes: 6 });
    await row.tap();
    const textFields = this.screen.getByRole('textfield');
    const count = await textFields.count();
    await textFields.nth(Math.min(1, count - 1)).fill(nextValue);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save Changes', { exact: true }).tap();
    await expect(this.screen.getByText(nextValue, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }
}
