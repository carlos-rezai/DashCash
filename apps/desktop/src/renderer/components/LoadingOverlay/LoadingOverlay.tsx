import { Loader } from '../../primitives/Loader/Loader.tsx';
import { hasText } from '../../utils/hasText/hasText.ts';
import {
  Backdrop,
  Message,
  Panel,
  Splash,
  SplashTitle,
  Title,
  Wordmark,
} from './LoadingOverlay.styles.ts';

type LoadingOverlayProps = {
  open: boolean;
  variant?: 'overlay' | 'splash';
  title?: string;
  message?: string;
};

const OVERLAY_LOADER_SIZE = 48;
const SPLASH_LOADER_SIZE = 72;
const OVERLAY_FALLBACK_TITLE = 'Working…';
const SPLASH_FALLBACK_TITLE = 'Opening your accounts…';

// A status over the whole window while something runs: the overlay's panel
// with a title and an optional message, or the splash, the full-screen ground
// with the wordmark that shows while the app opens.
export function LoadingOverlay({
  open,
  variant = 'overlay',
  title,
  message,
}: LoadingOverlayProps) {
  if (!open) {
    return null;
  }

  if (variant === 'splash') {
    const splashTitle = hasText(title) ? title : SPLASH_FALLBACK_TITLE;
    return (
      <Splash role="status" aria-label={splashTitle}>
        <Loader variant="draw" size={SPLASH_LOADER_SIZE} delay={0} />
        <Wordmark>DashCash</Wordmark>
        <SplashTitle>{splashTitle}</SplashTitle>
      </Splash>
    );
  }

  const overlayTitle = hasText(title) ? title : OVERLAY_FALLBACK_TITLE;
  return (
    <Backdrop role="status" aria-label={overlayTitle}>
      <Panel>
        <Loader variant="draw" size={OVERLAY_LOADER_SIZE} delay={0} />
        <Title>{overlayTitle}</Title>
        {hasText(message) ? <Message>{message}</Message> : null}
      </Panel>
    </Backdrop>
  );
}
