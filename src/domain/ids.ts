import { randomUUID } from 'expo-crypto';

export type Id = string;
/** UTC date-time in ISO 8601 format, e.g. "2026-12-11T17:55:12.000Z". */
export type IsoDateTime = string;

export function createId(): Id {
  return randomUUID();
}

export function nowIso(): IsoDateTime {
  return new Date().toISOString();
}
