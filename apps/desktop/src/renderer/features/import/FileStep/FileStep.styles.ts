import { styled } from 'styled-components';

// ImportWizard.dc.html, the grid of the first step: the two cards beside each
// other, 5 to 7 parts of the width.
export const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: ${({ theme }) => theme.space.space6};
`;
