import { styled } from 'styled-components';

// The card's frame: the pointer cursor over the whole card.
export const Frame = styled.div`
  cursor: pointer;
`;

// The balance label over its Amount.
export const Balance = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.accountCardLabelGap};
`;

export const BalanceLabel = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.color.textMuted};
`;

// The fact rows' block, under its divider.
export const Rows = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.accountCardRowGap};
  font-size: ${({ theme }) => theme.fontSize.sm};
  padding-top: ${({ theme }) => theme.space.space2};
  border-top: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.divider};
`;

export const Row = styled.div`
  display: flex;
  justify-content: space-between;
`;

export const RowLabel = styled.span`
  color: ${({ theme }) => theme.color.textMuted};
`;

// "No import yet": every account here lacks Imported history.
export const NoImport = styled.span`
  color: ${({ theme }) => theme.color.accent[600]};
`;

// Open details at the left, Edit at the right.
export const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

// A real button with no frame, as the prototype's link-like text.
export const OpenDetails = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.accountCardLinkGap};
  padding: 0;
  font-family: ${({ theme }) => theme.font.body};
  font-size: ${({ theme }) => theme.fontSize.sm};
  color: ${({ theme }) => theme.color.accent[600]};
  background: transparent;
  border: 0;
  cursor: pointer;
`;
