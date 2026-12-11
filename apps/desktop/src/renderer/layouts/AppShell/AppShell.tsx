import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTheme } from 'styled-components';
import type { PageId } from '@dashcash/contract';
import { hasText } from '../../utils/hasText/hasText.ts';
import { Sidebar } from '../Sidebar/Sidebar.tsx';
import { Content, Main, Shell, SidebarLayer } from './AppShell.styles.ts';

type AppShellProps = {
  active: PageId;
  uncategorised: number;
  onNavigate: (page: PageId, accountId?: string) => void;
  height?: string;
  children: ReactNode;
  version?: string;
  // The stored Sidebar choice, read once at mount.
  sidebarCompact?: boolean;
  onSidebarCompactChange: (compact: boolean) => void;
};

// The frame of the app: the Sidebar over a 64 px Rail's slot, and the page in
// a main column that scrolls on its own. Without a choice the Sidebar is the
// Rail while the window is narrower than the breakpoint.
export function AppShell({
  active,
  uncategorised,
  onNavigate,
  height,
  children,
  version,
  sidebarCompact,
  onSidebarCompactChange,
}: AppShellProps) {
  const { size } = useTheme();
  const breakpoint = parseFloat(size.sidebarBreakpoint);
  const [choice, setChoice] = useState(sidebarCompact);
  const [narrow, setNarrow] = useState(() => window.innerWidth < breakpoint);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onResize = (): void => {
      setNarrow(window.innerWidth < breakpoint);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, [breakpoint]);

  useEffect(() => {
    if (mainRef.current !== null) {
      mainRef.current.scrollTop = 0;
    }
  }, [active]);

  const compact = choice ?? narrow;

  // An empty string is absent, as in the prototype.
  return (
    <Shell $height={hasText(height) ? height : size.shellHeight}>
      <div aria-hidden="true" />
      <SidebarLayer $compact={compact}>
        <Sidebar
          active={active}
          version={version}
          compact={compact}
          uncategorised={uncategorised}
          onNavigate={onNavigate}
          onToggleCompact={() => {
            setChoice(!compact);
            onSidebarCompactChange(!compact);
          }}
        />
      </SidebarLayer>
      <Main ref={mainRef} tabIndex={0}>
        <Content>{children}</Content>
      </Main>
    </Shell>
  );
}
