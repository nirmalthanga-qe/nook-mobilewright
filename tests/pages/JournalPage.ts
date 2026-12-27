import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage.js';

export class JournalPage extends BasePage {
  get heading() {
    return this.screen.getByText('Journal', { exact: true }).first();
  }

  get writeButton() {
    return this.screen.getByText('Write', { exact: true });
  }

  get searchInput() {
    return this.screen.getByPlaceholder('Search journal entries, tags, links...');
  }

  get titleInput() {
    return this.screen.getByPlaceholder('Headline for today...');
  }

  get bodyInput() {
    return this.screen.getByPlaceholder(
      'Write freely — use the toolbar above for headings, checklists, bullets, quotes...'
    );
  }

  get saveButton() {
    return this.screen.getByText('Save', { exact: true });
  }

  get editToggleButton() {
    return this.screen.getByText('Edit', { exact: true });
  }

  get previewToggleButton() {
    return this.screen.getByText('Preview', { exact: true });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
    await expect(this.writeButton).toBeVisible({ timeout: 10_000 });
  }

  async openNewEntry(): Promise<void> {
    await this.writeButton.tap();
    await expect(this.screen.getByText('New Journal Entry', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
  }

  async createFormattedEntry(opts: {
    title: string;
    body: string;
    moodLabel?: string;
    link?: { title: string; url: string };
  }): Promise<void> {
    await this.openNewEntry();

    if (opts.moodLabel) {
      const moodChip = this.screen.getByText(opts.moodLabel, { exact: false }).first();
      if (await moodChip.isVisible({ timeout: 2_000 })) {
        await moodChip.tap();
      }
    }

    await this.titleInput.fill(opts.title);
    await this.bodyInput.fill(opts.body);
    await this.hideKeyboardIfVisible();

    if (opts.link) {
      await this.scrollToText('Link', { maxSwipes: 4 });
      await this.screen.getByText('Link', { exact: true }).tap();
      await this.screen.swipe('up');

      // Fill URL box ONCE while Gboard is closed (URL box sits behind Gboard toolbar once open)
      const linkUrlInput = this.screen.getByPlaceholder('https://example.com');
      await linkUrlInput.fill(opts.link.url);
      await this.hideKeyboardIfVisible();

      // Title box sits above Gboard toolbar, so tap -> settle -> fill cleanly shifts focus
      const linkTitleInput = this.screen.getByPlaceholder('Link title (e.g. Inspiration Article)');
      await linkTitleInput.tap();
      await new Promise((resolve) => setTimeout(resolve, 400));
      await linkTitleInput.fill(opts.link.title);
      await this.hideKeyboardIfVisible();

      const attachBtn = this.screen.getByText('Attach Hyperlink', { exact: true });
      await attachBtn.scrollIntoViewIfNeeded({ maxSwipes: 3, direction: 'up' });
      await attachBtn.tap();
      if (await attachBtn.isVisible({ timeout: 1_000 })) {
        await attachBtn.tap();
      }
      const attachedLink = await this.scrollToText(opts.link.title, {
        exact: false,
        maxSwipes: 3,
        direction: 'up',
      });
      await expect(attachedLink).toBeVisible({ timeout: 5_000 });
    }

    await this.saveButton.tap();
    await expect(this.screen.getByText(opts.title, { exact: false }).first()).toBeVisible({
      timeout: 10_000,
    });
  }

  async openEntry(title: string): Promise<void> {
    const card = await this.scrollToText(title, { exact: false, maxSwipes: 6 });
    await card.tap();
  }

  /**
   * Verifies REG-06: Re-opening a saved Journal entry opens in Option 3 Styled Reader View
   * (Edit button visible, formatting toolbar hidden until Edit is tapped).
   */
  async expectStyledReaderView(): Promise<void> {
    await expect(this.screen.getByText('Journal Entry', { exact: true })).toBeVisible({
      timeout: 8_000,
    });
    await expect(this.editToggleButton).toBeVisible();
    await expect(this.screen.getByText('H2 Heading', { exact: true })).toBeHidden();
  }

  async switchToEditMode(): Promise<void> {
    await this.editToggleButton.tap();
    await expect(this.previewToggleButton).toBeVisible({ timeout: 5_000 });
    await expect(this.screen.getByText('H2 Heading', { exact: true })).toBeVisible();
  }

  async switchToPreviewMode(): Promise<void> {
    await this.previewToggleButton.tap();
    await expect(this.editToggleButton).toBeVisible({ timeout: 5_000 });
  }

  async createCustomMood(name: string): Promise<void> {
    const addMoodBtn = this.screen.getByText('Mood', { exact: true }).first();
    const allMoodsChip = this.screen.getByText('All Moods', { exact: true }).first();
    await this.scrollChipStripTo(allMoodsChip, addMoodBtn, 6);
    await addMoodBtn.tap();
    await this.screen.getByPlaceholder('Mood name (e.g. Happy, Peaceful, Devotional)').fill(name);
    await this.hideKeyboardIfVisible();
    const saveMoodBtn = this.screen.getByText('Save Mood', { exact: true });
    await saveMoodBtn.scrollIntoViewIfNeeded({ maxSwipes: 4, direction: 'up' });
    await saveMoodBtn.tap();
    await expect(this.screen.getByText(name, { exact: false }).first()).toBeVisible({
      timeout: 8_000,
    });
  }

  async closeEditorBySaving(): Promise<void> {
    await this.saveButton.tap();
  }

  async insertAnchorLink(label: string, url: string): Promise<void> {
    await this.hideKeyboardIfVisible();
    const anchorBtn = this.screen.getByText(/Anchor/i).first();
    const toolbarAnchor = this.screen.getByText(/H2 Heading|Checkbox|Quote|Anchor|Time/).first();
    await this.scrollChipStripTo(toolbarAnchor, anchorBtn, 6);
    await anchorBtn.tap();
    await expect(this.screen.getByText('Insert Anchor Link', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen.getByPlaceholder('Anchor display text (e.g. Morning Routine)').fill(label);
    await this.hideKeyboardIfVisible();
    await this.screen.getByPlaceholder('https://example.com').fill(url);
    await this.hideKeyboardIfVisible();
    await this.screen.getByText('Insert Anchor', { exact: true }).tap();
  }

  async insertTimestamp(): Promise<void> {
    const timeBtn = this.screen.getByText(/Time/i).first();
    const toolbarAnchor = this.screen.getByText(/H2 Heading|Checkbox|Quote|Anchor|Time/).first();
    await this.scrollChipStripTo(toolbarAnchor, timeBtn, 6);
    if (await timeBtn.isVisible({ timeout: 2_000 })) {
      await timeBtn.tap();
    }
  }

  async linkJournalPage(targetTitle: string): Promise<void> {
    const linkBtn = this.screen.getByText(/Link Journal/i).first();
    const toolbarAnchor = this.screen.getByText(/H2 Heading|Checkbox|Quote|Anchor|Time/).first();
    await this.scrollChipStripTo(toolbarAnchor, linkBtn, 6);
    await linkBtn.tap();
    await expect(this.screen.getByText('Link a Journal Page', { exact: true })).toBeVisible({
      timeout: 5_000,
    });
    await this.screen
      .getByPlaceholder('Search journal pages by title or date...')
      .fill(targetTitle);
    await this.hideKeyboardIfVisible();
    // .last() targets the matching journal result row below the search input (which holds the same text)
    await this.screen.getByText(targetTitle, { exact: false }).last().tap();
  }

  async filterByMood(moodLabel: string): Promise<void> {
    await this.screen.getByText(moodLabel, { exact: false }).first().tap();
  }

  async searchEntries(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.hideKeyboardIfVisible();
  }

  async clearSearch(): Promise<void> {
    await this.searchInput.clear();
    await this.hideKeyboardIfVisible();
  }

  async tapAttachPdf(): Promise<void> {
    await this.scrollToText('PDF', { maxSwipes: 5 });
    await this.screen.getByText('PDF', { exact: true }).tap();
  }
}
