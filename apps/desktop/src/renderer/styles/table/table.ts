import { styled } from 'styled-components';

// The base styles of Industry's .table: styles.css with dashcash-dark.css
// (.table th) over it.

type Align = 'left' | 'right';

export const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: ${({ theme }) => theme.fontSize.md};
`;

export const HeadCell = styled.th<{ $align?: Align }>`
  text-align: ${({ $align = 'left' }) => $align};
  font-size: ${({ theme }) => theme.fontSize.tableHead};
  letter-spacing: ${({ theme }) => theme.font.tableHeadLetterSpacing};
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.textFaint};
  padding: ${({ theme }) => theme.space.space2};
  border-bottom: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.divider};
  white-space: nowrap;
`;

// A row of the table's body; the header row is a plain tr and takes no tint.
export const BodyRow = styled.tr`
  &:hover {
    background: ${({ theme }) => theme.color.tableRowHover};
  }
`;

export const Cell = styled.td<{ $align?: Align }>`
  text-align: ${({ $align = 'left' }) => $align};
  padding: ${({ theme }) => theme.space.space2};
  border-bottom: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.cardBorder};
`;

export const CountCell = styled(Cell).attrs({ $align: 'right' })`
  font-variant-numeric: tabular-nums;
`;

export const MutedCountCell = styled(CountCell)`
  color: ${({ theme }) => theme.color.textMuted};
`;

// The column of a row's icon buttons: its head cell, and the row of buttons at
// the right of a cell.
export const ActionsHeadCell = styled(HeadCell)`
  width: ${({ theme }) => theme.size.tableActionsWidth};
`;

export const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.tableActionsGap};
`;
