import {
  isRuleMatch,
  RULE_MATCH_LABELS,
  RULE_MATCHES,
  type RuleMatch,
} from '@dashcash/domain/rules/ruleMatches/ruleMatches';
import type { Rule } from '@dashcash/contract';
import { useState } from 'react';
import { FormField } from '../../../components/FormField/FormField.tsx';
import { Modal } from '../../../components/Modal/Modal.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { ModalActions } from '../../../styles/modalActions/modalActions.ts';
import { useRules } from '../useRules/useRules.tsx';

type RuleFormModalProps = {
  // The rule to edit. An id that names no rule, '' included, renders nothing.
  ruleId: string;
};

type RuleFormProps = {
  // The stored rule the form starts from.
  rule: Rule;
};

const MATCH_OPTIONS = RULE_MATCHES.map((match) => ({
  value: match,
  label: RULE_MATCH_LABELS[match],
}));

const MATCH_HINTS: Readonly<Record<RuleMatch, string>> = {
  exact: 'A merchant you approved once.',
  contains: 'A keyword anywhere in the field, e.g. AMAZON.',
};

// The Modal requires an onClose; ticket 37 closes the form with it.
function ignoreClose() {
  // The form stays open until then.
}

// The form of a stored rule, in its Modal. It holds its own values.
function RuleForm({ rule }: RuleFormProps) {
  const [match, setMatch] = useState<RuleMatch>(rule.match);
  const [pattern, setPattern] = useState(rule.pattern);

  return (
    <Modal
      open
      title="Edit rule"
      subtitle="Applies to future imports; past transactions keep their category."
      onClose={ignoreClose}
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
      <ModalActions>
        <Button variant="secondary" label="Cancel" />
        <Button variant="primary" icon="check" label="Save rule" />
      </ModalActions>
    </Modal>
  );
}

// The Modal that edits a rule: its match type and its pattern.
export function RuleFormModal({ ruleId }: RuleFormModalProps) {
  const { rules } = useRules();
  const rule = rules.find((each) => each.id === ruleId);
  return rule === undefined ? null : <RuleForm rule={rule} />;
}
