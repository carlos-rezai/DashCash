import { styled } from 'styled-components';

// ImportWizard.dc.html, the block "CSV file": the drop zone takes the rest of
// the card, its icon, heading and line one below the other in the middle,
// inside a dashed hairline. Under the pointer the border is the accent and the
// muted parts are the ink; while something is dragged over it the ground is
// accent 100 and the border the accent.
export const Zone = styled.button<{ $dragging: boolean }>`
  flex: 1;
  min-height: ${({ theme }) => theme.size.fileCardZoneMinHeight};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.fileCardGap};
  background: ${({ theme, $dragging }) =>
    $dragging ? theme.color.accent[100] : 'transparent'};
  border: ${({ theme }) => theme.size.hairline} dashed
    ${({ theme, $dragging }) =>
      $dragging ? theme.color.accent[500] : theme.color.neutral[400]};
  color: ${({ theme }) => theme.color.textMuted};
  font: inherit;
  cursor: pointer;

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
