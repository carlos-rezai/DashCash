import { CategoryList } from '../../features/categories/index.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';

export function CategoriesPage() {
  return (
    <PageLayout
      title="Categories"
      subtitle="Categories with colour and usage, and the one rule list that fills them."
    >
      <CategoryList />
    </PageLayout>
  );
}
