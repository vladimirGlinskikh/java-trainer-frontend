import { useEffect } from "react";
import { Link } from "react-router-dom";
import { t, unit, useLocale, type Locale } from "../i18n";
import { countIds, useStore } from "../store";
import type { CourseCard } from "../types";

export function CatalogPage() {
  const { locale } = useLocale();
  const { catalog, solved, error, setFocusCourseId } = useStore();

  useEffect(() => {
    setFocusCourseId(null);
  }, [setFocusCourseId]);

  if (error) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger mb-0">{error}</div>
      </div>
    );
  }
  if (!catalog) {
    return (
      <div className="container py-5">
        <div className="d-flex align-items-center gap-2 text-secondary">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
          {t(locale, "loadingCourses")}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 py-lg-5">
      <header className="catalog-hero mb-4 mb-lg-5">
        <p className="text-uppercase fw-semibold small text-primary mb-2">{t(locale, "catalogKicker")}</p>
        <h1 className="display-5 fw-bold mb-3">{t(locale, "catalogTitle")}</h1>
        <p className="lead text-secondary mb-0">{t(locale, "catalogLead")}</p>
      </header>
      <div className="row g-4">
        {catalog.map((course, index) => (
          <div key={course.id} className="col-12 col-lg-6">
            <CourseTile
              course={course}
              index={index}
              solved={solved}
              locale={locale}
              onOpen={() => setFocusCourseId(course.id)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function CourseTile({
  course,
  index,
  solved,
  locale,
  onOpen,
}: {
  course: CourseCard;
  index: number;
  solved: Set<string>;
  locale: Locale;
  onOpen: () => void;
}) {
  const { done, total } = countIds(course.exerciseIds, solved);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const accent = `accent-${course.accent}`;

  return (
    <article className={`course-tile card h-100 border-0 shadow-sm ${accent}`}>
      <div className="course-tile-bar" />
      <div className="card-body p-4 d-flex flex-column">
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span className="badge rounded-pill text-bg-light border">{t(locale, "courseNumber", { n: index + 1 })}</span>
          <span className="badge rounded-pill course-level">{course.level}</span>
        </div>
        <h2 className="h3 fw-bold mb-2">{course.title}</h2>
        <p className="text-secondary mb-3">{course.summary}</p>
        {course.follows && <p className="small text-secondary mb-3">{t(locale, "continues", { title: course.follows })}</p>}
        <p className="small mb-3">
          {course.moduleCount} {unit(locale, course.moduleCount, "module")} · {course.lessonCount}{" "}
          {unit(locale, course.lessonCount, "lesson")} · {course.exerciseCount}{" "}
          {unit(locale, course.exerciseCount, "exercise")}
        </p>
        <div className="mt-auto">
          <div className="d-flex justify-content-between small text-secondary mb-1">
            <span>{t(locale, "solvedLabel")}</span>
            <span>
              {done} / {total}
            </span>
          </div>
          <div
            className="progress mb-3"
            role="progressbar"
            aria-valuenow={done}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-label={t(locale, "courseProgress", { title: course.title })}
            style={{ height: 8 }}
          >
            <div className="progress-bar" style={{ width: `${percent}%` }} />
          </div>
          <Link className="btn btn-primary" to={`/courses/${course.id}`} onClick={onOpen}>
            {done === 0 ? t(locale, "openCourse") : done === total ? t(locale, "reviewLessons") : t(locale, "continueCourse")}
          </Link>
        </div>
      </div>
    </article>
  );
}


