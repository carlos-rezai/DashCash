import { userEvent, within } from 'storybook/test';

// Chooses the option of a native select that has this name, for a story. It
// passes the option element, never the name: selectOptions compares a name with
// the option's value and HTML, and so misses "&".
export async function chooseOption(
  select: HTMLElement,
  name: string,
): Promise<void> {
  await userEvent.selectOptions(
    select,
    within(select).getByRole('option', { name }),
  );
}
