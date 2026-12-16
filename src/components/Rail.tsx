import { NavLink } from "react-router-dom";
import { t, useLocale } from "../i18n";
import { lessonSolved, useStore } from "../store";

export function SolvedMark({ done }: { done: boolean }) {
  return (
    <span
      className={`d-inline-flex align-items-center justify-content-center flex-shrink-0 rounded-circle border ${
        done ? "text-bg-success border-success" : "bg-white text-secondary mark-open"
      }`}
      style={{ width: "1.35rem", height: "1.35rem", fontSize: "0.75rem" }}
      aria-hidden="true"
    >
      {done ? "✓" : ""}
    </span>
  );
}

export function Rail({ currentId, courseId }: { currentId?: string; courseId?: string }) {
  const { locale } = useLocale();
  const { outlines, solved } = useStore();
  const course = courseId ? outlines[courseId] : undefined;
  if (!course) {
    return null;
  }

  return (
    <nav className="card shadow-sm lesson-rail" aria-label={t(locale, "lessonsNav")}>
      <div className="card-body p-2">
        {course.modules.map((module) => (
          <section key={module.id} className="mb-2">
            <h2 className="px-2 pt-2 mb-1 text-uppercase text-secondary fw-semibold" style={{ fontSize: "0.8rem" }}>
              {module.title}
            </h2>
            <div className="list-group list-group-flush">
              {module.lessons.map((lesson) => {
                const complete = lessonSolved(lesson.exerciseIds, solved);
                const current = lesson.id === currentId;
                return (
                  <NavLink
                    key={lesson.id}
                    to={`/lessons/${lesson.id}`}
                    className={`list-group-item list-group-item-action d-flex align-items-center gap-2 border-0 rounded ${
                      current ? "active" : ""
                    }`}
                    aria-current={current ? "page" : undefined}
                  >
                    <SolvedMark done={complete} />
                    <span>{lesson.title}</span>
                  </NavLink>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </nav>
  );
}
