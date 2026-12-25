import { styled } from 'styled-components';

// The two lists in columns that share the width and wrap, each as high as its
// own content.
export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(
    auto-fit,
    minmax(${({ theme }) => theme.size.categoriesPageColumnMin}, 1fr)
  );
  gap: ${({ theme }) => theme.space.space6};
  align-items: start;
`;
