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
import type { Category } from '@dashcash/contract';
import { useState } from 'react';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Modal } from '../../../components/Modal/Modal.tsx';
import { useSettleWrite } from '../../../hooks/useSettleWrite/useSettleWrite.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { ModalActions } from '../../../styles/modalActions/modalActions.ts';
import { hasText } from '../../../utils/hasText/hasText.ts';
import { ColourPicker } from '../ColourPicker/ColourPicker.tsx';
import { useCategories } from '../useCategories/useCategories.tsx';

type CategoryFormModalProps = {
  open: boolean;
  // The category to rename; absent or '', the form creates one.
  categoryId?: string;
  onClose: () => void;
  // Called in place of onClose once a create or rename has gone through.
  onSuccess?: () => void;
};

type CategoryFormProps = {
  // The stored category the form renames; absent, the form is a new one's.
  category?: Category;
  onClose: () => void;
  onSuccess: () => void;
};

const KIND_OPTIONS = CATEGORY_KINDS.map((kind) => ({
  value: kind,
  label: CATEGORY_KIND_LABELS[kind],
}));

const DEFAULT_KIND: CategoryKind = 'variable';

const CROSSED_OUT_HINT =
  'Crossed-out colours are taken; deleting a category frees its colour.';

// The snackbar key and title of the error a rejected create or update shows; a
// later success under the same key dismisses it.
const CREATE_ERROR = {
  key: 'categories-create',
  title: "Couldn't create the category",
};
const UPDATE_ERROR = {
  key: 'categories-update',
  title: "Couldn't save the changes",
};

// The form of a new or a stored category, in its Modal. It holds its own
// values, so each mount starts from the empty or the stored ones.
function CategoryForm({ category, onClose, onSuccess }: CategoryFormProps) {
  const { categories, createCategory, updateCategory } = useCategories();
  const settle = useSettleWrite();
  const [name, setName] = useState(category?.name ?? '');
  const [colour, setColour] = useState(
    () => category?.colour ?? pickNewColour(categories),
  );
  const [kind, setKind] = useState<CategoryKind>(DEFAULT_KIND);

  // The renamed category's own colour stays free. With every colour taken, the
  // picked one always has an owner.
  const exceptId = category?.id;
  const owner = findColourOwner(categories, colour, exceptId);
  const colourHint =
    owner && areAllColoursTaken(categories, exceptId)
      ? `All ${String(CATEGORY_COLOURS.length)} colours are in use. Sharing with ${owner.name}.`
      : CROSSED_OUT_HINT;

  // A rename sends no kind: it keeps the stored one.
  function submit() {
    const values = { name: name.trim(), colour };
    if (category) {
      settle(
        () => updateCategory({ id: category.id, ...values }),
        UPDATE_ERROR,
        onSuccess,
      );
    } else {
      settle(
        () => createCategory({ ...values, kind }),
        CREATE_ERROR,
        onSuccess,
      );
    }
  }

  return (
    <Modal
      open
      title={category ? 'Rename category' : 'New category'}
      onClose={onClose}
    >
      <FormField label="Name">
        <Input value={name} onChange={setName} />
      </FormField>
      <FormField label="Colour" hint={colourHint}>
        <ColourPicker
          value={colour}
          categories={categories}
          exceptId={exceptId}
          onChange={setColour}
        />
      </FormField>
      {category ? null : (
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
      )}
      <ModalActions>
        <Button variant="secondary" label="Cancel" onClick={onClose} />
        <Button
          variant="primary"
          icon="check"
          label={category ? 'Save' : 'Create'}
          disabled={name.trim() === ''}
          onClick={submit}
        />
      </ModalActions>
    </Modal>
  );
}

// The Modal that creates a category, with Name, Colour and Kind, or renames
// one, without Kind. An id that names no category renders nothing.
export function CategoryFormModal({
  open,
  categoryId,
  onClose,
  onSuccess = onClose,
}: CategoryFormModalProps) {
  const { categories } = useCategories();
  const category = categories.find((each) => each.id === categoryId);
  if (!open || (hasText(categoryId) && category === undefined)) {
    return null;
  }
  // Keyed, so another category's form starts from its own values.
  return (
    <CategoryForm
      key={category?.id}
      category={category}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
