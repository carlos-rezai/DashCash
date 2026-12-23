import { styled } from 'styled-components';

// The buttons at the right, with no padding above them.
export const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.space2};
`;
