import { styled } from 'styled-components';

// The cards and the New account tile: columns of at least the column minimum
// that share the width alike.
export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(
    auto-fill,
    minmax(${({ theme }) => theme.size.accountListColumnMin}, 1fr)
  );
  gap: ${({ theme }) => theme.space.space6};
`;

// The dashed tile that will create an account: its content centred, in the
// muted text colour until the pointer or the ink takes it.
export const NewTile = styled.button`
  min-height: ${({ theme }) => theme.size.accountListTileMinHeight};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.accountListTileGap};
  background: transparent;
  border: ${({ theme }) => theme.size.hairline} dashed
    ${({ theme }) => theme.color.neutral[400]};
  color: ${({ theme }) => theme.color.textMuted};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSize.md};
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.color.accent[500]};
    color: ${({ theme }) => theme.color.text};
    background: ${({ theme }) => theme.color.hover};
  }
`;

export const TileHeading = styled.span`
  font-family: ${({ theme }) => theme.font.heading};
  font-weight: ${({ theme }) => theme.font.headingWeight};
  font-size: ${({ theme }) => theme.fontSize.accountListTileHeading};
`;

export const TileLine = styled.span`
  font-size: ${({ theme }) => theme.fontSize.caption};
  color: ${({ theme }) => theme.color.textFaint};
`;
