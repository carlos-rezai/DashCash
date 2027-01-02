import { styled } from 'styled-components';

// ImportWizard.dc.html, the column that holds each step: its parts one below
// the other.
export const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.space6};
`;

// The target account's line, from the prototype's card "Recurring and
// transfers". It stands alone, without the card. The Duplicates' line above it
// looks the same.
export const TargetLine = styled.span`
  font-size: ${({ theme }) => theme.fontSize.md};
  color: ${({ theme }) => theme.color.textMuted};
`;
