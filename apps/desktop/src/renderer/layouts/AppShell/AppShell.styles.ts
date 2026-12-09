import { styled } from 'styled-components';

// AppShell.dc.html: the grid reserves only the Rail's width, on the page
// ground in the body font; the Sidebar lies on top of it.
export const Shell = styled.div<{ $height: string }>`
  position: relative;
  display: grid;
  grid-template-columns: ${({ theme }) => theme.size.sidebarWidthCompact} minmax(
      0,
      1fr
    );
  height: ${({ $height }) => $height};
  min-height: ${({ theme }) => theme.size.shellMinHeight};
  background: ${({ theme }) => theme.color.bg};
  color: ${({ theme }) => theme.color.text};
  font-family: ${({ theme }) => theme.font.body};
`;

// The layer the Sidebar lies in, over the content and out of the grid: its
// width and shadow move when the form changes.
export const Overlay = styled.div<{ $compact: boolean }>`
  position: absolute;
  z-index: ${({ theme }) => theme.zIndex.sidebar};
  top: 0;
  bottom: 0;
  left: 0;
  width: ${({ $compact, theme }) =>
    $compact ? theme.size.sidebarWidthCompact : theme.size.sidebarWidth};
  box-shadow: ${({ $compact, theme }) => ($compact ? 'none' : theme.shadow.lg)};
  transition:
    width ${({ theme }) => theme.motion.sidebarWidth} ease,
    box-shadow ${({ theme }) => theme.motion.sidebarWidth} ease;
`;

// The main column scrolls on its own and does not anchor its scroll.
export const Main = styled.main`
  overflow: auto;
  overflow-anchor: none;
`;

// The content column: centred, capped, padded.
export const Content = styled.div`
  box-sizing: border-box;
  max-width: ${({ theme }) => theme.size.contentMaxWidth};
  margin: 0 auto;
  padding: ${({ theme }) => theme.space.pagePad}
    ${({ theme }) => theme.space.pagePad}
    ${({ theme }) => theme.space.contentPaddingBottom};
`;
