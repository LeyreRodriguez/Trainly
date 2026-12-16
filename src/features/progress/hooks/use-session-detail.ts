import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import type { CompletedSession } from '@/domain/progress';
import { getSessionById } from '@/lib/database/repositories/workout-session-repository';

export type SessionDetailState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'notFound' }
  | { status: 'ready'; session: CompletedSession };

/** One finished workout. Unfinished or discarded ones count as not found. */
export function useSessionDetail(sessionId: string) {
  const db = useSQLiteContext();
  const [state, setState] = useState<SessionDetailState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const session = await getSessionById(db, sessionId);
      setState(
        session?.status === 'completed' ? { status: 'ready', session } : { status: 'notFound' },
      );
    } catch (error: unknown) {
      console.error('Failed to load workout', error);
      setState({ status: 'error' });
    }
  }, [db, sessionId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { state, reload: load };
}
