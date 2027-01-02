import { styled } from 'styled-components';

// ImportWizard.dc.html, the block "Target account": the tiles one below the
// other, each as wide as the card.
export const Tiles = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.targetAccountCardGap};
`;

type ChosenProps = { $chosen: boolean };

// An account's tile: its mark, name and type on one line, inside a hairline.
// The chosen one has the accent's ground and border; under the pointer every
// tile's ground is the hover fill.
export const Tile = styled.button<ChosenProps>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.targetAccountCardPartGap};
  padding: ${({ theme }) => theme.space.targetAccountCardPaddingY}
    ${({ theme }) => theme.space.targetAccountCardPaddingX};
  background: ${({ $chosen, theme }) =>
    $chosen ? theme.color.accent[100] : 'transparent'};
  border: ${({ theme }) => theme.size.hairline} solid
    ${({ $chosen, theme }) =>
      $chosen ? theme.color.accent[400] : theme.color.divider};
  color: ${({ theme }) => theme.color.text};
  font: inherit;
  font-size: ${({ theme }) => theme.fontSize.md};
  text-align: left;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.color.hover};
  }
`;

// The round mark of a tile, the page ground's ring inside its border; the
// chosen tile's is filled with the accent.
export const Mark = styled.span<ChosenProps>`
  width: ${({ theme }) => theme.size.targetAccountCardMark};
  height: ${({ theme }) => theme.size.targetAccountCardMark};
  flex: none;
  border: ${({ theme }) => theme.size.targetAccountCardMarkBorder} solid
    ${({ $chosen, theme }) =>
      $chosen ? theme.color.accent[500] : theme.color.neutral[400]};
  background: ${({ $chosen, theme }) =>
    $chosen ? theme.color.accent[500] : 'transparent'};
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
