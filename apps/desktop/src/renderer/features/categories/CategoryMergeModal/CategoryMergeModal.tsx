import type { Category } from '@dashcash/contract';
import { useState } from 'react';
import { useTheme } from 'styled-components';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Modal } from '../../../components/Modal/Modal.tsx';
import { useSettleWrite } from '../../../hooks/useSettleWrite/useSettleWrite.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { ModalActions } from '../../../styles/modalActions/modalActions.ts';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { useCategories } from '../useCategories/useCategories.tsx';
import { Text } from './CategoryMergeModal.styles.ts';

type CategoryMergeModalProps = {
  open: boolean;
  // The category to delete.
  categoryId: string;
  onClose: () => void;
  // Called in place of onClose once the merge has gone through.
  onSuccess?: () => void;
};

type MergeFormProps = {
  category: Category;
  onClose: () => void;
  onSuccess: () => void;
};

// The snackbar key and title of the error a rejected merge shows; a later
// success under the same key dismisses it.
const MERGE_ERROR = {
  key: 'categories-merge',
  title: "Couldn't delete the category",
};

// The dialog of one category. It holds the picked replacement, so each mount
// starts with none.
function MergeForm({ category, onClose, onSuccess }: MergeFormProps) {
  const { categories, mergeCategory } = useCategories();
  const settle = useSettleWrite();
  const { color } = useTheme();
  const [replacementId, setReplacementId] = useState('');

  const transactions = describeCount(
    category.transactionCount,
    'transaction',
    'transactions',
  );
  const rules = describeCount(category.ruleCount, 'rule', 'rules');
  const options = categories
    .filter((each) => each.id !== category.id)
    .map((each) => ({
      value: each.id,
      label: each.name,
      color: color.category[each.colour],
    }));

  // The re-read after a merge removes the category, and the dialog with it;
  // onSuccess is still called.
  function submit() {
    settle(
      () => mergeCategory({ id: category.id, replacementId }),
      MERGE_ERROR,
      onSuccess,
    );
  }

  return (
    <Modal
      open
      title={`Delete “${category.name}”`}
      subtitle="Nothing becomes uncategorised silently."
      onClose={onClose}
    >
      <Text>{`Its ${transactions} and ${rules} move to the replacement category.`}</Text>
      <FormField label="Replacement category">
        <Select
          value={replacementId}
          options={options}
          placeholder="Pick a replacement"
          showSwatch
          onChange={setReplacementId}
        />
      </FormField>
      <ModalActions>
        <Button variant="secondary" label="Cancel" onClick={onClose} />
        <Button
          variant="danger"
          icon="merge"
          label="Delete and merge"
          disabled={replacementId === ''}
          onClick={submit}
        />
      </ModalActions>
    </Modal>
  );
}

// The Modal that deletes a category by merging it into a replacement. An id
// that names no category renders nothing.
export function CategoryMergeModal({
  open,
  categoryId,
  onClose,
  onSuccess = onClose,
}: CategoryMergeModalProps) {
  const { categories } = useCategories();
  const category = categories.find((each) => each.id === categoryId);
  if (!open || category === undefined) {
    return null;
  }
  return (
    <MergeForm
      key={category.id}
      category={category}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
