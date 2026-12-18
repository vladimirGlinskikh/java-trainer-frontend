import { useEffect, useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { SolvedMark } from "../components/Rail";
import { lessonCountLabel, t, unit, useLocale } from "../i18n";
import { countIds, countProgress, lessonSolved, useStore } from "../store";
import type { Course, Module, Pattern, PatternGroup } from "../types";

export function CoursePage() {
  const { courseId = "", groupId, patternId } = useParams();
  const { locale } = useLocale();
  const { outlines, solved, error, loadCourse, resetCourse, setFocusCourseId } = useStore();
  const course = outlines[courseId] ?? null;
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setFocusCourseId(courseId);
    setLoadError(null);
    if (!courseId) {
      return;
    }
    void loadCourse(courseId).catch((reason: unknown) => {
      setLoadError(reason instanceof Error ? reason.message : t(locale, "courseFailed"));
    });
  }, [courseId, loadCourse, locale, setFocusCourseId]);

  if (error) {
    return <PageAlert>{error}</PageAlert>;
  }
  if (loadError) {
    return <PageAlert>{loadError}</PageAlert>;
  }
  if (!course) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4">
        <div className="d-flex align-items-center gap-2 text-secondary">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
          {t(locale, "loadingCourse")}
        </div>
      </div>
    );
  }

  const grouped = course.groups && course.groups.length > 0;
  if (grouped && (groupId || patternId)) {
    const group = course.groups?.find((item) => item.id === groupId);
    const pattern = group?.patterns.find((item) => item.id === patternId);
    if (!group || (patternId && !pattern)) {
      return (
        <div className="container-fluid px-3 px-lg-4 py-4">
          <BackLink to={`/courses/${course.id}`}>{course.title}</BackLink>
          <div className="alert alert-warning mb-0">{t(locale, "sectionMissing")}</div>
        </div>
      );
    }
    if (pattern && group) {
      return <PatternCourse course={course} group={group} pattern={pattern} solved={solved} />;
    }
    return <GroupPatterns course={course} group={group} solved={solved} />;
  }

  return <CourseHome course={course} solved={solved} resetCourse={resetCourse} />;
}

function CourseHome({
  course,
  solved,
  resetCourse,
}: {
  course: Course;
  solved: Set<string>;
  resetCourse: (courseId: string) => Promise<void>;
}) {
  const { locale } = useLocale();
  const grouped = Boolean(course.groups && course.groups.length > 0);
  const { done, total } = countProgress(course, solved);
  const next = firstOpen(course.modules, solved);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const start =
    done === 0 ? (course.startLabel ?? t(locale, "openCourse")) : done === total ? t(locale, "openFirstLesson") : t(locale, "continueCourse");

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <BackLink to="/">{t(locale, "allCourses")}</BackLink>
      <Hero
        accent={course.accent}
        kicker={course.level}
        title={course.title}
        summary={course.summary}
        follows={course.follows}
        done={done}
        total={total}
        percent={percent}
      >
        {!grouped && (
          <Link className="btn btn-light btn-lg" to={`/lessons/${next}`}>
            {start}
          </Link>
        )}
        {grouped && done > 0 && done < total && (
          <Link className="btn btn-light btn-lg" to={`/lessons/${next}`}>
            {t(locale, "continueCourse")}
          </Link>
        )}
        {done > 0 && (
          <button
            type="button"
            className="btn btn-outline-light"
            onClick={() => {
              if (window.confirm(t(locale, "resetConfirm"))) {
                void resetCourse(course.id);
              }
            }}
          >
            {t(locale, "resetProgress")}
          </button>
        )}
      </Hero>
      {grouped ? (
        <div className="row g-4">
          {course.groups?.map((group) => (
            <div key={group.id} className="col-12 col-lg-4">
              <OutlineBox
                to={`/courses/${course.id}/groups/${group.id}`}
                accent={course.accent}
                title={t(locale, "groupPatterns", { title: group.title })}
                summary={group.summary}
                meta={groupMeta(locale, group)}
                solved={solved}
                exerciseIds={exerciseIds(group.patterns.flatMap((pattern) => pattern.modules))}
              />
            </div>
          ))}
        </div>
      ) : (
        <ModuleGrid modules={course.modules} solved={solved} />
      )}
    </div>
  );
}

