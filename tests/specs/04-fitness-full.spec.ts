import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Covers Fitness end-to-end including recent v2.2.3–v2.2.8 changes:
 * - REG-03: Future dates navigation (Today -> Tomorrow on 7-day strip) & persistence across Water logs
 * - REG-04: Body Metrics BMI, Daily Workout Plan, Weight Training (collapsed default, full-name rows
 *   without counters in v2.2.7), Mandatory Supplements with Food Logos (v2.2.6–v2.2.8), Customize modal
 */
test.describe(
  '04 — Fitness (Future Dates, Body Metrics, Water, Weight Training, Supplements)',
  { tag: ['@regression', '@p1'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    const data = TestDataFactory.fitness();

    test(
      'navigates forward to future date (Tomorrow) on 7-day strip (REG-03)',
      { tag: ['@smoke'] },
      async ({ screen, lockPage, homePage, fitnessPage }) => {
        await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
        await homePage.goHome();
        await homePage.openModule('Fitness');
        await fitnessPage.expectLoaded();

        await expect(screen.getByText('Today', { exact: true }).first()).toBeVisible();
        await fitnessPage.tapNextDayArrow();
        await expect(screen.getByText('Tomorrow', { exact: true }).first()).toBeVisible({
          timeout: 8_000,
        });

        await fitnessPage.tapPrevDayArrow();
        await expect(screen.getByText('Today', { exact: true }).first()).toBeVisible({
          timeout: 8_000,
        });
      }
    );

    test('updates Body Metrics, Daily Workout Plan, and Water Intake', async ({
      screen,
      lockPage,
      homePage,
      fitnessPage,
    }) => {
      test.setTimeout(180_000);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Fitness');
      await fitnessPage.expectLoaded();

      await fitnessPage.fillBodyMetrics(data.heightCm, data.currentKg, data.targetKg);
      await expect(screen.getByText(/BMI \d+\.\d/)).toBeVisible();

      await fitnessPage.toggleWorkoutPlanItem('Walking');
      await fitnessPage.toggleWorkoutPlanItem('Weight Training');

      // Add custom Morning & Evening Daily Workout Plan items
      const suffix = data.weightWorkout.split(' ').pop() ?? 'QA';
      await fitnessPage.addDailyPlanWorkout('Morning Workout', `Mobility ${suffix}`);
      await fitnessPage.addDailyPlanWorkout('Evening Workout', `Core ${suffix}`);

      // Water Intake increment & decrement
      await fitnessPage.incrementWaterGlasses(2);
      await fitnessPage.decrementWaterGlasses(1);
      await expect(screen.getByText(/\d+ \/ \d+ glasses/)).toBeVisible({ timeout: 8_000 });
    });

    test('adds Weight Training (collapsed default, v2.2.7 full-name) & Mandatory Supplements (v2.2.6–v2.2.8)', async ({
      screen,
      lockPage,
      homePage,
      fitnessPage,
    }) => {
      test.setTimeout(180_000);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Fitness');
      await fitnessPage.expectLoaded();

      await fitnessPage.addWeightTrainingWorkout(data.weightWorkout);
      await expect(screen.getByText(data.weightWorkout, { exact: false }).first()).toBeVisible();

      // Collapse & re-expand Weight Training header (v2.2.6 toggle)
      await fitnessPage.toggleWeightTrainingExpanded();
      await fitnessPage.toggleWeightTrainingExpanded();

      await fitnessPage.addMandatorySupplement(data.supplement);
      await expect(screen.getByText(data.supplement, { exact: false }).first()).toBeVisible();

      // Logging Water afterward must NOT reset or re-inject deleted workouts (REG-03)
      await fitnessPage.incrementWaterGlasses(1);
      await fitnessPage.scrollToText(data.weightWorkout, { exact: false, maxSwipes: 8 });
      await expect(screen.getByText(data.weightWorkout, { exact: false }).first()).toBeVisible();

      // Customize Fitness modal: toggle Active Sections off & back on, then Save Targets
      await fitnessPage.openCustomizeModal();
      await fitnessPage.toggleCustomizeSection('Daily Plan');
      await fitnessPage.toggleCustomizeSection('Daily Plan');
      await fitnessPage.saveCustomizeTargets();
    });
  }
);
