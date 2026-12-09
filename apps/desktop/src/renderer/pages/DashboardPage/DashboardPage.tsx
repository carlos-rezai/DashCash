import { useToday } from '../../hooks/useToday/useToday.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';
import { formatDay } from '../../utils/formatDay/formatDay.ts';

export function DashboardPage() {
  const today = useToday();
  return (
    <PageLayout
      title="Dashboard"
      subtitle={`Today · ${formatDay(today)} · balances include imported transactions only`}
    >
      {null}
    </PageLayout>
  );
}
