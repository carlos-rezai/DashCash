import type { IconName } from '../../primitives/Icon/Icon.tsx';
import { Snackbar } from '../Snackbar/Snackbar.tsx';
import { Host, Item } from './SnackbarHost.styles.ts';

type SnackbarTone = Parameters<typeof Snackbar>[0]['tone'];

export type SnackbarItem = {
  id: string;
  tone: SnackbarTone;
  title: string;
  message?: string;
  icon?: IconName;
  loading?: boolean;
  actionLabel?: string;
  actionIcon?: IconName;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  // The action dismisses the item unless this is false.
  dismissOnAction?: boolean;
};

type SnackbarHostProps = {
  items: SnackbarItem[];
  onDismiss: (id: string) => void;
  // In the flow where it is rendered, instead of fixed at the window's corner.
  inline?: boolean;
};

const SHOWN = 3;

// The stack of the newest three snackbars at the window's bottom right, the
// newest at the bottom.
export function SnackbarHost({
  items,
  onDismiss,
  inline = false,
}: SnackbarHostProps) {
  return (
    <Host role="region" aria-label="Notifications" $inline={inline}>
      {items.slice(-SHOWN).map((item) => (
        <Item key={item.id}>
          <Snackbar
            tone={item.tone}
            title={item.title}
            message={item.message}
            icon={item.icon}
            loading={item.loading}
            actionLabel={item.actionLabel}
            actionIcon={item.actionIcon}
            onAction={() => {
              item.onAction?.();
              if (item.dismissOnAction !== false) {
                onDismiss(item.id);
              }
            }}
            secondaryLabel={item.secondaryLabel}
            onSecondary={() => {
              item.onSecondary?.();
              onDismiss(item.id);
            }}
            onClose={() => {
              onDismiss(item.id);
            }}
          />
        </Item>
      ))}
    </Host>
  );
}
