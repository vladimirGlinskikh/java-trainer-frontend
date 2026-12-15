import { useEffect } from "react";
import { Link } from "react-router-dom";
import { countIds, useStore } from "../store";
import type { CourseCard } from "../types";

export function CatalogPage() {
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
          Загружаем курсы…
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4 py-lg-5">
      <header className="catalog-hero mb-4 mb-lg-5">
        <p className="text-uppercase fw-semibold small text-primary mb-2">Тренажёр Java</p>
        <h1 className="display-5 fw-bold mb-3">Короткий разбор и сразу задание</h1>
        <p className="lead text-secondary mb-0">
          Курсы идут друг за другом. Ответ проверяется сразу. Свой код компилируется отдельно, с лимитом времени и без
          сети. Прогресс хранится на этом компьютере и привязан к браузеру.
        </p>
      </header>
      <div className="row g-4">
        {catalog.map((course, index) => (
          <div key={course.id} className="col-12 col-lg-6">
            <CourseTile course={course} index={index} solved={solved} onOpen={() => setFocusCourseId(course.id)} />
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
  onOpen,
}: {
  course: CourseCard;
  index: number;
  solved: Set<string>;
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
          <span className="badge rounded-pill text-bg-light border">Курс {index + 1}</span>
          <span className="badge rounded-pill course-level">{course.level}</span>
        </div>
        <h2 className="h3 fw-bold mb-2">{course.title}</h2>
        <p className="text-secondary mb-3">{course.summary}</p>
        {course.follows && <p className="small text-secondary mb-3">Продолжает курс «{course.follows}»</p>}
        <p className="small mb-3">
          {course.moduleCount} {plural(course.moduleCount, "модуль", "модуля", "модулей")} · {course.lessonCount}{" "}
          {plural(course.lessonCount, "урок", "урока", "уроков")} · {course.exerciseCount}{" "}
          {plural(course.exerciseCount, "задание", "задания", "заданий")}
        </p>
        <div className="mt-auto">
          <div className="d-flex justify-content-between small text-secondary mb-1">
            <span>Решено</span>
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
            aria-label={`Прогресс курса ${course.title}`}
            style={{ height: 8 }}
          >
            <div className="progress-bar" style={{ width: `${percent}%` }} />
          </div>
          <Link className="btn btn-primary" to={`/courses/${course.id}`} onClick={onOpen}>
            {done === 0 ? "Открыть курс" : done === total ? "Посмотреть уроки" : "Продолжить"}
          </Link>
        </div>
      </div>
    </article>
  );
}

function plural(count: number, one: string, few: string, many: string): string {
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
