import type { ExerciseName } from './exercise';
import type { Id, IsoDateTime } from './ids';
import { startOfWeek } from './training-summary';
import {
  type CompletedDurationSet,
  type CompletedWorkoutSet,
  isDurationSet,
  isWeightSet,
  type SessionExercise,
  type WorkoutSession,
} from './workout-session';

export type CompletedSession = Extract<WorkoutSession, { status: 'completed' }>;

/** Completed working sets of an exercise (warm-ups never count for progress). */
function workingSets(exercise: SessionExercise): CompletedWorkoutSet[] {
  return exercise.sets.filter(
    (set): set is CompletedWorkoutSet => isWeightSet(set) && set.kind === 'working',
  );
}

/** Estimated one-rep max with the Epley formula. A single rep is its own max. */
export function estimatedOneRepMax(weightKg: number, reps: number): number {
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

export type SessionSummary = {
  durationSeconds: number;
  /** Sum of weight × reps of completed working sets. */
  volumeKg: number;
  completedSets: number;
  exercises: number;
};

export function summarizeSession(session: CompletedSession): SessionSummary {
  const sets = session.exercises.flatMap(workingSets);
  return {
    durationSeconds: Math.max(
      0,
      (Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 1000,
    ),
    volumeKg: sets.reduce((volume, set) => volume + set.weightKg * set.reps, 0),
    completedSets: session.exercises.reduce(
      (count, exercise) => count + exercise.sets.filter((set) => set.status === 'completed').length,
      0,
    ),
    exercises: session.exercises.length,
  };
}

export type OverallStats = {
  sessions: number;
  trainedSeconds: number;
  sessionsThisMonth: number;
};

export function overallStats(sessions: readonly CompletedSession[], now: Date): OverallStats {
  return {
    sessions: sessions.length,
    trainedSeconds: sessions.reduce(
      (total, session) => total + summarizeSession(session).durationSeconds,
      0,
    ),
    sessionsThisMonth: sessions.filter((session) => {
      const started = new Date(session.startedAt);
      return started.getFullYear() === now.getFullYear() && started.getMonth() === now.getMonth();
    }).length,
  };
}

export type WeeklyVolume = {
  /** Monday 00:00, local time. */
  weekStart: Date;
  volumeKg: number;
};

/** Working-set volume of each of the last `weeks` weeks (Monday-based), oldest first. */
export function weeklyVolume(
  sessions: readonly CompletedSession[],
  now: Date,
  weeks = 8,
): WeeklyVolume[] {
  const buckets = Array.from({ length: weeks }, (_, index) => {
    const weekStart = startOfWeek(now);
    weekStart.setDate(weekStart.getDate() - 7 * (weeks - 1 - index));
    return { weekStart, volumeKg: 0 };
  });
  const byTime = new Map(buckets.map((bucket) => [bucket.weekStart.getTime(), bucket]));
  for (const session of sessions) {
    const bucket = byTime.get(startOfWeek(new Date(session.startedAt)).getTime());
    if (bucket) {
      bucket.volumeKg += summarizeSession(session).volumeKg;
    }
  }
  return buckets;
}

export type TrainedExercise = {
  exerciseId: Id;
  exerciseName: ExerciseName;
  /** Sessions with at least one completed working set of this exercise. */
  sessions: number;
  lastTrainedAt: IsoDateTime;
};

/** Exercises with logged working sets, most recently trained first. */
export function trainedExercises(sessions: readonly CompletedSession[]): TrainedExercise[] {
  const byId = new Map<Id, TrainedExercise>();
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      if (workingSets(exercise).length === 0) {
        continue;
      }
      const current = byId.get(exercise.exerciseId);
      byId.set(exercise.exerciseId, {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.exerciseName,
        sessions: (current?.sessions ?? 0) + 1,
        lastTrainedAt:
          current && current.lastTrainedAt > session.startedAt
            ? current.lastTrainedAt
            : session.startedAt,
      });
    }
  }
  return [...byId.values()].sort((first, second) =>
    second.lastTrainedAt.localeCompare(first.lastTrainedAt),
  );
}

export type BestSet = {
  sessionId: Id;
  date: IsoDateTime;
  weightKg: number;
  reps: number;
  estimatedOneRepMaxKg: number;
};

export type ExerciseProgress = {
  /** Best estimated 1RM of each session, oldest first. */
  points: { date: IsoDateTime; estimatedOneRepMaxKg: number }[];
  bestWeightKg: number;
  bestEstimatedOneRepMaxKg: number;
  totalVolumeKg: number;
  /** The best set of each session, best first. */
  bestSets: BestSet[];
};

