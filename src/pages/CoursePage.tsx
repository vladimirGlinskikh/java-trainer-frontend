import { Link } from "react-router-dom";
import { SolvedMark } from "../components/Rail";
import { countProgress, lessonSolved, useStore } from "../store";

export function CoursePage() {
  const { course, solved, error, reset } = useStore();
  if (error) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4">
        <div className="alert alert-danger mb-0">{error}</div>
      </div>
    );
  }
  if (!course) {
    return (
      <div className="container-fluid px-3 px-lg-4 py-4">
        <div className="d-flex align-items-center gap-2 text-secondary">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
          Загружаем курс…
        </div>
      </div>
    );
  }

  const { done, total } = countProgress(course, solved);
  const next = firstOpenLesson(course, solved);
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div className="container-fluid px-3 px-lg-4 py-4">
      <section className="p-4 p-lg-5 mb-4 text-bg-primary rounded-4 shadow">
        <div className="row align-items-center g-4">
          <div className="col-lg-8">
            <p className="text-uppercase fw-semibold small opacity-75 mb-2">Курс</p>
            <h1 className="display-5 fw-bold mb-3">{course.title}</h1>
            <p className="lead mb-4">
              Короткий разбор и сразу задание. Свой код компилируется и запускается отдельно, с лимитом времени и без
              сети. Прогресс хранится на этом компьютере и привязан к браузеру.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-3">
              <Link className="btn btn-light btn-lg" to={`/lessons/${next}`}>
                {done === 0 ? "Начать с первой переменной" : done === total ? "Открыть первый урок" : "Продолжить"}
              </Link>
              {done > 0 && (
                <button
                  type="button"
                  className="btn btn-outline-light"
                  onClick={() => {
                    if (window.confirm("Сбросить прогресс в этом браузере?")) {
                      void reset();
                    }
                  }}
                >
                  Сбросить прогресс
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
              <p className="text-secondary mb-3">заданий решено</p>
              <div
                className="progress"
                role="progressbar"
                aria-valuenow={done}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-label="Прогресс курса"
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
                  <p className="text-primary text-uppercase fw-semibold small mb-2">Модуль {index + 1}</p>
                  <h2 className="h4 card-title">{module.title}</h2>
                  <p className="card-text text-secondary">{module.summary}</p>
                  <span className="badge text-bg-light border">
                    {solvedLessons} из {lessonCount} уроков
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

function firstOpenLesson(course: NonNullable<ReturnType<typeof useStore>["course"]>, solved: Set<string>): string {
  for (const module of course.modules) {
    for (const lesson of module.lessons) {
      if (!lessonSolved(lesson.exerciseIds, solved)) {
        return lesson.id;
      }
    }
  }
  return course.modules[0]?.lessons[0]?.id ?? "";
}
