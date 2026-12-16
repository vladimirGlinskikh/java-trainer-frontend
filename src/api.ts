import { t, type Locale } from "./i18n";
import { learnerId } from "./learner";
import type { Course, CourseCard, Lesson, Progress, SubmitResult } from "./types";

async function message(response: Response, locale: Locale): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string };
    if (body.message) {
      return body.message;
    }
  } catch {
    // The body was empty or not JSON.
  }
  return t(locale, "httpError", { status: response.status });
}

async function read<T>(response: Response, locale: Locale): Promise<T> {
  if (!response.ok) {
    throw new Error(await message(response, locale));
  }
  return response.json() as Promise<T>;
}

function headers(locale: Locale): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-Learner-Id": learnerId(),
    "Accept-Language": locale,
  };
}

export function fetchCatalog(locale: Locale): Promise<CourseCard[]> {
  return fetch("/api/courses", { headers: headers(locale) }).then((response) => read<CourseCard[]>(response, locale));
}

export function fetchCourse(id: string, locale: Locale): Promise<Course> {
  return fetch(`/api/courses/${id}`, { headers: headers(locale) }).then((response) => read<Course>(response, locale));
}

export function fetchLesson(id: string, locale: Locale): Promise<Lesson> {
  return fetch(`/api/lessons/${id}`, { headers: headers(locale) }).then((response) => read<Lesson>(response, locale));
}

export function fetchProgress(locale: Locale): Promise<Progress> {
  return fetch("/api/progress", { headers: headers(locale) }).then((response) => read<Progress>(response, locale));
}

export function submitAnswer(exerciseId: string, answer: unknown, locale: Locale): Promise<SubmitResult> {
  return fetch("/api/submissions", {
    method: "POST",
    headers: headers(locale),
    body: JSON.stringify({ exerciseId, answer }),
  }).then((response) => read<SubmitResult>(response, locale));
}

export async function resetCourseProgress(courseId: string, locale: Locale): Promise<void> {
  const response = await fetch(`/api/courses/${courseId}/progress`, { method: "DELETE", headers: headers(locale) });
  if (!response.ok) {
    throw new Error(await message(response, locale));
  }
}
