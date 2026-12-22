import { SnackbarHost } from '../../components/SnackbarHost/SnackbarHost.tsx';
import { useSnackbars } from '../../hooks/useSnackbars/useSnackbars.tsx';

// The app-wide snackbar stack on screen: SnackbarHost with the store's items.
export function AppSnackbars() {
  const { items, dismiss } = useSnackbars();
  return <SnackbarHost items={items} onDismiss={dismiss} />;
}
