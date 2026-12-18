import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type Locale = "ru" | "en";

const STORAGE_KEY = "trainer-locale";

const ru = {
  appTitle: "Тренажёр Java",
  language: "Язык",
  loadingCourses: "Загружаем курсы…",
  loadingCourse: "Загружаем курс…",
  loadingLesson: "Открываем урок…",
  catalogKicker: "Тренажёр Java",
  catalogTitle: "Короткий разбор и сразу задание",
  catalogLead:
    "Курсы идут друг за другом. Ответ проверяется сразу. Свой код компилируется отдельно, с лимитом времени и без сети. Прогресс хранится на этом компьютере и привязан к браузеру.",
  courseNumber: "Курс {n}",
  continues: "Продолжает курс «{title}»",
  solvedLabel: "Решено",
  openCourse: "Открыть курс",
  reviewLessons: "Посмотреть уроки",
  continueCourse: "Продолжить",
  courseProgress: "Прогресс курса {title}",
  allCourses: "Все курсы",
  exercisesSolved: "заданий решено",
  courseProgressShort: "Прогресс курса",
  module: "Модуль {n}",
  lessonsProgress: "{done} из {total}",
  resetProgress: "Сбросить прогресс",
  resetConfirm: "Сбросить прогресс этого курса в этом браузере?",
  openFirstLesson: "Открыть первый урок",
  task: "Задание {n}",
  solvedBadge: "Решено",
  choices: "Варианты ответа",
  check: "Проверить",
  programOutput: "Вывод программы",
  outputPlaceholder: "Как println, каждая строка с новой строки",
  blank: "Пропуск {n}",
  restoreStarter: "Вернуть заготовку",
  codeHint: "Класс и сигнатуры методов оставьте как в заготовке. Ctrl+Enter тоже отправляет решение.",
  checking: "Проверяем…",
  checkCode: "Проверить код",
  checkFailed: "Не удалось проверить ответ",
  correct: "Верно",
  notYet: "Пока не так",
  explanation: "Пояснение",
  previousLesson: "Предыдущий урок",
  nextLesson: "Следующий урок",
  toContents: "К содержанию",
  lessonFailed: "Урок не загрузился",
  courseFailed: "Курс не загрузился",
  coursesFailed: "Не удалось загрузить курсы",
  httpError: "Ошибка {status}",
  storeMissing: "Хранилище курса не подключено",
  lessonsNav: "Уроки",
  groupPatterns: "{title} паттерны",
  emptyPatterns: "В этом разделе паттернов пока нет.",
  sectionMissing: "Такого раздела в курсе нет.",
  startSection: "Начать",
};

const en: typeof ru = {
  appTitle: "Java trainer",
  language: "Language",
  loadingCourses: "Loading courses…",
  loadingCourse: "Loading the course…",
  loadingLesson: "Opening the lesson…",
  catalogKicker: "Java trainer",
  catalogTitle: "A short explanation, then an exercise",
  catalogLead:
    "Courses follow one another. The answer is checked at once. Your code is compiled on its own, with a time limit and no network. Progress stays on this computer and is tied to the browser.",
  courseNumber: "Course {n}",
  continues: "Continues the course “{title}”",
  solvedLabel: "Solved",
  openCourse: "Open course",
  reviewLessons: "Review lessons",
  continueCourse: "Continue",
  courseProgress: "Progress of {title}",
  allCourses: "All courses",
  exercisesSolved: "exercises solved",
  courseProgressShort: "Course progress",
  module: "Module {n}",
  lessonsProgress: "{done} of {total}",
  resetProgress: "Reset progress",
  resetConfirm: "Reset this course’s progress in this browser?",
  openFirstLesson: "Open the first lesson",
  task: "Exercise {n}",
  solvedBadge: "Solved",
  choices: "Answer choices",
  check: "Check",
  programOutput: "Program output",
  outputPlaceholder: "As printed by println, one line per row",
  blank: "Blank {n}",
  restoreStarter: "Restore starter",
  codeHint: "Keep the class and method signatures as in the starter. Ctrl+Enter submits the solution too.",
  checking: "Checking…",
  checkCode: "Check code",
  checkFailed: "Could not check the answer",
  correct: "Correct",
  notYet: "Not yet",
  explanation: "Explanation",
  previousLesson: "Previous lesson",
  nextLesson: "Next lesson",
  toContents: "Back to contents",
  lessonFailed: "The lesson did not load",
  courseFailed: "The course did not load",
  coursesFailed: "Could not load the courses",
  httpError: "Error {status}",
  storeMissing: "Course store is not connected",
  lessonsNav: "Lessons",
  groupPatterns: "{title} patterns",
  emptyPatterns: "This section has no patterns yet.",
  sectionMissing: "That section is not in the course.",
  startSection: "Start",
};

type Key = keyof typeof ru;

type LocaleState = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleState | null>(null);

export function readStoredLocale(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === "en" || saved === "ru") {
    return saved;
  }
  return navigator.language.toLowerCase().startsWith("en") ? "en" : "ru";
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t(locale, "appTitle");
  }, [locale]);

  const value = useMemo<LocaleState>(
    () => ({
      locale,
      setLocale(next) {
        localStorage.setItem(STORAGE_KEY, next);
        setLocaleState(next);
      },
    }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleState {
  const value = useContext(LocaleContext);
  if (!value) {
    throw new Error(t("ru", "storeMissing"));
  }
  return value;
}

export function t(locale: Locale, key: Key, vars?: Record<string, string | number>): string {
  let text: string = (locale === "en" ? en : ru)[key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}

export function unit(locale: Locale, count: number, kind: "module" | "lesson" | "exercise" | "pattern"): string {
  if (locale === "en") {
    const forms = {
      module: ["module", "modules"],
      lesson: ["lesson", "lessons"],
      exercise: ["exercise", "exercises"],
      pattern: ["pattern", "patterns"],
    } as const;
    return count === 1 ? forms[kind][0] : forms[kind][1];
  }
  const forms = {
    module: ["модуль", "модуля", "модулей"],
    lesson: ["урок", "урока", "уроков"],
    exercise: ["задание", "задания", "заданий"],
    pattern: ["паттерн", "паттерна", "паттернов"],
  } as const;
  const [one, few, many] = forms[kind];
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return one;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few;
  }
  return many;
}

export function lessonCountLabel(locale: Locale, done: number, total: number): string {
  return `${t(locale, "lessonsProgress", { done, total })} ${unit(locale, total, "lesson")}`;
}

export function LanguageSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <div className="btn-group btn-group-sm" role="group" aria-label={t(locale, "language")}>
      <button
        type="button"
        className={`btn ${locale === "ru" ? "btn-primary" : "btn-outline-secondary"}`}
        aria-pressed={locale === "ru"}
        onClick={() => setLocale("ru")}
      >
        RU
      </button>
      <button
        type="button"
        className={`btn ${locale === "en" ? "btn-primary" : "btn-outline-secondary"}`}
        aria-pressed={locale === "en"}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
    </div>
  );
}
