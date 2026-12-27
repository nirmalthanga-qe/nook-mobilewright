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
    await this.screen.tap(
      Math.round(width - (await this.dp(44))),
      Math.round(todayBox.y + todayBox.height / 2)
    );
  }

  async tapPrevDayArrow(): Promise<void> {
    const todayBox = await this.screen
      .getByText(/Today|Tomorrow|Yesterday|\d{4}-\d{2}-\d{2}/)
      .first()
      .boundingBox();
    await this.screen.tap(await this.dp(44), Math.round(todayBox.y + todayBox.height / 2));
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

  private async tapClosestAddButton(headerBox: { y: number; height: number }): Promise<void> {
    const headerMidY = headerBox.y + headerBox.height / 2;
    const rowTolerance = await this.dp(50);
    const addButtons = this.screen.getByText('Add', { exact: true });
    const count = await addButtons.count();
    let bestIndex = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < count; i++) {
      const box = await addButtons.nth(i).boundingBox();
      const dist = Math.abs(box.y + box.height / 2 - headerMidY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    }
    if (bestIndex >= 0 && bestDist < rowTolerance) {
      await addButtons.nth(bestIndex).tap();
    } else {
      await addButtons.last().tap();
    }
  }

  /**
   * Scrolls past Water Intake to reach the dedicated Weight Training section header
   * (avoiding the "Weight Training" item that also appears higher up in Daily Workout Plan).
   */
  private async scrollToWeightTrainingHeader() {
    await this.scrollToText('Water Intake', { maxSwipes: 8, direction: 'up' });
    await this.screen.swipe('up');
    const header = this.screen.getByText('Weight Training', { exact: true }).last();
    if (!(await header.isVisible({ timeout: 2_000 }))) {
      await header.scrollIntoViewIfNeeded({ maxSwipes: 6, direction: 'up' });
    }
    return header;
  }

  async addDailyPlanWorkout(
    slot: 'Morning Workout' | 'Evening Workout',
    name: string
  ): Promise<void> {
    await this.scrollToText(slot, { maxSwipes: 6 });
    const headerBox = await this.screen.getByText(slot, { exact: true }).boundingBox();
    await this.tapClosestAddButton(headerBox);
    await this.screen.getByPlaceholder('Workout name (e.g. Walking, Calisthenics...)').fill(name);
    await this.hideKeyboardIfVisible();
    await this.screen
      .getByText(/Save|Add/, { exact: false })
      .last()
      .tap();
    const added = await this.scrollToText(name, { maxSwipes: 4 });
    await expect(added).toBeVisible({ timeout: 8_000 });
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
    const header = await this.scrollToWeightTrainingHeader();
    const headerBox = await header.boundingBox();
    await this.tapClosestAddButton(headerBox);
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
    const header = await this.scrollToWeightTrainingHeader();
    await header.tap();
  }

  async addWeightTrainingWorkout(name: string): Promise<void> {
    const header = await this.scrollToWeightTrainingHeader();
    const headerBox = await header.boundingBox();
    await this.tapClosestAddButton(headerBox);

    await expect(this.screen.getByText('Add Weight Training', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByPlaceholder('e.g. Bench Press, Deadlift, Bicep Curls...').fill(name);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Add Workout', { exact: true }).tap();

    // Weight Training is collapsed by default (v2.2.6) and sits below Water Intake
    const wtHeader = await this.scrollToWeightTrainingHeader();
    const addedItem = this.screen.getByText(name, { exact: false }).first();
    if (!(await addedItem.isVisible({ timeout: 2_000 }))) {
      await wtHeader.tap();
      await addedItem.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    }
    await expect(addedItem).toBeVisible({ timeout: 8_000 });
  }

  /**
   * Mandatory Supplements (added in v2.2.6, with Food Logos in v2.2.7 & drag reorder in v2.2.8).
   */
  async addMandatorySupplement(foodName: string): Promise<void> {
    await this.scrollToText('Mandatory Supplements', { maxSwipes: 10 });
    const header = this.screen.getByText('Mandatory Supplements', { exact: true }).first();
    const headerBox = await header.boundingBox();
    await this.tapClosestAddButton(headerBox);

    await expect(this.screen.getByText('Add Mandatory Supplement', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await expect(this.screen.getByText(/Food Logos/i)).toBeVisible();
    await this.screen.getByPlaceholder('e.g. Boiled Egg, Whey Protein, Creatine...').fill(foodName);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Add Food', { exact: true }).tap();

    // Mandatory Supplements is also collapsed by default; expand if needed to verify the new row
    const supHeader = await this.scrollToText('Mandatory Supplements', { maxSwipes: 10 });
    const addedFood = this.screen.getByText(foodName, { exact: false }).first();
    if (!(await addedFood.isVisible({ timeout: 2_000 }))) {
      await supHeader.tap();
      await addedFood.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    }
    await expect(addedFood).toBeVisible({ timeout: 8_000 });
  }

  async openCustomizeModal(): Promise<void> {
    await this.scrollToText('Customize', { direction: 'down', maxSwipes: 10 });
    await this.customizeButton.tap();
    await expect(this.screen.getByText('Customize Fitness', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await expect(this.screen.getByText(/Active Sections/i)).toBeVisible();
  }

  async saveCustomizeTargets(): Promise<void> {
    const saveBtn = await this.scrollToText('Save Targets', { maxSwipes: 6 });
    await saveBtn.tap();
  }
}
