import type { DashCashBridge } from '@dashcash/contract';

// The Preload exposes the Bridge to the page as `window.dashcash`.
declare global {
  interface Window {
    dashcash: DashCashBridge;
  }
}
