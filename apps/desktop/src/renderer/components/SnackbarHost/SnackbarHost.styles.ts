import { styled } from 'styled-components';

// The host: a column of snackbars, fixed at the window's bottom right (or in
// the flow when inline), letting the pointer through where no snackbar is.
export const Host = styled.div<{ $inline: boolean }>`
  position: ${({ $inline }) => ($inline ? 'static' : 'fixed')};
  right: ${({ theme }) => theme.space.snackbarHostEdge};
  bottom: ${({ theme }) => theme.space.snackbarHostEdge};
  z-index: ${({ theme }) => theme.zIndex.snackbar};
  width: ${({ theme }) => theme.size.snackbarHostWidth};
  max-width: calc(100vw - 2 * ${({ theme }) => theme.space.snackbarHostEdge});
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.snackbarHostGap};
  pointer-events: none;
`;

// Each snackbar takes the pointer the host does not.
export const Item = styled.div`
  pointer-events: auto;
`;
