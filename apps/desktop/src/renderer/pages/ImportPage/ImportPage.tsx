import type { PageId } from '@dashcash/contract';
import { ImportWizard } from '../../features/import/index.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';

export function ImportPage({
  onNavigate,
}: {
  onNavigate: (page: PageId) => void;
}) {
  return (
    <PageLayout
      title="Import"
      subtitle="Bring in a bank CSV. Duplicates are skipped, rows without a category never block the import."
    >
      <ImportWizard onNavigate={onNavigate} />
    </PageLayout>
  );
}
