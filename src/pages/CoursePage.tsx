import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SolvedMark } from "../components/Rail";
import { lessonCountLabel, t, useLocale } from "../i18n";
import { countProgress, lessonSolved, useStore } from "../store";
import type { Course } from "../types";

export function CoursePage() {
  const { courseId = "" } = useParams();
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
    return (
      <div className="container-fluid px-3 px-lg-4 py-4">
        <div className="alert alert-danger mb-0">{error}</div>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4">
        <div className="alert alert-danger mb-0">{loadError}</div>
      </div>
    );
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

  const { done, total } = countProgress(course, solved);
  const next = firstOpenLesson(course, solved);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const start =
    done === 0 ? (course.startLabel ?? t(locale, "openCourse")) : done === total ? t(locale, "openFirstLesson") : t(locale, "continueCourse");

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <p className="mb-3">
        <Link to="/" className="link-secondary text-decoration-none">
          ← {t(locale, "allCourses")}
        </Link>
      </p>
      <section className={`course-hero accent-${course.accent} p-4 p-lg-5 mb-4 rounded-4 shadow text-white`}>
        <div className="row align-items-center g-4">
          <div className="col-lg-8">
            <p className="text-uppercase fw-semibold small opacity-75 mb-2">{course.level}</p>
            <h1 className="display-5 fw-bold mb-3">{course.title}</h1>
            <p className="lead mb-2">{course.summary}</p>
            {course.follows && <p className="mb-4 opacity-75">{t(locale, "continues", { title: course.follows })}</p>}
            {!course.follows && <div className="mb-4" />}
            <div className="d-flex flex-wrap align-items-center gap-3">
              <Link className="btn btn-light btn-lg" to={`/lessons/${next}`}>
                {start}
              </Link>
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
            </div>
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
      <div className="row g-3">
        {course.modules.map((module, index) => {
          const lessonCount = module.lessons.length;
          const solvedLessons = module.lessons.filter((lesson) => lessonSolved(lesson.exerciseIds, solved)).length;
          return (
            <div key={module.id} className="col-12 col-md-6 col-xl-4">
              <article className="card h-100 shadow-sm">
                <div className="card-body">
                  <p className="text-primary text-uppercase fw-semibold small mb-2">{t(locale, "module", { n: index + 1 })}</p>
                  <h2 className="h4 card-title">{module.title}</h2>
                  <p className="card-text text-secondary">{module.summary}</p>
                  <span className="badge text-bg-light border">
                    {lessonCountLabel(locale, solvedLessons, lessonCount)}
                  </span>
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
    </div>
  );
}

function firstOpenLesson(course: Course, solved: Set<string>): string {
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      if (!lessonSolved(lesson.exerciseIds, solved)) {
        return lesson.id;
      }
    }
  }
  return course.modules[0]?.lessons[0]?.id ?? "";
}
