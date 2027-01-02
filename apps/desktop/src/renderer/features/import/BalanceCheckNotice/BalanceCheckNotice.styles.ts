import { styled } from 'styled-components';

// ImportWizard.dc.html, the box of the balance check: a square hairline in the
// warning colour on its tint, the icon and the texts at the top.
export const Frame = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space.space3};
  padding: ${({ theme }) => theme.space.space4};
  border: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.warning};
  border-radius: ${({ theme }) => theme.size.radius};
  background: ${({ theme }) => theme.color.warningTint};
`;

export const Lead = styled.span`
  padding-top: ${({ theme }) => theme.space.balanceCheckNoticeIconDrop};
  color: ${({ theme }) => theme.color.warning};
`;

export const Text = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.balanceCheckNoticeTextGap};
  font-size: ${({ theme }) => theme.fontSize.md};
`;

export const Title = styled.span`
  font-weight: ${({ theme }) => theme.font.bodyWeightStrong};
`;

export const Message = styled.span`
  color: ${({ theme }) => theme.color.textMuted};
`;
