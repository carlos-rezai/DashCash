import { styled } from 'styled-components';

// ImportWizard.dc.html, the block "CSV file": the drop zone takes the rest of
// the card, its icon, heading and line one below the other in the middle,
// inside a dashed hairline. Under the pointer the border is the accent and the
// muted parts are the ink.
export const Zone = styled.button`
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
