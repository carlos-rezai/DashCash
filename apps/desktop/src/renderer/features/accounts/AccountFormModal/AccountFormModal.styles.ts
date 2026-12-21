import { styled } from 'styled-components';

// The two equal columns of the form, a space apart.
export const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.space.space4};
`;

// A field across both columns.
export const FullRow = styled.div`
  grid-column: 1 / -1;
`;

// The buttons at the right, a little below the grid.
export const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.space2};
  padding-top: ${({ theme }) => theme.space.space2};
`;
