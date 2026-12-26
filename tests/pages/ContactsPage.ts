import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class ContactsPage extends BasePage {
  get heading() {
    return this.screen.getByText('Contacts', { exact: true }).first();
  }

  get addButton() {
    return this.screen.getByText('Add', { exact: true }).first();
  }

  get searchInput() {
    return this.screen.getByPlaceholder('Search name, phone, email, birthday, URL...');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addButton).toBeVisible({ timeout: 10_000 });
  }

  async addContact(opts: {
    firstName: string;
    lastName?: string;
    phone?: string;
    email?: string;
    birthday?: string;
  }): Promise<void> {
    await this.addButton.tap();
    await this.screen.getByPlaceholder('First name').fill(opts.firstName);
    if (opts.lastName) {
      await this.screen.getByPlaceholder('Last name').fill(opts.lastName);
    }
    if (opts.phone) {
      await this.screen.getByPlaceholder('+91 98765 43210').fill(opts.phone);
    }
    if (opts.email) {
      await this.screen.getByPlaceholder('name@example.com').fill(opts.email);
    }
    if (opts.birthday) {
      await this.screen.getByPlaceholder('e.g. 14 May 1995').fill(opts.birthday);
    }
    await this.hideKeyboardIfVisible();
    const saveBtn = await this.scrollToText('Save Contact', { maxSwipes: 6 });
    await saveBtn.tap();

    const fullName = [opts.firstName, opts.lastName].filter(Boolean).join(' ');
    await expect(this.screen.getByText(fullName, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async search(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.hideKeyboardIfVisible();
  }

  async editContactCompany(contactName: string, company: string): Promise<void> {
    const row = await this.scrollToText(contactName, { exact: false, maxSwipes: 6 });
    await row.tap();
    await this.screen.getByPlaceholder('Optional').last().fill(company);
    await this.hideKeyboardIfVisible();
    const updateBtn = await this.scrollToText('Update Contact', { maxSwipes: 6 });
    await updateBtn.tap();
    await expect(this.screen.getByText(company, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }
}
