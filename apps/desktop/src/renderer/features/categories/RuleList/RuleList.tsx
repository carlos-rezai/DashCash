import { RULE_FIELD_LABELS } from '@dashcash/domain/rules/ruleFields/ruleFields';
import {
  RULE_MATCH_LABELS,
  RULE_MATCHES,
} from '@dashcash/domain/rules/ruleMatches/ruleMatches';
import { useState } from 'react';
import { useTheme } from 'styled-components';
import { Card } from '../../../components/Card/Card.tsx';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { useDialog } from '../../../hooks/useDialog/useDialog.ts';
import { useSettleWrite } from '../../../hooks/useSettleWrite/useSettleWrite.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Input } from '../../../primitives/Input/Input.tsx';
import { Segmented } from '../../../primitives/Segmented/Segmented.tsx';
import { Swatch } from '../../../primitives/Swatch/Swatch.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
import {
  Actions,
  ActionsHeadCell,
  BodyRow,
  Cell,
  HeadCell,
  MutedCountCell,
  Table,
} from '../../../styles/table/table.ts';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { formatCount } from '../../../utils/formatCount/formatCount.ts';
import { RuleFormModal } from '../RuleFormModal/RuleFormModal.tsx';
import { useCategories } from '../useCategories/useCategories.tsx';
import { useRules } from '../useRules/useRules.tsx';
import {
  CategoryName,
  FieldCell,
  Line,
  MatchHeadCell,
  NoMatch,
  PatternCell,
  PatternLine,
  Search,
  Toolbar,
} from './RuleList.styles.ts';

// The filter's options: every rule, or those with one Rule match.
const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  ...RULE_MATCHES.map((match) => ({
    value: match,
    label: RULE_MATCH_LABELS[match],
  })),
];

// What a rejected delete shows, in place of an earlier error under its key.
const DELETE_ERROR = {
  key: 'rules-delete',
  title: "Couldn't delete the rule",
};

type DeleteRuleButtonProps = { id: string; builtIn: boolean };

// A row's Delete rule, which deletes the rule without a question. Each row
// settles its own delete, so a pending one blocks only itself. The Built-in
// rule's button is disabled.
function DeleteRuleButton({ id, builtIn }: DeleteRuleButtonProps) {
  const { deleteRule } = useRules();
  const settle = useSettleWrite();

  return (
    <Button
      variant="ghost"
      size="sm"
      icon="trash"
      title={builtIn ? 'Built-in cash rule, cannot be deleted' : 'Delete rule'}
      disabled={builtIn}
      onClick={() => {
        // The row leaves with the next read: nothing more to do on success.
        settle(
          () => deleteRule(id),
          DELETE_ERROR,
          () => undefined,
        );
      }}
    />
  );
}

// The rules in list order in a table inside a Card, under a search by pattern
// or category name and a filter by Rule match. It needs the rules and the
// categories: the read error alone when either cannot be read, else nothing
// while either loads.
export function RuleList() {
  const { status: rulesStatus, rules } = useRules();
  const { status: categoriesStatus, categories } = useCategories();
  const { color } = useTheme();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  // The form is open for the rule it edits.
  const form = useDialog();
  if (rulesStatus === 'failed' || categoriesStatus === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your rules" />;
  }
  if (rulesStatus === 'loading' || categoriesStatus === 'loading') {
    return null;
  }

  const needle = query.trim().toLowerCase();
  const found = rules
    .map((rule) => ({
      rule,
      category: categories.find((each) => each.id === rule.categoryId),
    }))
    .filter(
      ({ rule, category }) =>
        (filter === 'all' || rule.match === filter) &&
        [rule.pattern, category?.name ?? ''].some((text) =>
          text.toLowerCase().includes(needle),
        ),
    );

  return (
    <>
      <Card
        kicker="Rules"
        title={`${describeCount(rules.length, 'rule', 'rules')} · one list`}
        padding="lg"
      >
        <Toolbar>
          <Search>
            <Input
              value={query}
              onChange={setQuery}
              placeholder="Search pattern or category"
              icon="search"
              size="sm"
            />
          </Search>
          <Segmented
            value={filter}
            options={FILTER_OPTIONS}
            onChange={setFilter}
          />
        </Toolbar>
        <Line>
          Matching runs on the normalised merchant name (lower case, legal
          suffixes and reference numbers removed). For PayPal and Klarna it uses
          the purpose text.
        </Line>
        <Table>
          <thead>
            <tr>
              <MatchHeadCell>Match</MatchHeadCell>
              <HeadCell>Pattern</HeadCell>
              <HeadCell>Field</HeadCell>
              <HeadCell>Category</HeadCell>
              <HeadCell $align="right">Hits</HeadCell>
              {/* A td: an empty cell heads nothing, so it needs no name. */}
              <ActionsHeadCell as="td" />
            </tr>
          </thead>
          <tbody>
            {found.map(({ rule, category }) => (
              <BodyRow key={rule.id}>
                <Cell>
                  <Tag
                    label={RULE_MATCH_LABELS[rule.match]}
                    tone={rule.match === 'exact' ? 'accent' : 'outline'}
                  />
                </Cell>
                <PatternCell>
                  {rule.builtIn ? (
                    <PatternLine>
                      <span>{rule.pattern}</span>
                      <Tag label="Built-in" tone="outline" />
                    </PatternLine>
                  ) : (
                    rule.pattern
                  )}
                </PatternCell>
                <FieldCell>{RULE_FIELD_LABELS[rule.field]}</FieldCell>
                <Cell>
                  <CategoryName>
                    <Swatch
                      color={
                        category === undefined
                          ? 'transparent'
                          : color.category[category.colour]
                      }
                    />
                    <span>{category?.name ?? 'None'}</span>
                  </CategoryName>
                </Cell>
                <MutedCountCell>{formatCount(rule.hits)}</MutedCountCell>
                <Cell>
                  <Actions>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="pencil"
                      title="Edit rule"
                      onClick={() => {
                        form.open(rule.id);
                      }}
                    />
                    <DeleteRuleButton id={rule.id} builtIn={rule.builtIn} />
                  </Actions>
                </Cell>
              </BodyRow>
            ))}
          </tbody>
        </Table>
        {found.length === 0 && needle !== '' ? (
          <NoMatch>No rules match “{query}”.</NoMatch>
        ) : null}
      </Card>
      <RuleFormModal
        open={form.openFor !== null}
        ruleId={form.openFor ?? ''}
        onClose={form.close}
      />
    </>
  );
}
