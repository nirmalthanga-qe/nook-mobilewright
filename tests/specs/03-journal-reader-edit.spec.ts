import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Covers Journal Option 3 Styled Reader View vs Edit Mode (REG-06),
 * formatting blocks (H2, Checkbox, Bullet, Quote, Divider), Custom Moods (expanded colors v2.2.13),
 * and Hyperlink attachments.
 */
test.describe(
  '03 — Journal (Styled Reader vs Edit Mode, Formatting, Custom Moods)',
  { tag: ['@regression', '@p1'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    const data = TestDataFactory.journalEntry();

    test(
      'creates a formatted Journal entry with hyperlink and opens in Styled Reader View (REG-06)',
      { tag: ['@smoke'] },
      async ({ screen, lockPage, homePage, journalPage }) => {
        test.setTimeout(180_000);
        await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
        await homePage.goHome();
        await homePage.openModule('Journal');
        await journalPage.expectLoaded();

        await journalPage.createFormattedEntry({
          title: data.title,
          body: data.body,
          moodLabel: 'Grateful',
          link: data.link,
        });

        await journalPage.openEntry(data.title);
        await journalPage.expectStyledReaderView();

        await expect(screen.getByText('Morning Wins', { exact: true })).toBeVisible();
        await expect(screen.getByText(data.checkItemText, { exact: true })).toBeVisible();
        await expect(
          screen.getByText('Consistency beats intensity.', { exact: true })
        ).toBeVisible();

        await screen.getByText(data.checkItemText, { exact: true }).tap();

        await journalPage.switchToEditMode();
        await journalPage.switchToPreviewMode();
        await journalPage.closeEditorBySaving();

        await expect(screen.getByText('1/1 checked', { exact: false }).first()).toBeVisible({
          timeout: 8_000,
        });
        await expect(screen.getByText(data.link.title, { exact: false }).first()).toBeVisible();
      }
    );

    test('creates a Custom Mood and displays it in the mood filter strip', async ({
      screen,
      lockPage,
      homePage,
      journalPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Journal');
      await journalPage.expectLoaded();

      await journalPage.createCustomMood(data.moodName);
      await expect(screen.getByText(data.moodName, { exact: false }).first()).toBeVisible();
    });

    test('supports inline Anchor link, Timestamp, Journal-to-Journal page linking, Mood filter, and Search', async ({
      screen,
      lockPage,
      homePage,
      journalPage,
    }) => {
      test.setTimeout(240_000);
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Journal');
      await journalPage.expectLoaded();

      const linkedEntry = TestDataFactory.journalEntry();
      await journalPage.openNewEntry();
      await journalPage.titleInput.fill(linkedEntry.title);
      await journalPage.bodyInput.fill('Linking back to earlier reflection.');
      await journalPage.insertAnchorLink('Morning Routine', 'example.com/routine');
      await journalPage.insertTimestamp();
      await journalPage.linkJournalPage(data.title);
      await journalPage.closeEditorBySaving();

      await expect(screen.getByText(linkedEntry.title, { exact: false }).first()).toBeVisible({
        timeout: 8_000,
      });
      await expect(screen.getByText('Morning Routine', { exact: false }).first()).toBeVisible();

      // Mood filter & Search coverage
      await journalPage.filterByMood('All Moods');
      await journalPage.searchEntries(linkedEntry.title);
      await expect(screen.getByText(linkedEntry.title, { exact: false }).first()).toBeVisible();
      await journalPage.clearSearch();
    });
  }
);
