import { styled } from 'styled-components';
import { Cell, CountCell, HeadCell } from '../../../styles/table/table.ts';

// The search and the filter, which wraps below when both do not fit.
export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.space3};
  flex-wrap: wrap;
`;

// The search takes what the filter leaves of the row.
export const Search = styled.div`
  flex: 1;
  min-width: ${({ theme }) => theme.size.ruleListSearchMinWidth};
`;

// The line above the table.
export const Line = styled.span`
  font-size: ${({ theme }) => theme.fontSize.sm};
  color: ${({ theme }) => theme.color.textMuted};
`;

export const MatchHeadCell = styled(HeadCell)`
  width: ${({ theme }) => theme.size.ruleListMatchWidth};
`;

export const PatternCell = styled(Cell)`
  font-variant-numeric: tabular-nums;
`;

// The Built-in rule's pattern and its tag, which wraps below when both do not
// fit.
export const PatternLine = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.ruleListTagGap};
  flex-wrap: wrap;
`;

export const FieldCell = styled(Cell)`
  color: ${({ theme }) => theme.color.textMuted};
`;

// The swatch before the name.
export const CategoryName = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.ruleListSwatchGap};
`;

export const HitsCell = styled(CountCell)`
  color: ${({ theme }) => theme.color.textMuted};
`;

// The line of a search that finds nothing, below the table.
export const NoMatch = styled.span`
  font-size: ${({ theme }) => theme.fontSize.md};
  color: ${({ theme }) => theme.color.textMuted};
`;
