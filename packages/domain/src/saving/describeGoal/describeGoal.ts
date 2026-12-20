import {
  ACCOUNT_TYPE_DETAILS,
  type AccountType,
  type GoalKind,
} from '../../accounts/accountTypes/accountTypes.ts';
import type { Cents } from '../../money/cents/cents.ts';
import { formatCents } from '../../money/formatCents/formatCents.ts';

const LEAD: Readonly<Record<GoalKind, string>> = {
  grow: 'Grow by',
  cap: 'Stay under',
  reduce: 'Reduce by',
};

export function describeGoal(type: AccountType, goal: Cents): string {
  if (goal === 0) {
    return 'No goal';
  }
  const lead = LEAD[ACCOUNT_TYPE_DETAILS[type].goalKind];
  return `${lead} ${formatCents(goal)} per month`;
}
