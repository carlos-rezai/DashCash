import { RULE_FIELD_LABELS } from '@dashcash/domain/rules/ruleFields/ruleFields';
import { RULE_MATCH_LABELS } from '@dashcash/domain/rules/ruleMatches/ruleMatches';
import { useTheme } from 'styled-components';
import { Card } from '../../../components/Card/Card.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Swatch } from '../../../primitives/Swatch/Swatch.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
import {
  Actions,
  ActionsHeadCell,
  BodyRow,
  Cell,
  HeadCell,
  Table,
} from '../../../styles/table/table.ts';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { formatCount } from '../../../utils/formatCount/formatCount.ts';
import { useCategories } from '../useCategories/useCategories.tsx';
import { useRules } from '../useRules/useRules.tsx';
import {
  CategoryName,
  FieldCell,
  HitsCell,
  Line,
  MatchHeadCell,
  PatternCell,
  PatternLine,
} from './RuleList.styles.ts';

// The rules in list order in a table inside a Card.
export function RuleList() {
  const { rules } = useRules();
  const { categories } = useCategories();
  const { color } = useTheme();

  return (
    <Card
      kicker="Rules"
      title={`${describeCount(rules.length, 'rule', 'rules')} · one list`}
      padding="lg"
    >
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
          {rules.map((rule) => {
            const category = categories.find(
              (each) => each.id === rule.categoryId,
            );
            return (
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
                <HitsCell>{formatCount(rule.hits)}</HitsCell>
                <Cell>
                  <Actions>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="pencil"
                      title="Edit rule"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="trash"
                      title={
                        rule.builtIn
                          ? 'Built-in cash rule, cannot be deleted'
                          : 'Delete rule'
                      }
                      disabled={rule.builtIn}
                    />
                  </Actions>
                </Cell>
              </BodyRow>
            );
          })}
        </tbody>
      </Table>
    </Card>
  );
}
