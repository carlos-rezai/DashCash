import { styled } from 'styled-components';

// Field and Category, side by side in two equal columns.
export const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.space.space3};
`;
