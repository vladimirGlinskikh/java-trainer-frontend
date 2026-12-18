import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchLesson } from "../api";
import { t, useLocale } from "../i18n";
import { ExerciseCard } from "../components/Tasks";
import { MarkdownView } from "../components/MarkdownView";
import { Rail } from "../components/Rail";
import { useStore } from "../store";
import type { Lesson } from "../types";

export function LessonPage() {
  const { id = "" } = useParams();
  const { locale } = useLocale();
  const { markSolved, loadCourse, setFocusCourseId } = useStore();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [id, lesson]);

  useEffect(() => {
    let cancelled = false;
    setLesson(null);
    setError(null);
    fetchLesson(id, locale)
      .then((next) => {
        if (!cancelled) {
          setLesson(next);
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : t(locale, "lessonFailed"));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [id, locale]);

  useEffect(() => {
    if (!lesson) {
      return;
    }
    setFocusCourseId(lesson.courseId);
    void loadCourse(lesson.courseId);
  }, [lesson, loadCourse, setFocusCourseId]);

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <div className="row g-4">
        <div className="col-lg-3 col-xl-2">
          <Rail currentId={id} courseId={lesson?.courseId} />
        </div>
        <div className="col-lg-9 col-xl-10">
          {error && <div className="alert alert-danger">{error}</div>}
          {!error && !lesson && (
            <div className="d-flex align-items-center gap-2 text-secondary">
              <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
              {t(locale, "loadingLesson")}
            </div>
          )}
          {lesson && (
            <article>
              <p className="text-primary text-uppercase fw-semibold small mb-2">
                <Link to={`/courses/${lesson.courseId}`} className="link-primary text-decoration-none">
                  {lesson.courseTitle}
                </Link>
                {lesson.groupId && lesson.groupTitle && (
                  <span className="text-secondary">
                    {" · "}
                    <Link
                      to={`/courses/${lesson.courseId}/groups/${lesson.groupId}`}
                      className="link-secondary text-decoration-none"
                    >
                      {t(locale, "groupPatterns", { title: lesson.groupTitle })}
                    </Link>
                  </span>
                )}
                {lesson.groupId && lesson.patternId && lesson.patternTitle && (
                  <span className="text-secondary">
                    {" · "}
                    <Link
                      to={`/courses/${lesson.courseId}/groups/${lesson.groupId}/patterns/${lesson.patternId}`}
                      className="link-secondary text-decoration-none"
                    >
                      {lesson.patternTitle}
                    </Link>
                  </span>
                )}
                <span className="text-secondary"> · {lesson.moduleTitle}</span>
              </p>
              <h1 className="display-6 fw-bold mb-3">{lesson.title}</h1>
              <div className="mb-4">
                <MarkdownView text={lesson.theory} />
              </div>
              <div className="d-grid gap-3">
                {lesson.exercises.map((exercise, index) => (
                  <ExerciseCard
                    key={exercise.id}
                    exercise={exercise}
                    index={index + 1}
                    onSolved={markSolved}
                  />
                ))}
              </div>
              <nav className="d-flex justify-content-between gap-3 mt-4">
                {lesson.previousLessonId ? (
                  <Link className="btn btn-outline-primary" to={`/lessons/${lesson.previousLessonId}`}>
                    {t(locale, "previousLesson")}
                  </Link>
                ) : (
                  <span />
                )}
                {lesson.nextLessonId ? (
                  <Link className="btn btn-primary" to={`/lessons/${lesson.nextLessonId}`}>
                    {t(locale, "nextLesson")}
                  </Link>
                ) : (
                  <Link
                    className="btn btn-outline-secondary"
                    to={
                      lesson.groupId && lesson.patternId
                        ? `/courses/${lesson.courseId}/groups/${lesson.groupId}/patterns/${lesson.patternId}`
                        : `/courses/${lesson.courseId}`
                    }
                  >
                    {t(locale, "toContents")}
                  </Link>
                )}
              </nav>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
