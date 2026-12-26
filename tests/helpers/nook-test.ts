import { test as base, expect } from '@mobilewright/test';
import { ArchivePage } from '../pages/ArchivePage.js';
import { AutomotivePage } from '../pages/AutomotivePage.js';
import { CalendarPage } from '../pages/CalendarPage.js';
import { ContactsPage } from '../pages/ContactsPage.js';
import { DocumentsPage } from '../pages/DocumentsPage.js';
import { FavoritesPage } from '../pages/FavoritesPage.js';
import { FitnessPage } from '../pages/FitnessPage.js';
import { HomePage } from '../pages/HomePage.js';
import { JournalPage } from '../pages/JournalPage.js';
import { LockPage } from '../pages/LockPage.js';
import { SettingsPage } from '../pages/SettingsPage.js';
import { StickyNotesPage } from '../pages/StickyNotesPage.js';
import { TasksPage } from '../pages/TasksPage.js';
import { TrashPage } from '../pages/TrashPage.js';
import { TravelPage } from '../pages/TravelPage.js';
import { VaultPage } from '../pages/VaultPage.js';
import { WhoAmIPage } from '../pages/WhoAmIPage.js';
import { captureAdbLogcat, clearAdbLogcat } from './adb.js';
import { AndroidSystemPicker } from './android-os.js';

export type NookFixtures = {
  osPicker: AndroidSystemPicker;
  lockPage: LockPage;
  homePage: HomePage;
  settingsPage: SettingsPage;
  stickyNotesPage: StickyNotesPage;
  journalPage: JournalPage;
  fitnessPage: FitnessPage;
  tasksPage: TasksPage;
  calendarPage: CalendarPage;
  documentsPage: DocumentsPage;
  vaultPage: VaultPage;
  travelPage: TravelPage;
  whoAmIPage: WhoAmIPage;
  favoritesPage: FavoritesPage;
  contactsPage: ContactsPage;
  automotivePage: AutomotivePage;
  archivePage: ArchivePage;
  trashPage: TrashPage;
  /** Automatic observability fixture: clears logcat before each test and attaches crash logs on failure. */
  logcatDiagnostics: void;
};

export const test = base.extend<NookFixtures>({
  screen: async ({ screen }, use) => {
    // Auto-dismiss transient Android emulator "System UI isn't responding" ANR dialogs
    screen.on('dialog', async (dialog) => {
      const msg = `${dialog.title()} ${dialog.message()}`;
      if (/isn't responding/i.test(msg)) {
        try {
          await dialog.tap('Wait');
        } catch {
          await dialog.dismiss();
        }
      }
    });
    await use(screen);
  },

  logcatDiagnostics: [
    async ({ device }, use, testInfo) => {
      clearAdbLogcat(device.id);
      await use();
      if (testInfo.status !== testInfo.expectedStatus) {
        const logs = captureAdbLogcat(device.id, 300);
        if (logs && logs.trim().length > 0) {
          await testInfo.attach('android-logcat.txt', {
            body: Buffer.from(logs, 'utf-8'),
            contentType: 'text/plain',
          });
        }
      }
    },
    { auto: true },
  ],

  osPicker: async ({ screen, device }, use) => use(new AndroidSystemPicker(screen, device)),
  lockPage: async ({ screen, device }, use) => use(new LockPage(screen, device)),
  homePage: async ({ screen, device }, use) => use(new HomePage(screen, device)),
  settingsPage: async ({ screen, device }, use) => use(new SettingsPage(screen, device)),
  stickyNotesPage: async ({ screen, device }, use) => use(new StickyNotesPage(screen, device)),
  journalPage: async ({ screen, device }, use) => use(new JournalPage(screen, device)),
  fitnessPage: async ({ screen, device }, use) => use(new FitnessPage(screen, device)),
  tasksPage: async ({ screen, device }, use) => use(new TasksPage(screen, device)),
  calendarPage: async ({ screen, device }, use) => use(new CalendarPage(screen, device)),
  documentsPage: async ({ screen, device }, use) => use(new DocumentsPage(screen, device)),
  vaultPage: async ({ screen, device }, use) => use(new VaultPage(screen, device)),
  travelPage: async ({ screen, device }, use) => use(new TravelPage(screen, device)),
  whoAmIPage: async ({ screen, device }, use) => use(new WhoAmIPage(screen, device)),
  favoritesPage: async ({ screen, device }, use) => use(new FavoritesPage(screen, device)),
  contactsPage: async ({ screen, device }, use) => use(new ContactsPage(screen, device)),
  automotivePage: async ({ screen, device }, use) => use(new AutomotivePage(screen, device)),
  archivePage: async ({ screen, device }, use) => use(new ArchivePage(screen, device)),
  trashPage: async ({ screen, device }, use) => use(new TrashPage(screen, device)),
});

export { expect };
