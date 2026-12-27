import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class DocumentsPage extends BasePage {
  get heading() {
    return this.screen.getByText('Documents', { exact: true }).first();
  }

  get addButton() {
    return this.screen.getByText('Add', { exact: true }).first();
  }

  get saveButton() {
    return this.screen.getByText('Save', { exact: true }).last();
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addButton).toBeVisible({ timeout: 10_000 });
  }

  async selectTab(tabLabel: string): Promise<void> {
    await this.screen.getByText(tabLabel, { exact: false }).first().tap();
  }

  async createIdDocument(opts: {
    idNumber: string;
    label: string;
    authority?: string;
    holder?: string;
    expiryDDMMYYYY?: string;
  }): Promise<void> {
    await this.selectTab('IDs');
    await this.addButton.tap();
    await this.screen.getByPlaceholder('ID / Document Number *').fill(opts.idNumber);
    await this.screen.getByPlaceholder('Title / Label').fill(opts.label);
    if (opts.authority) {
      await this.screen.getByPlaceholder('Issuing Authority').fill(opts.authority);
    }
    if (opts.holder) {
      await this.screen.getByPlaceholder('Holder / Owner Name').fill(opts.holder);
    }
    if (opts.expiryDDMMYYYY) {
      await this.hideKeyboardIfVisible();
      const expiryInput = this.screen.getByPlaceholder('Expiry (DD-MM-YYYY)');
      await expiryInput.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
      await expiryInput.fill(opts.expiryDDMMYYYY);
    }
    await this.hideKeyboardIfVisible();
    await this.saveButton.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    await this.saveButton.tap();
    await expect(this.screen.getByText(opts.label, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async createInsurancePolicy(opts: {
    policyNumber: string;
    planName: string;
    provider: string;
    coveredAsset?: string;
    coverage?: string;
    renewalDDMMYYYY?: string;
  }): Promise<void> {
    await this.selectTab('Insurance');
    await this.addButton.tap();
    await expect(this.screen.getByText('Add to Documents', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    // Add to Documents modal always defaults to IDs; switch domain chip inside the modal
    await this.screen.getByText('Insurance', { exact: true }).last().tap();
    await this.screen.getByPlaceholder('Policy Number *').fill(opts.policyNumber);
    await this.screen.getByPlaceholder('Plan / Policy Name').fill(opts.planName);
    await this.screen.getByPlaceholder('Provider (HDFC Ergo, LIC...)').fill(opts.provider);
    if (opts.coveredAsset) {
      await this.screen
        .getByPlaceholder('Covered Vehicle / Property / Family')
        .fill(opts.coveredAsset);
    }
    if (opts.coverage) {
      await this.screen.getByPlaceholder('Sum Insured').fill(opts.coverage);
    }
    if (opts.renewalDDMMYYYY) {
      await this.hideKeyboardIfVisible();
      const renewalInput = this.screen.getByPlaceholder('Renewal (DD-MM-YYYY)');
      await renewalInput.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
      await renewalInput.fill(opts.renewalDDMMYYYY);
    }
    await this.hideKeyboardIfVisible();
    await this.saveButton.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    await this.saveButton.tap();
    await expect(this.screen.getByText(opts.planName, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async createBankingCard(opts: {
    bankName: string;
    cardName: string;
    cardNumber: string;
    holderName?: string;
    expiryMMYY?: string;
    cvv?: string;
  }): Promise<void> {
    await this.selectTab('Banking');
    await this.addButton.tap();
    await expect(this.screen.getByText('Add to Documents', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByText('Banking', { exact: true }).last().tap();
    await this.screen.getByPlaceholder('Bank Name * (e.g. HDFC, ICICI, SBI)').fill(opts.bankName);
    await this.screen.getByPlaceholder('Card Name (e.g. Regalia Gold)').fill(opts.cardName);
    await this.screen.getByPlaceholder('Card Number').fill(opts.cardNumber);
    if (opts.holderName) {
      await this.screen.getByPlaceholder('Holder Name').fill(opts.holderName);
    }
    if (opts.expiryMMYY) {
      await this.hideKeyboardIfVisible();
      const expiryInput = this.screen.getByPlaceholder('Expiry (MM/YY)');
      await expiryInput.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
      await expiryInput.fill(opts.expiryMMYY);
    }
    if (opts.cvv) {
      await this.hideKeyboardIfVisible();
      const cvvInput = this.screen.getByPlaceholder('CVV');
      await cvvInput.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
      await cvvInput.fill(opts.cvv);
    }
    await this.hideKeyboardIfVisible();
    await this.saveButton.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    await this.saveButton.tap();
    await expect(this.screen.getByText(opts.cardName, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async createCustomDocumentType(name: string): Promise<void> {
    // Open Add to Documents modal where "+ Type" chip is always unobstructed and never edge-clipped
    await this.addButton.tap();
    await expect(this.screen.getByText('Add to Documents', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByText('Type', { exact: true }).last().tap();
    await this.screen
      .getByPlaceholder('Document type (e.g. Medical, Education, Property, Tax)')
      .fill(name);
    await this.hideKeyboardIfVisible();
    await this.saveButton.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    await this.saveButton.tap();
    await expect(this.screen.getByText(name, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async createBankingAccount(opts: {
    bankName: string;
    accountLabel: string;
    accountNumber: string;
    ifscCode?: string;
    branchOrUpi?: string;
  }): Promise<void> {
    await this.selectTab('Banking');
    await this.addButton.tap();
    await expect(this.screen.getByText('Add to Documents', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByText('Banking', { exact: true }).last().tap();
    await this.screen.getByText('Account', { exact: true }).last().tap();
    await this.screen.getByPlaceholder('Bank Name * (e.g. HDFC, ICICI, SBI)').fill(opts.bankName);
    await this.screen
      .getByPlaceholder('Account Label (e.g. Primary Savings)')
      .fill(opts.accountLabel);
    await this.screen.getByPlaceholder('Account Number').fill(opts.accountNumber);
    if (opts.ifscCode) {
      await this.hideKeyboardIfVisible();
      const ifscInput = this.screen.getByPlaceholder('IFSC Code');
      await ifscInput.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
      await ifscInput.fill(opts.ifscCode);
    }
    if (opts.branchOrUpi) {
      await this.hideKeyboardIfVisible();
      const branchInput = this.screen.getByPlaceholder('Branch / UPI ID');
      await branchInput.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
      await branchInput.fill(opts.branchOrUpi);
    }
    await this.hideKeyboardIfVisible();
    await this.saveButton.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    await this.saveButton.tap();
    await expect(this.screen.getByText(opts.accountLabel, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  /**
   * Taps the eye icon on a Banking/ID card to unmask sensitive number & CVV.
   */
  async toggleRevealOnCard(cardTitle: string): Promise<void> {
    const titleEl = await this.scrollToText(cardTitle, { exact: false, maxSwipes: 6 });
    const box = await titleEl.boundingBox();
    const { width } = await this.device.screenSize();
    // Eye icon sits in cardTop right-side (left of edit icon) directly above cardTitle
    await this.screen.tap(
      Math.round(width - (await this.dp(85))),
      Math.max(await this.dp(80), Math.round(box.y - (await this.dp(26))))
    );
  }

  async openEditOnCard(cardTitle: string): Promise<void> {
    const titleEl = await this.scrollToText(cardTitle, { exact: false, maxSwipes: 6 });
    const box = await titleEl.boundingBox();
    const { width } = await this.device.screenSize();
    await this.screen.tap(
      Math.round(width - (await this.dp(47))),
      Math.max(await this.dp(80), Math.round(box.y - (await this.dp(26))))
    );
  }

  async tapAttachPdfInEditor(): Promise<void> {
    const pdfBtn = await this.scrollToText('PDF', { maxSwipes: 6 });
    await pdfBtn.tap();
  }
}
