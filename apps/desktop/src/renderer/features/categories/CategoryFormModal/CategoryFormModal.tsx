import { CATEGORY_COLOURS } from '@dashcash/domain/categories/categoryColours/categoryColours';
import {
  CATEGORY_KINDS,
  CATEGORY_KIND_LABELS,
  isCategoryKind,
  type CategoryKind,
} from '@dashcash/domain/categories/categoryKinds/categoryKinds';
import {
  areAllColoursTaken,
  findColourOwner,
  pickNewColour,
} from '@dashcash/domain/categories/chooseColour/chooseColour';
import { useState } from 'react';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Modal } from '../../../components/Modal/Modal.tsx';
import { useSettleWrite } from '../../../hooks/useSettleWrite/useSettleWrite.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { ColourPicker } from '../ColourPicker/ColourPicker.tsx';
import { useCategories } from '../useCategories/useCategories.tsx';
import { Actions } from './CategoryFormModal.styles.ts';

type CategoryFormModalProps = {
  open: boolean;
  onClose: () => void;
};

const KIND_OPTIONS = CATEGORY_KINDS.map((kind) => ({
  value: kind,
  label: CATEGORY_KIND_LABELS[kind],
}));

const DEFAULT_KIND: CategoryKind = 'variable';

const CROSSED_OUT_HINT =
  'Crossed-out colours are taken; deleting a category frees its colour.';

// The snackbar key and title of the error a rejected create shows; a later
// success dismisses it.
const CREATE_ERROR = {
  key: 'categories-create',
  title: "Couldn't create the category",
};

// The form of a new category, in its Modal. It holds its own values, so each
// opening, which mounts it afresh, starts from the empty ones.
function CategoryForm({ onClose }: Pick<CategoryFormModalProps, 'onClose'>) {
  const { categories, createCategory } = useCategories();
  const settle = useSettleWrite();
  const [name, setName] = useState('');
  const [colour, setColour] = useState(() => pickNewColour(categories));
  const [kind, setKind] = useState<CategoryKind>(DEFAULT_KIND);

  // With every colour taken, the picked one always has an owner.
  const owner = findColourOwner(categories, colour);
  const colourHint =
    owner && areAllColoursTaken(categories)
      ? `All ${String(CATEGORY_COLOURS.length)} colours are in use. Sharing with ${owner.name}.`
      : CROSSED_OUT_HINT;

  function create() {
    settle(
      () => createCategory({ name: name.trim(), colour, kind }),
      CREATE_ERROR,
      onClose,
    );
  }

  return (
    <Modal open title="New category" onClose={onClose}>
      <FormField label="Name">
        <Input value={name} onChange={setName} />
      </FormField>
      <FormField label="Colour" hint={colourHint}>
        <ColourPicker
          value={colour}
          categories={categories}
          onChange={setColour}
        />
      </FormField>
      <FormField label="Kind">
        {/* Keeps the control as wide as its options, not as the field. */}
        <div>
          <Segmented
            value={kind}
            options={KIND_OPTIONS}
            onChange={(value) => {
              if (isCategoryKind(value)) {
                setKind(value);
              }
            }}
          />
        </div>
      </FormField>
      <Actions>
        <Button variant="secondary" label="Cancel" onClick={onClose} />
        <Button
          variant="primary"
          icon="check"
          label="Create"
          disabled={name.trim() === ''}
          onClick={create}
        />
      </Actions>
    </Modal>
  );
}

// The Modal that creates a category: Name, Colour and Kind.
export function CategoryFormModal({ open, onClose }: CategoryFormModalProps) {
  return open ? <CategoryForm onClose={onClose} /> : null;
}
