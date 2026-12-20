import { AccountList } from '../../features/accounts/index.ts';
import { PageLayout } from '../../layouts/PageLayout/PageLayout.tsx';

function noop(): void {
  // Opening an account's details comes later.
}

export function AccountsPage() {
  return (
    <PageLayout
      title="Accounts"
      subtitle="Each account has a balance today, a type that decides its projection, and an optional monthly goal."
    >
      <AccountList onOpenAccount={noop} />
    </PageLayout>
  );
}
