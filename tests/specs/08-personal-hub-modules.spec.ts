import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Covers Who Am I?, My Favorites, Contacts, and Automotive (v2.2.4–v2.2.13 updates).
 */
test.describe(
  '08 — Who Am I, Favorites, Contacts & Automotive',
  { tag: ['@regression', '@p2'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    const data = TestDataFactory.personalHub();

    test('Who Am I? — adds, edits, searches custom identity field and adds category', async ({
      lockPage,
      homePage,
      whoAmIPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Who Am I?');
      await whoAmIPage.expectLoaded();

      await whoAmIPage.addField(
        data.whoAmIField.key,
        data.whoAmIField.value,
        data.whoAmIField.category
      );
      await whoAmIPage.editFieldValue(data.whoAmIField.key, 'O+ Verified');
      await whoAmIPage.search(data.whoAmIField.key);
      await whoAmIPage.addCategory(data.whoAmICategory);
    });

    test('My Favorites — adds favorite item, searches, and adds custom category', async ({
      lockPage,
      homePage,
      favoritesPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('My Favorites');
      await favoritesPage.expectLoaded();

      await favoritesPage.addFavorite(
        data.favorite.key,
        data.favorite.value,
        data.favorite.category
      );
      await favoritesPage.search(data.favorite.value);
      await favoritesPage.addCategory(data.favoriteCategory);
    });

    test('Contacts — creates encrypted contact, edits company, and filters via search', async ({
      screen,
      lockPage,
      homePage,
      contactsPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Contacts');
      await contactsPage.expectLoaded();

      await contactsPage.addContact(data.contact);
      await contactsPage.editContactCompany(data.contact.firstName, 'Nook QA Labs');
      await contactsPage.search(data.contact.lastName);
      await expect(
        screen
          .getByText(`${data.contact.firstName} ${data.contact.lastName}`, { exact: false })
          .first()
      ).toBeVisible();
    });

    test('Automotive — adds vehicle, edits odometer, logs fuel/service/expense, checks Home alerts, and left-swipes delete (v2.2.13)', async ({
      screen,
      lockPage,
      homePage,
      automotivePage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Automotive');
      await automotivePage.expectLoaded();

      await automotivePage.addVehicle({
        name: data.vehicle.name,
        plate: data.vehicle.plate,
        odometerKm: data.vehicle.odometerKm,
        nextServiceDDMMYYYY: data.vehicle.soonDate,
        insuranceDDMMYYYY: data.vehicle.soonDate,
      });

      await automotivePage.logFuel({
        title: data.vehicle.fuelTitle,
        amount: '1150',
        liters: '11.2',
        odometer: '12450',
      });

      await automotivePage.logService({
        title: data.vehicle.serviceTitle,
        amount: '2400',
        odometer: '12500',
      });

      await automotivePage.logExpense({
        title: `Fastag Recharge ${data.vehicle.plate}`,
        amount: '500',
        notes: 'Highway toll',
      });

      await automotivePage.editCurrentVehicleOdometer('12650');

      await homePage.goHome();
      await homePage.expectTodayAtAGlance();
      await expect(screen.getByText(/Renew Insurance|Service in \d+ day/i).first()).toBeVisible({
        timeout: 8_000,
      });

      await homePage.openModule('Automotive');
      await automotivePage.expectLoaded();
      await automotivePage.swipeLeftToDeleteVehicle(data.vehicle.name);
      await expect(screen.getByText(data.vehicle.name, { exact: true })).toBeHidden({
        timeout: 8_000,
      });
    });
  }
);
