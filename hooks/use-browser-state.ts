'use client';

import { useMemo, useSyncExternalStore } from 'react';
import type { BrowserUser } from '@/lib/client-types';

const subscribe = () => () => {};
const serverStorage = () => null;
const clientReady = () => true;
const serverReady = () => false;

// Browser storage is display state, never an authentication or authorization source.
// No new cross-tab listeners: snapshots are refreshed when React checks the store.
export function useBrowserStorage(key: string) {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(key), serverStorage);
}

export function useHydrated() {
  return useSyncExternalStore(subscribe, clientReady, serverReady);
}

export function useStoredUser() {
  const raw = useBrowserStorage('user');
  return useMemo((): BrowserUser | null => {
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const record = value as Record<string, unknown>;
    const string = (key: string) => typeof record[key] === 'string' ? record[key] as string : '';
    return {
      id: typeof record.id === 'number' || typeof record.id === 'string' ? record.id : '',
      name: string('name'), role: string('role'), email: string('email'),
      tc_no: string('tc_no'), city: string('city'), hospital: string('hospital'), brans: string('brans'),
    };
  }, [raw]);
}
