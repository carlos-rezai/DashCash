import { styled } from 'styled-components';

// A page: the header and then each block of content, one below the other.
export const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.space6};
`;
