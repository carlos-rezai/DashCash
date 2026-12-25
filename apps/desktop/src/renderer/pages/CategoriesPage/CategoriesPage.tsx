import { CategoryList, RuleList } from '../../features/categories/index.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { Grid } from './CategoriesPage.styles.ts';

export function CategoriesPage() {
  return (
    <PageLayout
      title="Categories"
      subtitle="Categories with colour and usage, and the one rule list that fills them."
    >
      <Grid>
        {/* Each list in an element of its own: a Card takes its parent's
            height, so it must not be the grid's item. */}
        <div>
          <CategoryList />
        </div>
        <div>
          <RuleList />
        </div>
      </Grid>
    </PageLayout>
  );
}
