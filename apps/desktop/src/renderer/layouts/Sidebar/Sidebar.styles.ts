import { styled } from 'styled-components';

type CompactProps = { $compact: boolean };

// Sidebar.dc.html: the column of the app's links on the sunken ground, a
// hairline on its right; 208 px wide, the Rail 64 px with narrower padding.
// The width moves when the form changes; what does not fit is cut off.
export const Nav = styled.nav<CompactProps>`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.space6};
  width: ${({ $compact, theme }) =>
    $compact ? theme.size.sidebarWidthCompact : theme.size.sidebarWidth};
  height: 100%;
  padding: ${({ theme }) => theme.space.space6}
    ${({ $compact, theme }) =>
      $compact ? theme.space.sidebarRailPadding : theme.space.space3};
  overflow: hidden;
  background: ${({ theme }) => theme.color.sunken};
  border-right: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.divider};
  transition: width ${({ theme }) => theme.motion.sidebarWidth} ease;
`;

// The Logo and the version line under it: the Logo's mark inset from the
// side, or centred on the Rail.
export const Brand = styled.div<CompactProps>`
  display: flex;
  align-items: flex-start;
  justify-content: ${({ $compact }) => ($compact ? 'center' : 'flex-start')};
  padding: 0
    ${({ $compact, theme }) => ($compact ? '0' : theme.space.sidebarLogoInset)};
`;

export const BrandColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sidebarVersionGap};
  min-width: 0;
`;

// The version line, under the wordmark.
export const Version = styled.span`
  padding-left: ${({ theme }) => theme.space.sidebarVersionInset};
  font-size: ${({ theme }) => theme.fontSize.kicker};
  letter-spacing: ${({ theme }) => theme.font.labelLetterSpacing};
  color: ${({ theme }) => theme.color.textFaint};
  font-variant-numeric: tabular-nums;
`;

export const Links = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sidebarLinkGap};
`;

export const ToDo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sidebarKickerGap};
`;

// The "To do" group's kicker: faint capitals, inset like a NavItem's label.
export const Kicker = styled.span`
  padding: 0 ${({ theme }) => theme.space.navItemPadding};
  font-size: ${({ theme }) => theme.fontSize.kicker};
  letter-spacing: ${({ theme }) => theme.font.kickerLetterSpacing};
  text-transform: uppercase;
  color: ${({ theme }) => theme.color.textFaint};
`;

// Settings and the toggle, pushed to the bottom.
export const Bottom = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.sidebarBottomGap};
  margin-top: auto;
`;

// The toggle: icon only, its icon inset like a NavItem's or centred on the
// Rail; it takes the hover tint and the text colour under the pointer.
export const Toggle = styled.button<CompactProps>`
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: ${({ $compact }) => ($compact ? 'center' : 'flex-start')};
  height: ${({ theme }) => theme.size.navItem};
  padding: 0
    ${({ $compact, theme }) => ($compact ? '0' : theme.space.navItemPadding)};
  background: transparent;
  border: ${({ theme }) => theme.size.hairline} solid transparent;
  color: ${({ theme }) => theme.color.textFaint};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.color.hover};
    color: ${({ theme }) => theme.color.text};
  }
`;
