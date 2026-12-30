import { styled } from 'styled-components';

// ImportWizard.dc.html, the card of the finished import: the check beside the
// sentence.
export const Row = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.space3};
  font-size: ${({ theme }) => theme.fontSize.md};
  color: ${({ theme }) => theme.color.textMuted};
`;

// What the user does next, below the sentence.
export const Actions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space.space2};
  flex-wrap: wrap;
`;

// The square of the accent that holds the check.
export const Mark = styled.span`
  width: ${({ theme }) => theme.size.importDoneCardMark};
  height: ${({ theme }) => theme.size.importDoneCardMark};
  display: grid;
  place-items: center;
  background: ${({ theme }) => theme.color.accent[500]};
  color: ${({ theme }) => theme.color.bg};
`;
