import { CATEGORY_KIND_LABELS } from '@dashcash/domain/categories/categoryKinds/categoryKinds';
import { useTheme } from 'styled-components';
import { Card } from '../../../components/Card/Card.tsx';
import { Snackbar } from '../../../components/Snackbar/Snackbar.tsx';
import { useDialog } from '../../../hooks/useDialog/useDialog.ts';
import { Button } from '../../../primitives/Button/Button.tsx';
import { Swatch } from '../../../primitives/Swatch/Swatch.tsx';
import { Tag } from '../../../primitives/Tag/Tag.tsx';
import {
  Actions,
  ActionsHeadCell,
  BodyRow,
  Cell,
  CountCell,
  HeadCell,
  MutedCountCell,
  Table,
} from '../../../styles/table/table.ts';
import { describeCount } from '../../../utils/describeCount/describeCount.ts';
import { formatCount } from '../../../utils/formatCount/formatCount.ts';
import { CategoryFormModal } from '../CategoryFormModal/CategoryFormModal.tsx';
import { CategoryMergeModal } from '../CategoryMergeModal/CategoryMergeModal.tsx';
import { useCategories } from '../useCategories/useCategories.tsx';
import { Bar, Line, Name, Tags } from './CategoryList.styles.ts';

// The categories in list order in a table inside a Card. Nothing while they
// load; the read error alone when they cannot be read.
export function CategoryList() {
  const { status, categories } = useCategories();
  const { color } = useTheme();
  // The form is open for the category it renames, or for a new one.
  const form = useDialog();
  // The category Delete and merge is open for.
  const merge = useDialog();
  if (status === 'loading') {
    return null;
  }
  if (status === 'failed') {
    return <Snackbar tone="error" title="Couldn't load your categories" />;
  }

  // Both modals can be open: dismissing either closes both, as the prototype's
  // one close does. A write that succeeds closes its own alone.
  function closeBoth() {
    form.close();
    merge.close();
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
              form.open('');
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
                <MutedCountCell>
                  {formatCount(category.ruleCount)}
                </MutedCountCell>
                <Cell>
                  <Actions>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon="pencil"
                      title="Rename"
                      onClick={() => {
                        form.open(category.id);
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
                        merge.open(category.id);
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
        open={form.openFor !== null}
        categoryId={form.openFor ?? ''}
        onClose={closeBoth}
        onSuccess={form.close}
      />
      <CategoryMergeModal
        open={merge.openFor !== null}
        categoryId={merge.openFor ?? ''}
        onClose={closeBoth}
        onSuccess={merge.close}
      />
    </>
  );
}
