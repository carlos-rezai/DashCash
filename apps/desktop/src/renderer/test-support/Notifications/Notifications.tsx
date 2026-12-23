import { SnackbarHost } from '../../components/SnackbarHost/SnackbarHost.tsx';
import { useSnackbars } from '../../hooks/useSnackbars/useSnackbars.tsx';

// The app's snackbar stack as AppSnackbars renders it: SnackbarHost with the
// store's items, its close buttons dismissing from the store. A feature's
// stories may not import AppSnackbars, which sits in the App Layer above
// them, so they render this copy.
export function Notifications() {
  const { items, dismiss } = useSnackbars();
  return <SnackbarHost items={items} onDismiss={dismiss} />;
}
