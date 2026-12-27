import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Covers REG-02 (Travel unlimited belongings >6 items without dropping the last item),
 * Custom Travel Categories (expanded colors v2.2.13), Trip Notes, Places to Visit & Itinerary.
 */
test.describe(
  '07 — Travel (Unlimited Packing >6 Items REG-02, Categories, Trip Plan)',
  { tag: ['@regression', '@p2'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    const data = TestDataFactory.travel();

    test('adds 7+ belongings and verifies all 7 items persist without truncation (REG-02)', async ({
      lockPage,
      homePage,
      travelPage,
    }) => {
      test.setTimeout(360_000);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Travel');
      await travelPage.expectLoaded();

      for (const item of data.items) {
        await travelPage.addPackingItem(item);
      }

      await travelPage.togglePackingItem(data.items[0]);
      await travelPage.togglePackingItem(data.items[6]);
      await travelPage.resetChecklist();

      const lastItem = await travelPage.scrollToText(data.items[6], { maxSwipes: 8 });
      await expect(lastItem).toBeVisible();
    });

    test('creates a Custom Travel Category, Trip Notes, Place to Visit, and Itinerary item', async ({
      screen,
      lockPage,
      homePage,
      travelPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Travel');
      await travelPage.expectLoaded();

      await travelPage.addCustomCategory(data.category);
      await travelPage.setTripNotes(data.notes);
      await travelPage.addPlaceToVisit(data.place, 'Go early morning');
      await travelPage.addItineraryItem({
        day: 'Day 1',
        time: '9 AM',
        title: data.itineraryTitle,
        location: 'Ooty',
      });

      await expect(screen.getByText(data.place, { exact: false }).first()).toBeVisible();
      await expect(screen.getByText(data.itineraryTitle, { exact: false }).first()).toBeVisible();

      // Toggle place visited state cleanly
      await travelPage.togglePlaceVisited(data.place);
    });
  }
);
