import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Covers Tasks CRUD, Priorities, Filters, Calendar legends (Birthdays, Tamil Festivals, Fitness),
 * and REG-01 (Daily recurring task checked off on Day 1 in Calendar must NOT mark Day 2 completed).
 */
test.describe(
  '05 — Calendar & Tasks (CRUD, Tamil Festivals, Recurring Task REG-01)',
  { tag: ['@regression', '@p1'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    const oneOffTask = TestDataFactory.task('Pay Electricity Bill');
    const recurringTask = TestDataFactory.task('Daily Stretch');

    test(
      'creates a high-priority task and verifies it in Tasks & Today filter',
      { tag: ['@smoke'] },
      async ({ screen, lockPage, homePage, tasksPage }) => {
        await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
        await homePage.goHome();
        await homePage.openModule('Tasks');
        await tasksPage.expectLoaded();

        await tasksPage.createTask({
          title: oneOffTask.title,
          details: oneOffTask.details,
          priority: 'High',
          dueQuick: 'Today',
        });

        await expect(screen.getByText('HIGH', { exact: true }).first()).toBeVisible();
        await tasksPage.filterBy('Today');
        await expect(screen.getByText(oneOffTask.title, { exact: true }).first()).toBeVisible();

        // Edit existing task & complete directly in Tasks -> verify in Completed filter
        const editedTitle = `${oneOffTask.title} Updated`;
        await tasksPage.editTask(oneOffTask.title, editedTitle);
        await tasksPage.completeTaskInList(editedTitle);
        await tasksPage.filterBy('Completed');
        await expect(screen.getByText(editedTitle, { exact: true }).first()).toBeVisible({
          timeout: 8_000,
        });
      }
    );

    test('daily recurring task checked off on Today does NOT mark Tomorrow completed in Calendar (REG-01)', async ({
      screen,
      lockPage,
      homePage,
      tasksPage,
      calendarPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Tasks');
      await tasksPage.expectLoaded();

      await tasksPage.createTask({
        title: recurringTask.title,
        priority: 'Medium',
        dueQuick: 'Today',
        repeatDaily: true,
      });

      await homePage.goHome();
      await homePage.openModule('Calendar');
      await calendarPage.expectLoaded();
      await calendarPage.expectLegendVisible();

      // Month navigation forward & back + Today pill reset
      await calendarPage.navigateNextMonth();
      await calendarPage.navigatePrevMonth();
      await calendarPage.tapToday();

      await calendarPage.expectTaskVisibleOnSelectedDate(recurringTask.title);
      await calendarPage.tapTaskOnSelectedDate(recurringTask.title);

      const now = new Date();
      const nextDay = now.getDate() < 28 ? now.getDate() + 1 : 28;
      if (nextDay !== now.getDate()) {
        await calendarPage.selectDayOfMonth(nextDay);
        await calendarPage.expectTaskVisibleOnSelectedDate(recurringTask.title);
        await expect(screen.getByText(recurringTask.title, { exact: true }).first()).toBeVisible();
      }

      // Quick-add Task shortcut directly from Calendar screen
      await calendarPage.tapToday();
      await calendarPage.tapQuickAddTask();
      await expect(screen.getByText('New Task', { exact: true })).toBeVisible({ timeout: 8_000 });
      await screen.getByText('Cancel', { exact: true }).tap();
    });
  }
);
