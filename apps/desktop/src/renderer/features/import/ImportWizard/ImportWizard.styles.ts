import { styled } from 'styled-components';

// ImportWizard.dc.html, the outer div: the Stepper, the step and the footer one
// below the other.
export const Frame = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.space6};
`;

// Its footer, below a hairline: the step line and the next button.
export const Footer = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.space3};
  padding-top: ${({ theme }) => theme.space.space4};
  border-top: ${({ theme }) => theme.size.hairline} solid
    ${({ theme }) => theme.color.divider};
`;

export const StepLine = styled.span`
  flex: 1;
  font-size: ${({ theme }) => theme.fontSize.sm};
  color: ${({ theme }) => theme.color.textFaint};
`;
