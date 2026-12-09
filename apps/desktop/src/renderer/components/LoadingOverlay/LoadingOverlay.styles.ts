import { css, styled } from 'styled-components';

// A ground over the whole window: the splash's, and the overlay's backdrop.
const cover = css`
  position: fixed;
  inset: 0;
`;

// The splash: the Loader, the wordmark and the title one above the other in
// the middle of the page ground.
export const Splash = styled.div`
  ${cover}
  z-index: ${({ theme }) => theme.zIndex.splash};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.splashGap};
  background: ${({ theme }) => theme.color.bg};
`;

export const Wordmark = styled.span`
  font-family: ${({ theme }) => theme.font.heading};
  font-size: ${({ theme }) => theme.fontSize.splashWordmark};
  font-weight: ${({ theme }) => theme.font.headingWeight};
  letter-spacing: ${({ theme }) => theme.font.logoLetterSpacing};
`;

export const SplashTitle = styled.span`
  font-size: ${({ theme }) => theme.fontSize.sm};
  color: ${({ theme }) => theme.color.textMuted};
`;

// The overlay: the dark backdrop, the panel in the middle of it.
export const Backdrop = styled.div`
  ${cover}
  z-index: ${({ theme }) => theme.zIndex.loadingOverlay};
  display: grid;
  place-items: center;
  background: ${({ theme }) => theme.color.backdrop};
`;

// The panel: the raised fill inside the soft card border, square, with the
// large shadow; the Loader, the title and the message one above the other.
export const Panel = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.space.loadingOverlayGap};
  padding: ${({ theme }) => theme.space.loadingOverlayPaddingY}
    ${({ theme }) => theme.space.loadingOverlayPaddingX};
  min-width: ${({ theme }) => theme.size.loadingOverlayMinWidth};
  background: ${({ theme }) => theme.color.raisedBg};
  border: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.cardBorder};
  box-shadow: ${({ theme }) => theme.shadow.lg};
  text-align: center;
`;

export const Title = styled.span`
  font-size: ${({ theme }) => theme.fontSize.md};
`;

export const Message = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.color.textFaint};
`;
