import { styled } from 'styled-components';
import { CountCell } from '../../../styles/table/table.ts';

// The line above the table and the New category button, at the two ends.
export const Bar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: ${({ theme }) => theme.space.space3};
`;

export const Line = styled.span`
  font-size: ${({ theme }) => theme.fontSize.sm};
  color: ${({ theme }) => theme.color.textMuted};
`;

// The swatch before the name.
export const Name = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.categoryListSwatchGap};
`;

export const Tags = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space.categoryListTagGap};
`;

export const RuleCountCell = styled(CountCell)`
  color: ${({ theme }) => theme.color.textMuted};
`;
