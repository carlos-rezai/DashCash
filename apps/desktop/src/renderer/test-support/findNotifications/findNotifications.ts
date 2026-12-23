import { within } from 'storybook/test';

// The Notifications region SnackbarHost renders, and only one.
export function findNotifications(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByRole('region', { name: 'Notifications' });
}
