export const ACCOUNT_TYPES = [
  'income',
  'spending',
  'savings',
  'card',
  'mortgage',
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number];

export type GoalKind = 'grow' | 'cap' | 'reduce';

export type AccountTypeDetails = {
  readonly label: string;
  readonly goalKind: GoalKind;
  readonly projectionRule: string;
};

export const ACCOUNT_TYPE_DETAILS: Readonly<
  Record<AccountType, AccountTypeDetails>
> = {
  income: {
    label: 'Income',
    goalKind: 'grow',
    projectionRule: 'Recurring items only',
  },
  spending: {
    label: 'Spending',
    goalKind: 'grow',
    projectionRule: 'Recurring items + typical variable spending',
  },
  savings: {
    label: 'Savings',
    goalKind: 'grow',
    projectionRule: 'Recurring items only',
  },
  card: {
    label: 'Credit card',
    goalKind: 'cap',
    projectionRule: 'Resets to 0 on settlement day',
  },
  mortgage: {
    label: 'Mortgage',
    goalKind: 'reduce',
    projectionRule: 'Recurring transfers + Sondertilgung',
  },
};

export function isAccountType(value: unknown): value is AccountType {
  return (ACCOUNT_TYPES as readonly unknown[]).includes(value);
}
