import type { PageId } from '@dashcash/contract';
import { Logo } from '../../components/Logo/Logo.tsx';
import { NavItem } from '../../components/NavItem/NavItem.tsx';
import { Icon, type IconName } from '../../primitives/Icon/Icon.tsx';
import { hasText } from '../../utils/hasText/hasText.ts';
import {
  Bottom,
  Brand,
  BrandColumn,
  Kicker,
  Links,
  Nav,
  ToDo,
  Toggle,
  Version,
} from './Sidebar.styles.ts';

type SidebarProps = {
  active: PageId;
  version?: string;
  // The Rail: icons only.
  compact?: boolean;
  uncategorised: number;
  onNavigate: (page: PageId) => void;
  onToggleCompact: () => void;
};

type PageLink = { page: PageId; label: string; icon: IconName };

const LOGO_SIZE = 28;
const TOGGLE_ICON_SIZE = 16;

const PAGE_LINKS: readonly PageLink[] = [
  { page: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { page: 'accounts', label: 'Accounts', icon: 'wallet' },
  { page: 'import', label: 'Import', icon: 'upload' },
  { page: 'compare', label: 'Compare', icon: 'columns' },
  { page: 'categories', label: 'Categories', icon: 'tags' },
];

// The app's navigation. The "To do" group shows only while rows wait to be
// categorised; the version line only in the expanded form, and only with a
// version.
export function Sidebar({
  active,
  version,
  compact = false,
  uncategorised,
  onNavigate,
  onToggleCompact,
}: SidebarProps) {
  const toggleLabel = compact ? 'Expand sidebar' : 'Collapse sidebar';
  return (
    <Nav aria-label="Main" $compact={compact}>
      <Brand $compact={compact}>
        <BrandColumn>
          <Logo variant={compact ? 'mark' : 'full'} size={LOGO_SIZE} />
          {!compact && hasText(version) ? (
            <Version>Version {version}</Version>
          ) : null}
        </BrandColumn>
      </Brand>
      <Links>
        {PAGE_LINKS.map((link) => (
          <NavItem
            key={link.page}
            icon={link.icon}
            label={link.label}
            active={active === link.page}
            compact={compact}
            onClick={() => {
              onNavigate(link.page);
            }}
          />
        ))}
      </Links>
      {uncategorised > 0 ? (
        <ToDo>
          {compact ? null : <Kicker>To do</Kicker>}
          <NavItem
            icon="inbox"
            label="Uncategorised"
            badge={uncategorised}
            badgeTone="warning"
            active={active === 'uncategorised'}
            compact={compact}
            onClick={() => {
              onNavigate('uncategorised');
            }}
          />
        </ToDo>
      ) : null}
      <Bottom>
        <NavItem
          icon="settings"
          label="Settings"
          active={active === 'settings'}
          compact={compact}
          onClick={() => {
            onNavigate('settings');
          }}
        />
        <Toggle
          type="button"
          onClick={() => {
            onToggleCompact();
          }}
          title={toggleLabel}
          aria-label={toggleLabel}
          $compact={compact}
        >
          <Icon
            glyph={compact ? 'chevronRight' : 'chevronLeft'}
            size={TOGGLE_ICON_SIZE}
          />
        </Toggle>
      </Bottom>
    </Nav>
  );
}
