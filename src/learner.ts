const KEY = "jt-learner";

export function learnerId(): string {
  const existing = localStorage.getItem(KEY);
  if (existing) {
    return existing;
  }
  const created = crypto.randomUUID();
  localStorage.setItem(KEY, created);
  return created;
}
