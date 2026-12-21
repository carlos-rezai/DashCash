import { styled } from 'styled-components';

// The two equal columns of the form, a space apart.
export const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: ${({ theme }) => theme.space.space4};
`;

// A field across both columns.
export const FullRow = styled.div`
  grid-column: 1 / -1;
`;

// The buttons at the right, a little below the grid.
export const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.space2};
  padding-top: ${({ theme }) => theme.space.space2};
`;

// The row of the form's actions: the danger Delete at the left, pushed away
// from Cancel and Save changes at the right.
export const Spacer = styled.span`
  flex: 1;
`;

// The danger box of the delete confirmation: the alert icon and the warning
// side by side, in the danger border and tint.
export const DangerBox = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space.accountFormAlertGap};
  padding: ${({ theme }) => theme.space.space4};
  border: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.danger};
  background: ${({ theme }) => theme.color.dangerTint};
`;

// The alert icon, in the danger colour.
export const AlertIcon = styled.span`
  color: ${({ theme }) => theme.color.danger};
`;

export const Warning = styled.span`
  text-wrap: pretty;
`;

// The confirmation's buttons at the right, with no padding above them.
export const ConfirmActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.space2};
`;
