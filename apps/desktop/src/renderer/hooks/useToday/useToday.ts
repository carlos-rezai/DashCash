import {
  createContext,
  createElement,
  useContext,
  type ReactNode,
} from 'react';

// Today: the day the app treats as now, a Date at local midnight.
const TodayContext = createContext<Date | null>(null);

type TodayProviderProps = { today: Date; children: ReactNode };

export function TodayProvider({ today, children }: TodayProviderProps) {
  return createElement(TodayContext.Provider, { value: today }, children);
}

// Today from the nearest TodayProvider. There is no fallback to the real clock.
export function useToday(): Date {
  const today = useContext(TodayContext);
  if (today === null) {
    throw new Error('useToday must be used inside a TodayProvider');
  }
  return today;
}
