import type { Device, Screen } from 'mobilewright';

/**
 * Resilient cross-API Android OS Picker helper (Android 13–17 Photo Picker,
 * DocumentsUI SAF File Picker, Crop confirmation, and Share Sheet dismissal).
 */
export class AndroidSystemPicker {
  constructor(
    private readonly screen: Screen,
    private readonly device: Device
  ) {}

  async acceptPermissionIfShown(): Promise<void> {
    for (const label of ['Allow all', 'Allow', 'While using the app', 'Allow full access']) {
      const btn = this.screen.getByText(label, { exact: false }).first();
      if (await btn.isVisible({ timeout: 1_200 })) {
        await btn.tap();
        return;
      }
    }
  }

  /**
   * Picks a pushed PNG/JPEG fixture (e.g. `sample-logo.png`) across Android Photo Picker /
   * Gallery and completes the optional 1:1 crop screen.
   */
  async pickImageFromGallery(fileName = 'sample-logo.png'): Promise<void> {
    await this.acceptPermissionIfShown();

    // Case 1: Named file visible directly (DocumentsUI / Files picker)
    const directFile = this.screen.getByText(fileName, { exact: false }).first();
    if (await directFile.isVisible({ timeout: 2_500 })) {
      await directFile.tap();
    } else {
      // Case 2: Modern Android Photo Picker (Photos / Albums grid)
      const albumsTab = this.screen.getByText(/Albums|Collections/i).first();
      if (await albumsTab.isVisible({ timeout: 2_000 })) {
        await albumsTab.tap();
        const folder = this.screen.getByText(/Download|Pictures/i).first();
        if (await folder.isVisible({ timeout: 2_500 })) {
          await folder.tap();
        }
      }

      // Select first photo thumbnail via role/description or grid cell
      const photoItem = this.screen.getByLabel('Photo taken', { exact: false }).first();
      if (await photoItem.isVisible({ timeout: 2_500 })) {
        await photoItem.tap();
      } else {
        const { width, height } = await this.device.screenSize();
        await this.screen.tap(Math.round(width * 0.2), Math.round(height * 0.32));
      }

      // Confirm multi-select / Photo Picker "Add" or "Done" button if shown
      for (const confirm of ['Add', 'Done', 'Select']) {
        const btn = this.screen.getByText(confirm, { exact: true }).first();
        if (await btn.isVisible({ timeout: 1_500 })) {
          await btn.tap();
          break;
        }
      }
    }

    // Complete Expo ImagePicker 1:1 crop screen (uCrop / Android cropper) if shown
    for (const cropConfirm of ['Crop', 'CROP', 'Done', 'Save', 'OK']) {
      const btn = this.screen.getByText(cropConfirm, { exact: true }).first();
      if (await btn.isVisible({ timeout: 2_000 })) {
        await btn.tap();
        break;
      }
    }
  }

  /**
   * Picks a document (PDF or .phub backup) from Android's SAF DocumentsUI picker.
   */
  async pickFileFromSaf(fileNamePattern: string | RegExp): Promise<void> {
    await this.acceptPermissionIfShown();

    const target = this.screen.getByText(fileNamePattern, { exact: false }).first();
    if (!(await target.isVisible({ timeout: 2_500 }))) {
      // Navigate to Downloads via drawer or chip in DocumentsUI
      const downloadsChip = this.screen.getByText('Downloads', { exact: false }).first();
      if (await downloadsChip.isVisible({ timeout: 2_000 })) {
        await downloadsChip.tap();
      } else {
        const showRoots = this.screen.getByLabel('Show roots', { exact: false }).first();
        if (await showRoots.isVisible({ timeout: 2_000 })) {
          await showRoots.tap();
          const dlDrawer = this.screen.getByText('Downloads', { exact: false }).first();
          if (await dlDrawer.isVisible({ timeout: 2_000 })) {
            await dlDrawer.tap();
          }
        }
      }
    }

    const fileRow = this.screen.getByText(fileNamePattern, { exact: false }).first();
    await fileRow.scrollIntoViewIfNeeded({ maxSwipes: 5, direction: 'up' });
    await fileRow.tap();
  }

  /**
   * Dismisses the Android OS Share Sheet cleanly (e.g. after exporting a `.phub` backup).
   */
  async dismissShareSheetIfVisible(): Promise<void> {
    const shareVisible = await this.screen
      .getByText(/Share|Save Encrypted|Nearby|Quick Share|Copy/i)
      .first()
      .isVisible({ timeout: 3_000 });
    if (shareVisible) {
      await this.screen.goBack();
    }
  }
}
