import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class FitnessPage extends BasePage {
  get heading() {
    return this.screen.getByText('Fitness', { exact: true }).first();
  }

  get customizeButton() {
    return this.screen.getByText('Customize', { exact: true });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.customizeButton).toBeVisible({ timeout: 10_000 });
  }

  /**
   * Navigates one day forward using the right chevron on the date switcher bar.
   * Used for REG-03 (navigating past Today into Tomorrow on the 7-day strip).
   */
  async tapNextDayArrow(): Promise<void> {
    const todayBox = await this.screen
      .getByText(/Today|Tomorrow|Yesterday|\d{4}-\d{2}-\d{2}/)
      .first()
      .boundingBox();
    const { width } = await this.device.screenSize();
    await this.screen.tap(Math.round(width - 44), Math.round(todayBox.y + todayBox.height / 2));
  }

  async tapPrevDayArrow(): Promise<void> {
    const todayBox = await this.screen
      .getByText(/Today|Tomorrow|Yesterday|\d{4}-\d{2}-\d{2}/)
      .first()
      .boundingBox();
    await this.screen.tap(44, Math.round(todayBox.y + todayBox.height / 2));
  }

  async fillBodyMetrics(heightCm: string, currentKg: string, targetKg: string): Promise<void> {
    await this.scrollToText('Body Metrics', { direction: 'down', maxSwipes: 6 });
    await this.screen.getByPlaceholder('175').fill(heightCm);
    await this.screen.getByPlaceholder('74.5').fill(currentKg);
    await this.screen.getByPlaceholder('68.0').fill(targetKg);
    await this.hideKeyboardIfVisible();
    await expect(this.screen.getByText(/BMI \d+\.\d/)).toBeVisible({ timeout: 8_000 });
  }

  async toggleWorkoutPlanItem(itemName: string): Promise<void> {
    const row = await this.scrollToText(itemName, { maxSwipes: 6 });
    await row.tap();
  }

  async addDailyPlanWorkout(
    slot: 'Morning Workout' | 'Evening Workout',
    name: string
  ): Promise<void> {
    await this.scrollToText(slot, { maxSwipes: 6 });
    const headerBox = await this.screen.getByText(slot, { exact: true }).boundingBox();
    const addButtons = this.screen.getByText('Add', { exact: true });
    const count = await addButtons.count();
    for (let i = 0; i < count; i++) {
      const btn = addButtons.nth(i);
      const box = await btn.boundingBox();
      if (Math.abs(box.y - headerBox.y) < 60) {
        await btn.tap();
        break;
      }
    }
    await this.screen.getByPlaceholder('Workout name (e.g. Walking, Calisthenics...)').fill(name);
    await this.hideKeyboardIfVisible();
    await this.screen
      .getByText(/Save|Add/, { exact: false })
      .last()
      .tap();
    await expect(this.screen.getByText(name, { exact: true }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async decrementWaterGlasses(times = 1): Promise<void> {
    await this.scrollToText('Water Intake', { maxSwipes: 6 });
    const waterHeaderBox = await this.screen
      .getByText(/Glasses|Glass/, { exact: true })
      .boundingBox();
    const { width } = await this.device.screenSize();
    for (let i = 0; i < times; i++) {
      await this.screen.tap(Math.round(width * 0.22), Math.round(waterHeaderBox.y));
    }
  }

  async toggleCustomizeSection(sectionLabel: 'Daily Plan' | 'Water Intake'): Promise<void> {
    await this.screen.getByText(sectionLabel, { exact: false }).first().tap();
  }

  async expectCustomLogoInWeightModal(logoLabel: string): Promise<void> {
    await this.scrollToText('Weight Training', { maxSwipes: 8 });
    const headerBox = await this.screen.getByText('Weight Training', { exact: true }).boundingBox();
    const addButtons = this.screen.getByText('Add', { exact: true });
    const count = await addButtons.count();
    for (let i = 0; i < count; i++) {
      const btn = addButtons.nth(i);
      const box = await btn.boundingBox();
      if (Math.abs(box.y - headerBox.y) < 60) {
        await btn.tap();
        break;
      }
    }
    await expect(this.screen.getByText(logoLabel, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
    await this.screen.getByText('Cancel', { exact: true }).tap();
  }

  async incrementWaterGlasses(times = 1): Promise<void> {
    await this.scrollToText('Water Intake', { maxSwipes: 6 });
    const waterHeaderBox = await this.screen
      .getByText(/Glasses|Glass/, { exact: true })
      .boundingBox();
    const { width } = await this.device.screenSize();
    for (let i = 0; i < times; i++) {
      // Tap the right "+" round button aligned horizontally with the water center counter
      await this.screen.tap(Math.round(width * 0.78), Math.round(waterHeaderBox.y));
    }
  }

  /**
   * Weight Training is collapsed by default since Nook v2.2.6.
   * Tapping the "Weight Training" header expands/collapses its list.
   */
  async toggleWeightTrainingExpanded(): Promise<void> {
    const header = await this.scrollToText('Weight Training', { maxSwipes: 8 });
    await header.tap();
  }

  async addWeightTrainingWorkout(name: string): Promise<void> {
    await this.scrollToText('Weight Training', { maxSwipes: 8 });
    // Tap the "Add" button aligned with the Weight Training header
    const headerBox = await this.screen.getByText('Weight Training', { exact: true }).boundingBox();
    const addButtons = this.screen.getByText('Add', { exact: true });
    const count = await addButtons.count();
    let tapped = false;
    for (let i = 0; i < count; i++) {
      const btn = addButtons.nth(i);
      const box = await btn.boundingBox();
      if (Math.abs(box.y - headerBox.y) < 60) {
        await btn.tap();
        tapped = true;
        break;
      }
    }
    if (!tapped) {
      await addButtons.last().tap();
    }

    await expect(this.screen.getByText('Add Weight Training', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByPlaceholder('e.g. Bench Press, Deadlift, Bicep Curls...').fill(name);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Add Workout', { exact: true }).tap();
    await expect(this.screen.getByText(name, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  /**
   * Mandatory Supplements (added in v2.2.6, with Food Logos in v2.2.7 & drag reorder in v2.2.8).
   */
  async addMandatorySupplement(foodName: string): Promise<void> {
    await this.scrollToText('Mandatory Supplements', { maxSwipes: 10 });
    const headerBox = await this.screen
      .getByText('Mandatory Supplements', { exact: true })
      .boundingBox();
    const addButtons = this.screen.getByText('Add', { exact: true });
    const count = await addButtons.count();
    let tapped = false;
    for (let i = 0; i < count; i++) {
      const btn = addButtons.nth(i);
      const box = await btn.boundingBox();
      if (Math.abs(box.y - headerBox.y) < 60) {
        await btn.tap();
        tapped = true;
        break;
      }
    }
    if (!tapped) {
      await addButtons.last().tap();
    }

    await expect(this.screen.getByText('Add Mandatory Supplement', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await expect(this.screen.getByText('Food Logos', { exact: true })).toBeVisible();
    await this.screen.getByPlaceholder('e.g. Boiled Egg, Whey Protein, Creatine...').fill(foodName);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Add Food', { exact: true }).tap();
    await expect(this.screen.getByText(foodName, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async openCustomizeModal(): Promise<void> {
    await this.scrollToText('Customize', { direction: 'down', maxSwipes: 10 });
    await this.customizeButton.tap();
    await expect(this.screen.getByText('Customize Fitness', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await expect(this.screen.getByText('Active Sections', { exact: true })).toBeVisible();
  }

  async saveCustomizeTargets(): Promise<void> {
    const saveBtn = await this.scrollToText('Save Targets', { maxSwipes: 6 });
    await saveBtn.tap();
  }
}
