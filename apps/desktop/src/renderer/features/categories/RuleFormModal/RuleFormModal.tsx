import {
  isRuleField,
  RULE_FIELD_LABELS,
  RULE_FIELDS,
  type RuleField,
} from '@dashcash/domain/rules/ruleFields/ruleFields';
import {
  isRuleMatch,
  RULE_MATCH_LABELS,
  RULE_MATCHES,
  type RuleMatch,
} from '@dashcash/domain/rules/ruleMatches/ruleMatches';
import type { Rule } from '@dashcash/contract';
import { useState } from 'react';
import { useTheme } from 'styled-components';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Modal } from '../../../components/Modal/Modal.tsx';
import { useSettleWrite } from '../../../hooks/useSettleWrite/useSettleWrite.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { Select } from '../../../primitives/Select/Select.tsx';
import { ModalActions } from '../../../styles/modalActions/modalActions.ts';
import { useCategories } from '../useCategories/useCategories.tsx';
import { useRules } from '../useRules/useRules.tsx';
import { Grid } from './RuleFormModal.styles.ts';

type RuleFormModalProps = {
  open: boolean;
  // The rule to edit. An id that names no rule, '' included, renders nothing.
  ruleId: string;
  onClose: () => void;
};

type RuleFormProps = {
  // The stored rule the form starts from.
  rule: Rule;
  onClose: () => void;
};

const MATCH_OPTIONS = RULE_MATCHES.map((match) => ({
  value: match,
  label: RULE_MATCH_LABELS[match],
}));

const MATCH_HINTS: Readonly<Record<RuleMatch, string>> = {
  exact: 'A merchant you approved once.',
  contains: 'A keyword anywhere in the field, e.g. AMAZON.',
};

// The snackbar key and title of the error a rejected update shows; a later
// success under the same key dismisses it.
const SAVE_ERROR = {
  key: 'rules-update',
  title: "Couldn't save the rule",
};

// The form of a stored rule, in its Modal. It holds its own values, so each
// mount starts from the stored ones.
function RuleForm({ rule, onClose }: RuleFormProps) {
  const [match, setMatch] = useState<RuleMatch>(rule.match);
  const [pattern, setPattern] = useState(rule.pattern);
  const [field, setField] = useState<RuleField>(rule.field);
  const [categoryId, setCategoryId] = useState(rule.categoryId);
  const { categories } = useCategories();
  const { updateRule } = useRules();
  const settle = useSettleWrite();
  const { color } = useTheme();

  // "Merchant + purpose" is offered only to a rule stored with it, and stays
  // offered while another field is chosen.
  const fieldOptions = RULE_FIELDS.filter(
    (each) => each !== 'merchantAndPurpose' || rule.field === each,
  ).map((each) => ({ value: each, label: RULE_FIELD_LABELS[each] }));
  const categoryOptions = categories.map((each) => ({
    value: each.id,
    label: each.name,
    color: color.category[each.colour],
  }));

  // The pattern is stored without its outer spaces, otherwise as typed.
  function submit() {
    settle(
      () =>
        updateRule({
          id: rule.id,
          match,
          pattern: pattern.trim(),
          field,
          categoryId,
        }),
      SAVE_ERROR,
      onClose,
    );
  }

  return (
    <Modal
      open
      title="Edit rule"
      subtitle="Applies to future imports; past transactions keep their category."
      onClose={onClose}
    >
      <FormField label="Match type" hint={MATCH_HINTS[match]}>
        {/* Keeps the control as wide as its options, not as the field. */}
        <div>
          <Segmented
            size="md"
            value={match}
            options={MATCH_OPTIONS}
            onChange={(value) => {
              if (isRuleMatch(value)) {
                setMatch(value);
              }
            }}
          />
        </div>
      </FormField>
      <FormField label="Pattern">
        <Input value={pattern} onChange={setPattern} />
      </FormField>
      <Grid>
        <FormField label="Field">
          <Select
            value={field}
            options={fieldOptions}
            onChange={(value) => {
              if (isRuleField(value)) {
                setField(value);
              }
            }}
          />
        </FormField>
        <FormField label="Category">
          <Select
            value={categoryId}
            options={categoryOptions}
            showSwatch
            onChange={setCategoryId}
          />
        </FormField>
      </Grid>
      <ModalActions>
        <Button variant="secondary" label="Cancel" onClick={onClose} />
        <Button
          variant="primary"
          icon="check"
          label="Save rule"
          disabled={pattern.trim() === ''}
          onClick={submit}
        />
      </ModalActions>
    </Modal>
  );
}

// The Modal that edits a rule: its match type, pattern, field and category.
export function RuleFormModal({ open, ruleId, onClose }: RuleFormModalProps) {
  const { rules } = useRules();
  const rule = rules.find((each) => each.id === ruleId);
  if (!open || rule === undefined) {
    return null;
  }
  // Keyed, so another rule's form starts from its own values.
  return <RuleForm key={rule.id} rule={rule} onClose={onClose} />;
}
