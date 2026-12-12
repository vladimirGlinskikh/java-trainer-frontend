import { Link, Route, Routes } from "react-router-dom";
import { CoursePage } from "./pages/CoursePage";
import { LessonPage } from "./pages/LessonPage";
import { countProgress, useStore } from "./store";

export function App() {
  const { course, solved } = useStore();
  const progress = course ? countProgress(course, solved) : null;
  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <>
      <nav className="navbar sticky-top bg-white border-bottom shadow-sm">
        <div className="container-fluid px-3 px-lg-4">
          <Link to="/" className="navbar-brand fw-semibold mb-0">
            Тренажёр Java
          </Link>
          <span className="navbar-text d-none d-md-inline mx-2">{course?.title ?? "С нуля до ООП"}</span>
          {progress && (
            <div className="ms-auto d-flex align-items-center gap-2">
              <div className="progress" style={{ width: 120, height: 8 }} aria-hidden="true">
                <div className="progress-bar" style={{ width: `${percent}%` }} />
              </div>
              <span className="navbar-text small mb-0">
                {progress.done} / {progress.total}
              </span>
            </div>
          )}
        </div>
      </nav>
      <main className="pb-5">
        <Routes>
          <Route path="/" element={<CoursePage />} />
          <Route path="/lessons/:id" element={<LessonPage />} />
          <Route path="*" element={<CoursePage />} />
        </Routes>
      </main>
    </>
  );
}
