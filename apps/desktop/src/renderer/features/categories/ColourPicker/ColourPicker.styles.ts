import { styled } from 'styled-components';

// CategoryList.dc.html: the Colour picker, ten to a row.
export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(
    10,
    ${({ theme }) => theme.size.colourPickerButton}
  );
  gap: ${({ theme }) => theme.space.colourPickerGap};
`;

// A colour's button: no fill, the value's border in the accent, and accent
// under the pointer unless the button is disabled.
export const Choice = styled.button<{ $selected: boolean }>`
  position: relative;
  display: grid;
  place-items: center;
  height: ${({ theme }) => theme.size.colourPickerButton};
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: ${({ theme }) => theme.size.hairline} solid
    ${({ $selected, theme }) =>
      $selected ? theme.color.accent[600] : theme.color.divider};

  &:hover:enabled {
    border-color: ${({ theme }) => theme.color.accent[400]};
  }
`;

export const Square = styled.span<{ $color: string; $dimmed: boolean }>`
  width: ${({ theme }) => theme.size.colourPickerSquare};
  height: ${({ theme }) => theme.size.colourPickerSquare};
  background: ${({ $color }) => $color};
  opacity: ${({ $dimmed, theme }) =>
    $dimmed ? theme.color.opacity.disabled : 1};
`;

// The thin diagonal over a used colour, top left to bottom right.
export const Cross = styled.span`
  position: absolute;
  inset: 0;
  opacity: ${({ theme }) => theme.color.opacity.colourPickerCross};
  background: linear-gradient(
    to top right,
    transparent
      calc(50% - ${({ theme }) => theme.size.colourPickerCrossHalfLine}),
    ${({ theme }) => theme.color.text}
      calc(50% - ${({ theme }) => theme.size.colourPickerCrossHalfLine}),
    ${({ theme }) => theme.color.text}
      calc(50% + ${({ theme }) => theme.size.colourPickerCrossHalfLine}),
    transparent
      calc(50% + ${({ theme }) => theme.size.colourPickerCrossHalfLine})
  );
`;
