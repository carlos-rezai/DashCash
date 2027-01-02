import { styled } from 'styled-components';

// The row of figures of ImportWizard.dc.html. The prototype names four columns;
// this row takes one for each child, since the Summary step holds three.
export const StatTileRow = styled.div`
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: ${({ theme }) => theme.space.space6};
`;
