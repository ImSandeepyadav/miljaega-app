/**
 * The single api entrypoint. Screens import from here only.
 *
 *   import { api } from '../api';
 *   const { requestId } = await api.createRequest({ ... });
 *
 * USE_MOCKS decides which implementation backs `api`. Flip it in src/config
 * (and drop in the native Firebase files) to go live — nothing else changes.
 */
import { USE_MOCKS } from '../config';
import type { MilJaegaApi } from './contract';
import { createMockApi } from './mock';

let instance: MilJaegaApi | null = null;

function build(): MilJaegaApi {
  if (USE_MOCKS) return createMockApi();
  // Lazy require so mock builds never load native Firebase modules.
  const { createLiveApi } = require('./live') as typeof import('./live');
  return createLiveApi();
}

export const api: MilJaegaApi = new Proxy({} as MilJaegaApi, {
  get(_t, prop) {
    instance ??= build();
    return (instance as unknown as Record<string | symbol, unknown>)[prop];
  },
});

export type { MilJaegaApi, Unsubscribe } from './contract';
export * from './types';
