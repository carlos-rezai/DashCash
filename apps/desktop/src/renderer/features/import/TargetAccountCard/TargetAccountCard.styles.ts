import { styled } from 'styled-components';

// ImportWizard.dc.html, the block "Target account": the tiles one below the
// other, each as wide as the card.
export const Tiles = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.targetAccountCardGap};
`;

// An account's tile: its mark, name and type on one line, inside a hairline.
export const Tile = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.targetAccountCardPartGap};
  padding: ${({ theme }) => theme.space.targetAccountCardPaddingY}
    ${({ theme }) => theme.space.targetAccountCardPaddingX};
  background: transparent;
  border: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.divider};
  color: ${({ theme }) => theme.color.text};
  font: inherit;
  font-size: ${({ theme }) => theme.fontSize.md};
  text-align: left;
  cursor: pointer;
`;

// The round mark of a tile, the page ground's ring inside its border.
export const Mark = styled.span`
  width: ${({ theme }) => theme.size.targetAccountCardMark};
  height: ${({ theme }) => theme.size.targetAccountCardMark};
  flex: none;
  border: ${({ theme }) => theme.size.targetAccountCardMarkBorder} solid
    ${({ theme }) => theme.color.neutral[400]};
  border-radius: 50%;
  box-shadow: inset 0 0 0 ${({ theme }) => theme.size.targetAccountCardMarkRing}
    ${({ theme }) => theme.color.bg};
`;

// The account's name takes the room the mark and the type leave.
export const Name = styled.span`
  flex: 1;
`;

export const Type = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.color.textFaint};
`;