function GroupPatterns({ course, group, solved }: { course: Course; group: PatternGroup; solved: Set<string> }) {
  const { locale } = useLocale();
  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <BackLink to={`/courses/${course.id}`}>{course.title}</BackLink>
      <header className="mb-4">
        <h1 className="display-6 fw-bold mb-2">{t(locale, "groupPatterns", { title: group.title })}</h1>
        {group.summary && <p className="lead text-secondary mb-0">{group.summary}</p>}
      </header>
      {group.patterns.length === 0 ? (
        <p className="text-secondary mb-0">{t(locale, "emptyPatterns")}</p>
      ) : (
        <div className="row g-4">
          {group.patterns.map((pattern) => (
            <div key={pattern.id} className="col-12 col-md-6 col-xl-4">
              <OutlineBox
                to={`/courses/${course.id}/groups/${group.id}/patterns/${pattern.id}`}
                accent={course.accent}
                title={pattern.title}
                summary={pattern.summary}
                meta={patternMeta(locale, pattern)}
                solved={solved}
                exerciseIds={exerciseIds(pattern.modules)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PatternCourse({
  course,
  group,
  pattern,
  solved,
}: {
  course: Course;
  group: PatternGroup;
  pattern: Pattern;
  solved: Set<string>;
}) {
  const { locale } = useLocale();
  const ids = exerciseIds(pattern.modules);
  const { done, total } = countIds(ids, solved);
  const next = firstOpen(pattern.modules, solved);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const start = done === 0 ? t(locale, "startSection") : done === total ? t(locale, "openFirstLesson") : t(locale, "continueCourse");

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <BackLink to={`/courses/${course.id}/groups/${group.id}`}>
        {t(locale, "groupPatterns", { title: group.title })}
      </BackLink>
      <Hero
        accent={course.accent}
        kicker={t(locale, "groupPatterns", { title: group.title })}
        title={pattern.title}
        summary={pattern.summary}
        done={done}
        total={total}
        percent={percent}
      >
        <Link className="btn btn-light btn-lg" to={`/lessons/${next}`}>
          {start}
        </Link>
      </Hero>
      <ModuleGrid modules={pattern.modules} solved={solved} />
    </div>
  );
}

function Hero({
  accent,
  kicker,
  title,
  summary,
  follows,
  done,
  total,
  percent,
  children,
}: {
  accent: string;
  kicker: string;
  title: string;
  summary: string;
  follows?: string;
  done: number;
  total: number;
  percent: number;
  children?: ReactNode;
}) {
  const { locale } = useLocale();
  return (
    <section className={`course-hero accent-${accent} p-4 p-lg-5 mb-4 rounded-4 shadow text-white`}>
      <div className="row align-items-center g-4">
        <div className="col-lg-8">
          <p className="text-uppercase fw-semibold small opacity-75 mb-2">{kicker}</p>
          <h1 className="display-5 fw-bold mb-3">{title}</h1>
          <p className="lead mb-2">{summary}</p>
          {follows && <p className="mb-4 opacity-75">{t(locale, "continues", { title: follows })}</p>}
          {!follows && <div className="mb-4" />}
          {children && <div className="d-flex flex-wrap align-items-center gap-3">{children}</div>}
        </div>
        <div className="col-lg-4">
          <div className="bg-white text-dark rounded-4 p-4">
            <div className="display-6 fw-bold mb-1">
              {done}
              <span className="fs-4 text-secondary"> / {total}</span>
            </div>
            <p className="text-secondary mb-3">{t(locale, "exercisesSolved")}</p>
            <div
              className="progress"
              role="progressbar"
              aria-valuenow={done}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-label={t(locale, "courseProgressShort")}
              style={{ height: 10 }}
            >
              <div className="progress-bar" style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function OutlineBox({
  to,
  accent,
  title,
  summary,
  meta,
  solved,
  exerciseIds: ids,
}: {
  to: string;
  accent: string;
  title: string;
  summary: string;
  meta: string;
  solved: Set<string>;
  exerciseIds: string[];
}) {
  const { locale } = useLocale();
  const { done, total } = countIds(ids, solved);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <Link to={to} className={`course-tile card h-100 border-0 shadow-sm text-decoration-none text-reset accent-${accent}`}>
      <div className="course-tile-bar" />
      <div className="card-body p-4 d-flex flex-column">
        <h2 className="h3 fw-bold mb-2">{title}</h2>
        <p className="text-secondary mb-3">{summary}</p>
        <p className="small mb-3">{meta}</p>
        {total > 0 && (
          <div className="mt-auto">
            <div className="d-flex justify-content-between small text-secondary mb-1">
              <span>{t(locale, "solvedLabel")}</span>
              <span>
                {done} / {total}
              </span>
            </div>
            <div className="progress" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total} style={{ height: 8 }}>
              <div className="progress-bar" style={{ width: `${percent}%` }} />
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}

function ModuleGrid({ modules, solved }: { modules: Module[]; solved: Set<string> }) {
  const { locale } = useLocale();
  return (
    <div className="row g-3">
      {modules.map((module, index) => {
        const lessonCount = module.lessons.length;
        const solvedLessons = module.lessons.filter((lesson) => lessonSolved(lesson.exerciseIds, solved)).length;
        return (
          <div key={module.id} className="col-12 col-md-6 col-xl-4">
            <article className="card h-100 shadow-sm">
              <div className="card-body">
                <p className="text-primary text-uppercase fw-semibold small mb-2">{t(locale, "module", { n: index + 1 })}</p>
                <h2 className="h5 card-title">{module.title}</h2>
                <p className="card-text text-secondary">{module.summary}</p>
                <span className="badge text-bg-light border">{lessonCountLabel(locale, solvedLessons, lessonCount)}</span>
              </div>
              <div className="list-group list-group-flush border-top">
                {module.lessons.map((lesson) => {
                  const complete = lessonSolved(lesson.exerciseIds, solved);
                  return (
                    <Link
                      key={lesson.id}
                      to={`/lessons/${lesson.id}`}
                      className="list-group-item list-group-item-action d-flex align-items-center gap-2"
                    >
                      <SolvedMark done={complete} />
                      {lesson.title}
                    </Link>
                  );
                })}
              </div>
            </article>
          </div>
        );
      })}
    </div>
  );
}

function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <p className="mb-3">
      <Link to={to} className="link-secondary text-decoration-none">
        ← {children}
      </Link>
    </p>
  );
}

function PageAlert({ children }: { children: ReactNode }) {
  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="alert alert-danger mb-0">{children}</div>
    </div>
  );
}

function groupMeta(locale: ReturnType<typeof useLocale>["locale"], group: PatternGroup): string {
  const patterns = group.patterns.length;
  const modules = group.patterns.reduce((sum, pattern) => sum + pattern.modules.length, 0);
  const lessons = group.patterns.reduce(
    (sum, pattern) => sum + pattern.modules.reduce((inner, module) => inner + module.lessons.length, 0),
    0,
  );
  if (patterns === 0) {
    return t(locale, "emptyPatterns");
  }
  return `${patterns} ${unit(locale, patterns, "pattern")} · ${modules} ${unit(locale, modules, "module")} · ${lessons} ${unit(locale, lessons, "lesson")}`;
}

function patternMeta(locale: ReturnType<typeof useLocale>["locale"], pattern: Pattern): string {
  const modules = pattern.modules.length;
  const lessons = pattern.modules.reduce((sum, module) => sum + module.lessons.length, 0);
  return `${modules} ${unit(locale, modules, "module")} · ${lessons} ${unit(locale, lessons, "lesson")}`;
}

function exerciseIds(modules: Module[]): string[] {
  return modules.flatMap((module) => module.lessons.flatMap((lesson) => lesson.exerciseIds));
}

function firstOpen(modules: Module[], solved: Set<string>): string {
  for (const module of modules) {
    for (const lesson of module.lessons) {
      if (!lessonSolved(lesson.exerciseIds, solved)) {
        return lesson.id;
      }
    }
  }
  return modules[0]?.lessons[0]?.id ?? "";
}
