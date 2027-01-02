import { styled } from 'styled-components';

// ImportWizard.dc.html, the column that holds each step: its parts one below
// the other.
export const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.space6};
`;
