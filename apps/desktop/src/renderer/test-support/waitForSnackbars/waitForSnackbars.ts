import { expect, waitFor } from 'storybook/test';
import { findNotifications } from '../findNotifications/findNotifications.ts';
import { readTexts } from '../readTexts/readTexts.ts';

// Waits until the Notifications region shows these texts, from the top.
export async function waitForSnackbars(
  canvasElement: HTMLElement,
  texts: string[],
): Promise<void> {
  await waitFor(async () => {
    await expect(
      readTexts(findNotifications(canvasElement)),
      'the snackbars',
    ).toEqual(texts);
  });
}
