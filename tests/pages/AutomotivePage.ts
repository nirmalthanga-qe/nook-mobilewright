import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class AutomotivePage extends BasePage {
  get heading() {
    return this.screen.getByText('Automotive', { exact: true }).first();
  }

  get addVehicleButton() {
    return this.screen.getByText('Vehicle', { exact: true }).first();
  }

  get addFirstVehicleButton() {
    return this.screen.getByText('Add First Vehicle', { exact: true });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.addVehicleButton).toBeVisible({ timeout: 10_000 });
  }

  async addVehicle(opts: {
    name: string;
    plate?: string;
    odometerKm?: string;
    nextServiceDDMMYYYY?: string;
    insuranceDDMMYYYY?: string;
    pucDDMMYYYY?: string;
  }): Promise<void> {
    if (await this.addFirstVehicleButton.isVisible({ timeout: 2_000 })) {
      await this.addFirstVehicleButton.tap();
    } else {
      await this.addVehicleButton.tap();
    }

    await this.screen
      .getByPlaceholder('Vehicle name (e.g. Honda City, Honda CB350)')
      .fill(opts.name);
    if (opts.plate) {
      await this.screen.getByPlaceholder('Plate number (optional)').fill(opts.plate);
    }
    if (opts.odometerKm) {
      await this.screen.getByPlaceholder('Current km').fill(opts.odometerKm);
    }
    if (opts.nextServiceDDMMYYYY) {
      await this.screen
        .getByPlaceholder('Next service (DD-MM-YYYY)')
        .fill(opts.nextServiceDDMMYYYY);
    }
    if (opts.insuranceDDMMYYYY) {
      await this.screen
        .getByPlaceholder('Insurance renewal (DD-MM-YYYY)')
        .fill(opts.insuranceDDMMYYYY);
    }
    if (opts.pucDDMMYYYY) {
      await this.screen.getByPlaceholder('PUC (DD-MM-YYYY)').fill(opts.pucDDMMYYYY);
    }

    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save', { exact: true }).last().tap();
    await expect(this.screen.getByText(opts.name, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async logFuel(opts: {
    title: string;
    amount: string;
    liters?: string;
    odometer?: string;
  }): Promise<void> {
    const btn = await this.scrollToText('Log Fuel', { maxSwipes: 5 });
    await btn.tap();
    await this.screen.getByPlaceholder('Title (e.g. Full Tank, Oil Change)').fill(opts.title);
    await this.screen.getByPlaceholder('Amount').fill(opts.amount);
    if (opts.liters) {
      await this.screen.getByPlaceholder('Liters').fill(opts.liters);
    }
    if (opts.odometer) {
      await this.screen.getByPlaceholder('Odometer km').fill(opts.odometer);
    }
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save Log', { exact: true }).tap();
    await expect(this.screen.getByText(opts.title, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async logService(opts: { title: string; amount: string; odometer?: string }): Promise<void> {
    const btn = await this.scrollToText('Log Service', { maxSwipes: 5 });
    await btn.tap();
    await this.screen.getByPlaceholder('Title (e.g. Full Tank, Oil Change)').fill(opts.title);
    await this.screen.getByPlaceholder('Amount').fill(opts.amount);
    if (opts.odometer) {
      await this.screen.getByPlaceholder('Odometer km').fill(opts.odometer);
    }
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save Log', { exact: true }).tap();
    await expect(this.screen.getByText(opts.title, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async logExpense(opts: { title: string; amount: string; notes?: string }): Promise<void> {
    const btn = await this.scrollToText('Expense', { maxSwipes: 5 });
    await btn.tap();
    await this.screen.getByPlaceholder('Title (e.g. Full Tank, Oil Change)').fill(opts.title);
    await this.screen.getByPlaceholder('Amount').fill(opts.amount);
    if (opts.notes) {
      await this.screen
        .getByPlaceholder('Optional notes (station, service center...)')
        .fill(opts.notes);
    }
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save Log', { exact: true }).tap();
    await expect(this.screen.getByText(opts.title, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async editCurrentVehicleOdometer(newKm: string): Promise<void> {
    const editBtn = await this.scrollToText('Edit', { direction: 'down', maxSwipes: 6 });
    await editBtn.tap();
    await this.screen.getByPlaceholder('Current km').fill(newKm);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Save', { exact: true }).last().tap();
    await expect(this.screen.getByText(newKm, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  /**
   * Left-swipe delete on vehicle cards (added in Nook v2.2.13).
   */
  async swipeLeftToDeleteVehicle(vehicleName: string): Promise<void> {
    const card = await this.scrollToText(vehicleName, { direction: 'down', maxSwipes: 6 });
    await card.swipe({ direction: 'left' });
    const confirmDelete = this.screen.getByText(/Delete/i).last();
    if (await confirmDelete.isVisible({ timeout: 3_000 })) {
      await confirmDelete.tap();
    }
  }
}
