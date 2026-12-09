import type { ReactNode } from 'react';
import { PageHeader } from '../../components/PageHeader/PageHeader.tsx';
import { Button } from '../../primitives/Button/Button.tsx';
import type { IconName } from '../../primitives/Icon/Icon.tsx';
import { hasText } from '../../utils/hasText/hasText.ts';
import { Page } from './PageLayout.styles.ts';

type PageLayoutProps = {
  title?: string;
  subtitle?: string;
  primaryAction?: { label: string; icon?: IconName; onClick: () => void };
  children: ReactNode;
};

// The frame of a page: the header, when there is a title, then the content.
export function PageLayout({
  title,
  subtitle,
  primaryAction,
  children,
}: PageLayoutProps) {
  // An empty string is absent, as in the prototype.
  return (
    <Page>
      {hasText(title) ? (
        <PageHeader title={title} subtitle={subtitle}>
          {primaryAction ? (
            <Button
              variant="primary"
              icon={primaryAction.icon}
              label={primaryAction.label}
              onClick={primaryAction.onClick}
            />
          ) : null}
        </PageHeader>
      ) : null}
      {children}
    </Page>
  );
}
