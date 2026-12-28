import { styled } from 'styled-components';
import { Cell } from '../../../styles/table/table.ts';

// ImportWizard.dc.html, the table of the mapping: the column of the CSV's
// columns has its own width.
export const ColumnCell = styled(Cell)`
  width: ${({ theme }) => theme.size.columnMappingCardColumnWidth};
`;

// The first row's values: muted, in figures of one width, at the left like
// every cell of this table.
export const FirstValueCell = styled(Cell)`
  color: ${({ theme }) => theme.color.textMuted};
  font-variant-numeric: tabular-nums;
`;
