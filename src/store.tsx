import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { fetchCourse, fetchProgress, resetProgress } from "./api";
import type { Course } from "./types";

type Store = {
  course: Course | null;
  solved: Set<string>;
  error: string | null;
  markSolved: (exerciseId: string) => void;
  reset: () => Promise<void>;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [course, setCourse] = useState<Course | null>(null);
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchCourse(), fetchProgress()])
      .then(([nextCourse, progress]) => {
        if (cancelled) {
          return;
        }
        setCourse(nextCourse);
        setSolved(new Set(progress.entries.filter((entry) => entry.solved).map((entry) => entry.exerciseId)));
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : "Не удалось загрузить курс");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<Store>(
    () => ({
      course,
      solved,
      error,
      markSolved(exerciseId) {
        setSolved((current) => {
          if (current.has(exerciseId)) {
            return current;
          }
          const next = new Set(current);
          next.add(exerciseId);
          return next;
        });
      },
      async reset() {
        await resetProgress();
        setSolved(new Set());
      },
    }),
    [course, solved, error],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) {
    throw new Error("Хранилище курса не подключено");
  }
  return store;
}

export function lessonSolved(exerciseIds: string[], solved: Set<string>): boolean {
  return exerciseIds.length > 0 && exerciseIds.every((id) => solved.has(id));
}

export function countProgress(course: Course, solved: Set<string>): { done: number; total: number } {
  let total = 0;
  let done = 0;
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      total += lesson.exerciseIds.length;
      done += lesson.exerciseIds.filter((id) => solved.has(id)).length;
    }
  }
  return { done, total };
}
