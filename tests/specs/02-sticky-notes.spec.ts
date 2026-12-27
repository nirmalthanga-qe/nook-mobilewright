import { NOOK_CONFIG } from '../config/nook.config.js';
import { TestDataFactory } from '../data/factory.js';
import { expect, test } from '../helpers/nook-test.js';

/**
 * Covers Nook v2.2.10 (Notes simplified to Sticky Notes only) & v2.2.13 (expanded color swatches).
 */
test.describe(
  '02 — Sticky Notes (CRUD, Search, Swipe Trash & UNDO)',
  { tag: ['@smoke', '@regression', '@p1'] },
  () => {
    test.describe.configure({ mode: 'serial' });

    const noteData = TestDataFactory.stickyNote();
    const tempSticky = TestDataFactory.stickyNote({ body: 'Temporary swipe reminder' });

    test('opens Sticky Notes board without legacy Regular Notes mode switcher', async ({
      screen,
      lockPage,
      homePage,
      stickyNotesPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Sticky Notes');

      await stickyNotesPage.expectLoaded();
      await expect(screen.getByText('Sticky Notes', { exact: true }).first()).toBeVisible();
      await expect(screen.getByText('New', { exact: true })).toBeHidden();
    });

    test('creates, edits, searches, and persists a Sticky Note', async ({
      screen,
      lockPage,
      homePage,
      stickyNotesPage,
    }) => {
      await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
      await homePage.goHome();
      await homePage.openModule('Sticky Notes');
      await stickyNotesPage.expectLoaded();

      await stickyNotesPage.createStickyNote(noteData.title, noteData.body, {
        pickAlternateColor: true,
      });
      await expect(screen.getByText(noteData.title, { exact: false }).first()).toBeVisible();

      await stickyNotesPage.openStickyNote(noteData.title);
      await stickyNotesPage.expectMakeFullNoteVisibleInOpenedSticky();
      await stickyNotesPage.editOpenedSticky(noteData.title, noteData.updatedBody);
      await expect(screen.getByText('Oats', { exact: false }).first()).toBeVisible();

      await stickyNotesPage.search(noteData.title);
      await expect(screen.getByText(noteData.title, { exact: false }).first()).toBeVisible();
      await stickyNotesPage.clearSearch();
    });

    test(
      'swipes Sticky Note right to Archive, toggles Archive filter, and restores',
      { tag: ['@regression'] },
      async ({ screen, lockPage, homePage, stickyNotesPage }) => {
        await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
        await homePage.goHome();
        await homePage.openModule('Sticky Notes');
        await stickyNotesPage.expectLoaded();

        const archivedSticky = TestDataFactory.stickyNote({ body: 'Archive toggle coverage' });
        await stickyNotesPage.createStickyNote(archivedSticky.title, archivedSticky.body);
        await stickyNotesPage.swipeRightToArchive(archivedSticky.title);

        await stickyNotesPage.toggleArchiveFilter();
        await expect(screen.getByText(archivedSticky.title, { exact: false }).first()).toBeVisible({
          timeout: 8_000,
        });
        await stickyNotesPage.swipeRightToArchive(archivedSticky.title);
        await stickyNotesPage.toggleArchiveFilter();
      }
    );

    test(
      'swipes Sticky Note left to Trash and restores via UNDO snackbar',
      { tag: ['@regression'] },
      async ({ screen, lockPage, homePage, stickyNotesPage }) => {
        await lockPage.ensureUnlocked(NOOK_CONFIG.testPin);
        await homePage.goHome();
        await homePage.openModule('Sticky Notes');
        await stickyNotesPage.expectLoaded();

        await stickyNotesPage.createStickyNote(tempSticky.title, tempSticky.body);
        await stickyNotesPage.swipeLeftToTrash(tempSticky.title);
        await stickyNotesPage.expectUndoSnackbarAndTapUndo();

        await expect(screen.getByText(tempSticky.title, { exact: false }).first()).toBeVisible({
          timeout: 8_000,
        });
      }
    );
  }
);
