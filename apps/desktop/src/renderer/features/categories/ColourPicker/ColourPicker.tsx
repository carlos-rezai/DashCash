import type { Category } from '@dashcash/contract';
import {
  COLOURS_BY_HUE,
  type CategoryColour,
} from '@dashcash/domain/categories/categoryColours/categoryColours';
import {
  areAllColoursTaken,
  findColourOwner,
} from '@dashcash/domain/categories/chooseColour/chooseColour';
import { useTheme } from 'styled-components';
import { Choice, Cross, Grid, Square } from './ColourPicker.styles.ts';

type ColourPickerProps = {
  value: CategoryColour;
  categories: Category[];
  // The category being edited, whose own colour stays free.
  exceptId?: string;
  onChange: (colour: CategoryColour) => void;
};

// The 40 Category colours by hue. A colour another category has is crossed out,
// and cannot be picked while a free one is left.
export function ColourPicker({
  value,
  categories,
  exceptId,
  onChange,
}: ColourPickerProps) {
  const { color } = useTheme();
  const allTaken = areAllColoursTaken(categories, exceptId);

  return (
    <Grid>
      {COLOURS_BY_HUE.map((colour) => {
        const owner = findColourOwner(categories, colour, exceptId);
        const selected = colour === value;
        const used = owner !== undefined && !selected;
        const freeName = selected
          ? `Colour ${String(colour)} (selected)`
          : `Colour ${String(colour)}`;
        const name = owner ? `Used by ${owner.name}` : freeName;

        return (
          <Choice
            key={colour}
            type="button"
            $selected={selected}
            aria-pressed={selected}
            aria-label={name}
            title={name}
            disabled={used && !allTaken}
            onClick={() => {
              onChange(colour);
            }}
          >
            <Square $color={color.category[colour]} $dimmed={used} />
            {used ? <Cross /> : null}
          </Choice>
        );
      })}
    </Grid>
  );
}
