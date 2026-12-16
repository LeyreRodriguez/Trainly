import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { CompletedSession } from '@/domain/progress';
import { listCompletedSessions } from '@/lib/database/repositories/workout-session-repository';

export type CompletedSessionsState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; sessions: CompletedSession[] };

/** All finished workouts, newest first. Reloads every time the screen gets focus. */
export function useCompletedSessions() {
  const db = useSQLiteContext();
  const [state, setState] = useState<CompletedSessionsState>({ status: 'loading' });

  const load = useCallback(async () => {
    try {
      const sessions = await listCompletedSessions(db);
      setState({
        status: 'ready',
        sessions: sessions.filter(
          (session): session is CompletedSession => session.status === 'completed',
        ),
      });
    } catch (error: unknown) {
      console.error('Failed to load workout history', error);
      setState({ status: 'error' });
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { state, reload: load };
}
