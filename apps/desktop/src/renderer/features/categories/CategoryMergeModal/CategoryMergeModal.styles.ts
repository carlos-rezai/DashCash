import { styled } from 'styled-components';

// What happens to the deleted category's transactions and rules.
export const Text = styled.span`
  font-size: ${({ theme }) => theme.fontSize.md};
  color: ${({ theme }) => theme.color.textMuted};
  text-wrap: pretty;
`;

// The buttons at the right.
export const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.space2};
`;
