import { CATEGORY_KIND_LABELS } from '@dashcash/domain/categories/categoryKinds/categoryKinds';
import { useState } from 'react';
import { useTheme } from 'styled-components';
import { Card } from '../../../components/Card/Card.tsx';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Swatch } from '../../../primitives/Swatch/Swatch.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
import { BodyRow, Cell, HeadCell, Table } from '../../../styles/table/table.ts';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { formatCount } from '../../../utils/formatCount/formatCount.ts';
import { CategoryFormModal } from '../CategoryFormModal/CategoryFormModal.tsx';
import { CategoryMergeModal } from '../CategoryMergeModal/CategoryMergeModal.tsx';
import { useCategories } from '../useCategories/useCategories.tsx';
import {
  Actions,
  ActionsHeadCell,
  Bar,
  CountCell,
  Line,
  Name,
  RuleCountCell,
  Tags,
} from './CategoryList.styles.ts';

// The categories in list order in a table inside a Card. Nothing while they
// load; the read error alone when they cannot be read.
export function CategoryList() {
  const { status, categories } = useCategories();
  const { color } = useTheme();
  // The open form: the id of the category it renames, '' for a new one, or null
  // while it is closed.
  const [formFor, setFormFor] = useState<string | null>(null);
  // The id of the category Delete and merge is open for, or '' while closed.
  const [mergeFor, setMergeFor] = useState('');
  if (status === 'loading') {
    return null;
  }
  if (status === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your categories" />;
  }

  // Both modals can be open: dismissing either closes both, as the prototype's
  // one close does. A write that succeeds closes its own alone.
  function closeBoth() {
    setFormFor(null);
    setMergeFor('');
  }

  return (
    <>
      <Card
        kicker="Categories"
        title={describeCount(categories.length, 'category', 'categories')}
        padding="lg"
      >
        <Bar>
          <Line>
            Renaming updates everywhere. Deleting merges into a replacement.
          </Line>
          <Button
            variant="secondary"
            size="sm"
            icon="plus"
            label="New category"
            onClick={() => {
              setFormFor('');
            }}
          />
        </Bar>
        <Table>
          <thead>
            <tr>
              <HeadCell>Name</HeadCell>
              <HeadCell>Kind</HeadCell>
              <HeadCell $align="right">Transactions</HeadCell>
              <HeadCell $align="right">Rules</HeadCell>
              {/* A td: an empty cell heads nothing, so it needs no name. */}
              <ActionsHeadCell as="td" />
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <BodyRow key={category.id}>
                <Cell>
                  <Name>
                    <Swatch color={color.category[category.colour]} />
                    <span>{category.name}</span>
                  </Name>
                </Cell>
                <Cell>
                  <Tags>
                    <Tag
                      label={CATEGORY_KIND_LABELS[category.kind]}
                      tone="neutral"
                    />
                    {category.builtIn ? (
                      <Tag label="Built-in" tone="outline" />
                    ) : null}
                  </Tags>
                </Cell>
                <CountCell>{formatCount(category.transactionCount)}</CountCell>
                <RuleCountCell>{formatCount(category.ruleCount)}</RuleCountCell>
                <Cell>
                  <Actions>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="pencil"
                      title="Rename"
                      onClick={() => {
                        setFormFor(category.id);
                      }}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="merge"
                      title={
                        category.builtIn
                          ? 'Built-in category, cannot be deleted'
                          : 'Delete and merge'
                      }
                      disabled={category.builtIn}
                      onClick={() => {
                        setMergeFor(category.id);
                      }}
                    />
                  </Actions>
                </Cell>
              </BodyRow>
            ))}
          </tbody>
        </Table>
      </Card>
      <CategoryFormModal
        open={formFor !== null}
        categoryId={formFor ?? ''}
        onClose={closeBoth}
        onSuccess={() => {
          setFormFor(null);
        }}
      />
      <CategoryMergeModal
        open={mergeFor !== ''}
        categoryId={mergeFor}
        onClose={closeBoth}
        onSuccess={() => {
          setMergeFor('');
        }}
      />
    </>
  );
}