export function exerciseProgress(
  sessions: readonly CompletedSession[],
  exerciseId: Id,
  bestSetsLimit = 5,
): ExerciseProgress {
  const sessionBests: BestSet[] = [];
  let bestWeightKg = 0;
  let totalVolumeKg = 0;

  for (const session of sessions) {
    const sets = session.exercises
      .filter((exercise) => exercise.exerciseId === exerciseId)
      .flatMap(workingSets);
    if (sets.length === 0) {
      continue;
    }
    let best: BestSet | null = null;
    for (const set of sets) {
      bestWeightKg = Math.max(bestWeightKg, set.weightKg);
      totalVolumeKg += set.weightKg * set.reps;
      const estimate = estimatedOneRepMax(set.weightKg, set.reps);
      if (!best || estimate > best.estimatedOneRepMaxKg) {
        best = {
          sessionId: session.id,
          date: session.startedAt,
          weightKg: set.weightKg,
          reps: set.reps,
          estimatedOneRepMaxKg: estimate,
        };
      }
    }
    if (best) {
      sessionBests.push(best);
    }
  }

  const chronological = [...sessionBests].sort((first, second) =>
    first.date.localeCompare(second.date),
  );
  return {
    points: chronological.map(({ date, estimatedOneRepMaxKg }) => ({
      date,
      estimatedOneRepMaxKg,
    })),
    bestWeightKg,
    bestEstimatedOneRepMaxKg: Math.max(0, ...sessionBests.map((set) => set.estimatedOneRepMaxKg)),
    totalVolumeKg,
    bestSets: [...sessionBests]
      .sort((first, second) => second.estimatedOneRepMaxKg - first.estimatedOneRepMaxKg)
      .slice(0, bestSetsLimit),
  };
}

/** Completed cardio sets of an exercise. */
function cardioSets(exercise: SessionExercise): CompletedDurationSet[] {
  return exercise.sets.filter(isDurationSet);
}

export type WeeklyCardio = { weekStart: Date; minutes: number };

/** Cardio minutes of each of the last `weeks` weeks (Monday to Sunday), oldest first. */
export function weeklyCardioMinutes(
  sessions: readonly CompletedSession[],
  now: Date,
  weeks = 8,
): WeeklyCardio[] {
  const currentWeek = startOfWeek(now);
  const buckets = Array.from({ length: weeks }, (_, index) => {
    const weekStart = new Date(currentWeek);
    weekStart.setDate(weekStart.getDate() - (weeks - 1 - index) * 7);
    return { weekStart, minutes: 0 };
  });
  for (const session of sessions) {
    const week = startOfWeek(new Date(session.startedAt)).getTime();
    const bucket = buckets.find((candidate) => candidate.weekStart.getTime() === week);
    if (bucket) {
      const seconds = session.exercises
        .flatMap(cardioSets)
        .reduce((total, set) => total + set.durationSeconds, 0);
      bucket.minutes += Math.round(seconds / 60);
    }
  }
  return buckets;
}

/** Cardio exercises you've logged, most recently trained first. */
export function trainedCardioExercises(sessions: readonly CompletedSession[]): TrainedExercise[] {
  const byId = new Map<Id, TrainedExercise>();
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      if (cardioSets(exercise).length === 0) {
        continue;
      }
      const current = byId.get(exercise.exerciseId);
      byId.set(exercise.exerciseId, {
        exerciseId: exercise.exerciseId,
        exerciseName: exercise.exerciseName,
        sessions: (current?.sessions ?? 0) + 1,
        lastTrainedAt:
          current && current.lastTrainedAt > session.startedAt
            ? current.lastTrainedAt
            : session.startedAt,
      });
    }
  }
  return [...byId.values()].sort((first, second) =>
    second.lastTrainedAt.localeCompare(first.lastTrainedAt),
  );
}

export type CardioProgress = {
  /** Minutes of this exercise in each workout, oldest first. */
  points: { date: IsoDateTime; minutes: number }[];
  totalMinutes: number;
  longest: { minutes: number; date: IsoDateTime } | null;
};

export function cardioProgress(
  sessions: readonly CompletedSession[],
  exerciseId: Id,
): CardioProgress {
  const points = [...sessions]
    .sort((first, second) => first.startedAt.localeCompare(second.startedAt))
    .flatMap((session) => {
      const seconds = session.exercises
        .filter((exercise) => exercise.exerciseId === exerciseId)
        .flatMap(cardioSets)
        .reduce((total, set) => total + set.durationSeconds, 0);
      return seconds > 0 ? [{ date: session.startedAt, minutes: Math.round(seconds / 60) }] : [];
    });
  const longest = points.reduce<CardioProgress['longest']>(
    (best, point) => (best && best.minutes >= point.minutes ? best : point),
    null,
  );
  return {
    points,
    totalMinutes: points.reduce((total, point) => total + point.minutes, 0),
    longest,
  };
}
