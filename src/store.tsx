import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { fetchCatalog, fetchCourse, fetchProgress, resetCourseProgress } from "./api";
import { t, useLocale } from "./i18n";
import type { Course, CourseCard } from "./types";

type Store = {
  catalog: CourseCard[] | null;
  outlines: Record<string, Course>;
  solved: Set<string>;
  error: string | null;
  focusCourseId: string | null;
  setFocusCourseId: (courseId: string | null) => void;
  loadCourse: (courseId: string) => Promise<void>;
  markSolved: (exerciseId: string) => void;
  resetCourse: (courseId: string) => Promise<void>;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { locale } = useLocale();
  const [catalog, setCatalog] = useState<CourseCard[] | null>(null);
  const [outlines, setOutlines] = useState<Record<string, Course>>({});
  const [solved, setSolved] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [focusCourseId, setFocusCourseId] = useState<string | null>(null);
  const pending = useRef(new Map<string, Promise<void>>());
  const outlinesRef = useRef(outlines);
  const localeRef = useRef(locale);
  outlinesRef.current = outlines;
  localeRef.current = locale;

  useEffect(() => {
    let cancelled = false;
    outlinesRef.current = {};
    pending.current.clear();
    setOutlines({});
    setCatalog(null);
    setError(null);
    Promise.all([fetchCatalog(locale), fetchProgress(locale)])
      .then(([nextCatalog, progress]) => {
        if (cancelled) {
          return;
        }
        setCatalog(nextCatalog);
        setSolved(new Set(progress.entries.filter((entry) => entry.solved).map((entry) => entry.exerciseId)));
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : t(locale, "coursesFailed"));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const value = useMemo<Store>(
    () => ({
      catalog,
      outlines,
      solved,
      error,
      focusCourseId,
      setFocusCourseId,
      loadCourse(courseId) {
        if (outlinesRef.current[courseId]) {
          return Promise.resolve();
        }
        const existing = pending.current.get(courseId);
        if (existing) {
          return existing;
        }
        const requested = locale;
        const task = fetchCourse(courseId, requested)
          .then((course) => {
            if (localeRef.current !== requested) {
              return;
            }
            setOutlines((current) => ({ ...current, [course.id]: course }));
          })
          .finally(() => {
            pending.current.delete(courseId);
          });
        pending.current.set(courseId, task);
        return task;
      },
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
      async resetCourse(courseId) {
        await resetCourseProgress(courseId, locale);
        const ids = new Set<string>();
        const card = catalog?.find((item) => item.id === courseId);
        card?.exerciseIds.forEach((id) => ids.add(id));
        outlinesRef.current[courseId]?.modules.forEach((module) => {
          module.lessons.forEach((lesson) => lesson.exerciseIds.forEach((id) => ids.add(id)));
        });
        setSolved((current) => {
          const next = new Set(current);
          ids.forEach((id) => next.delete(id));
          return next;
        });
      },
    }),
    [catalog, outlines, solved, error, focusCourseId, locale],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) {
    throw new Error(t("ru", "storeMissing"));
  }
  return store;
}

export function lessonSolved(exerciseIds: string[], solved: Set<string>): boolean {
  return exerciseIds.length > 0 && exerciseIds.every((id) => solved.has(id));
}

export function countIds(exerciseIds: string[], solved: Set<string>): { done: number; total: number } {
  const done = exerciseIds.filter((id) => solved.has(id)).length;
  return { done, total: exerciseIds.length };
}

export function countProgress(course: Course, solved: Set<string>): { done: number; total: number } {
  const ids: string[] = [];
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      ids.push(...lesson.exerciseIds);
    }
  }
  return countIds(ids, solved);
}

export function courseByLesson(outlines: Record<string, Course>, lessonId: string): Course | null {
  for (const course of Object.values(outlines)) {
    for (const module of course.modules) {
      if (module.lessons.some((lesson) => lesson.id === lessonId)) {
        return course;
      }
    }
  }
  return null;
}
