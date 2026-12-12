import { learnerId } from "./learner";
import type { Course, Lesson, Progress, SubmitResult } from "./types";

async function message(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string };
    if (body.message) {
      return body.message;
    }
  } catch {
    // The body was empty or not JSON.
  }
  return `Ошибка ${response.status}`;
}

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(await message(response));
  }
  return response.json() as Promise<T>;
}

function headers(): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-Learner-Id": learnerId(),
  };
}

export function fetchCourse(): Promise<Course> {
  return fetch("/api/course").then((response) => read<Course>(response));
}

export function fetchLesson(id: string): Promise<Lesson> {
  return fetch(`/api/lessons/${id}`, { headers: headers() }).then((response) => read<Lesson>(response));
}

export function fetchProgress(): Promise<Progress> {
  return fetch("/api/progress", { headers: headers() }).then((response) => read<Progress>(response));
}

export function submitAnswer(exerciseId: string, answer: unknown): Promise<SubmitResult> {
  return fetch("/api/submissions", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ exerciseId, answer }),
  }).then((response) => read<SubmitResult>(response));
}

export async function resetProgress(): Promise<void> {
  const response = await fetch("/api/progress", { method: "DELETE", headers: headers() });
  if (!response.ok) {
    throw new Error(await message(response));
  }
}
