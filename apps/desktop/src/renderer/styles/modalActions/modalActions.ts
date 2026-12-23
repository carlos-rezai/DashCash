import { styled } from 'styled-components';

// A modal's row of actions: the buttons at the right, with no padding above
// them.
export const ModalActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.space2};
`;
