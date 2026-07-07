import type { UnbrewApi } from './preload';

declare global {
  interface Window {
    unbrew: UnbrewApi;
  }
}

export {};
