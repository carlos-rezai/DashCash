import { styled } from 'styled-components';
import { Cell } from '../../../styles/table/table.ts';

// ImportWizard.dc.html, the table of the Categories step: the date, muted and
// never wrapped.
export const DateCell = styled(Cell)`
  color: ${({ theme }) => theme.color.textMuted};
  white-space: nowrap;
`;

// The Checkbox "Import anyway" ends the row, as one ends a row of the Recurring
// & transfers step: at the right, on one line.
export const ChoiceCell = styled(Cell).attrs({ $align: 'right' })`
  white-space: nowrap;
`;

// The merchant and below it the purpose.
export const Texts = styled.div`
  display: flex;
  flex-direction: column;
`;

export const Purpose = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.color.textFaint};
`;
