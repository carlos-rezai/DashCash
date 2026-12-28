import { css, styled } from 'styled-components';

// While something is dragged over the zone or the slot, its ground is accent 100
// and its border the accent. It goes after the resting ground and border.
const dragTint = css<{ $dragging: boolean }>`
  ${({ theme, $dragging }) =>
    $dragging &&
    css`
      background: ${theme.color.accent[100]};
      border-color: ${theme.color.accent[500]};
    `}
`;

// ImportWizard.dc.html, the block "CSV file": the drop zone takes the rest of
// the card, its icon, heading and line one below the other in the middle,
// inside a dashed hairline. Under the pointer the border is the accent and the
// muted parts are the ink.
export const Zone = styled.button<{ $dragging: boolean }>`
  flex: 1;
  min-height: ${({ theme }) => theme.size.fileCardZoneMinHeight};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.fileCardGap};
  background: transparent;
  border: ${({ theme }) => theme.size.hairline} dashed
    ${({ theme }) => theme.color.neutral[400]};
  color: ${({ theme }) => theme.color.textMuted};
  font: inherit;
  cursor: pointer;
  ${dragTint}

  &:hover {
    border-color: ${({ theme }) => theme.color.accent[500]};
    color: ${({ theme }) => theme.color.text};
  }
`;

export const Heading = styled.span`
  font-family: ${({ theme }) => theme.font.heading};
  font-weight: ${({ theme }) => theme.font.headingWeight};
  font-size: ${({ theme }) => theme.fontSize.fileCardHeading};
  color: ${({ theme }) => theme.color.text};
`;

export const Line = styled.span`
  font-size: ${({ theme }) => theme.fontSize.sm};
`;

// ImportWizard.dc.html, the block after {{ file }}: a chosen file takes the
// zone's place and size, inside a solid hairline, its parts one below the
// other in the middle.
export const Slot = styled.div<{ $dragging: boolean }>`
  flex: 1;
  min-height: ${({ theme }) => theme.size.fileCardZoneMinHeight};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.fileCardGap};
  padding: 0 ${({ theme }) => theme.space.space4};
  border: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.divider};
  text-align: center;
  ${dragTint}
`;

export const FileMark = styled.span`
  color: ${({ theme }) => theme.color.accent[600]};
`;

export const Names = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.fileCardNameGap};
`;

export const FileName = styled.span`
  font-size: ${({ theme }) => theme.fontSize.md};
  overflow-wrap: anywhere;
`;

export const FileDetails = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.color.textFaint};
`;

export const Actions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space.space2};
`;
