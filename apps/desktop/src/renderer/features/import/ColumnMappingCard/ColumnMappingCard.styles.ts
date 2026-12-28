import { styled } from 'styled-components';
import { Cell } from '../../../styles/table/table.ts';

// ImportWizard.dc.html, the table of the mapping: the column of the CSV's
// columns has its own width.
export const ColumnCell = styled(Cell)`
  width: ${({ theme }) => theme.size.columnMappingCardColumnWidth};
`;

// The block of mappingHidden: in the table's place, a line at the left and the
// button that shows the mapping at the right.
export const FoldedRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space.space3};
  font-size: ${({ theme }) => theme.fontSize.md};
  color: ${({ theme }) => theme.color.textMuted};
`;

// The first row's values: muted, in figures of one width, at the left like
// every cell of this table.
export const FirstValueCell = styled(Cell)`
  color: ${({ theme }) => theme.color.textMuted};
  font-variant-numeric: tabular-nums;
`;
