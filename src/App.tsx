import { Link, Route, Routes } from "react-router-dom";
import { LanguageSwitch, t, useLocale } from "./i18n";
import { CatalogPage } from "./pages/CatalogPage";
import { CoursePage } from "./pages/CoursePage";
import { LessonPage } from "./pages/LessonPage";
import { countIds, countProgress, useStore } from "./store";

export function App() {
  const { locale } = useLocale();
  const { catalog, outlines, solved, focusCourseId } = useStore();
  const card = catalog?.find((course) => course.id === focusCourseId) ?? null;
  const outline = focusCourseId ? outlines[focusCourseId] : null;
  const progress = card
    ? countIds(card.exerciseIds, solved)
    : outline
      ? countProgress(outline, solved)
      : null;
  const title = card?.title ?? outline?.title;
  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <>
      <nav className="navbar sticky-top bg-white border-bottom shadow-sm">
        <div className="container-fluid px-3 px-lg-4">
          <Link to="/" className="navbar-brand fw-semibold mb-0">
            {t(locale, "appTitle")}
          </Link>
          {title && <span className="navbar-text d-none d-md-inline mx-2">{title}</span>}
          <div className="ms-auto d-flex align-items-center gap-3">
            <LanguageSwitch />
            {progress && (
              <div className="d-flex align-items-center gap-2">
                <div className="progress" style={{ width: 120, height: 8 }} aria-hidden="true">
                  <div className="progress-bar" style={{ width: `${percent}%` }} />
                </div>
                <span className="navbar-text small mb-0">
                  {progress.done} / {progress.total}
                </span>
              </div>
            )}
          </div>
        </div>
      </nav>
      <main className="pb-5">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/courses/:courseId" element={<CoursePage />} />
          <Route path="/courses/:courseId/groups/:groupId" element={<CoursePage />} />
          <Route path="/courses/:courseId/groups/:groupId/patterns/:patternId" element={<CoursePage />} />
          <Route path="/lessons/:id" element={<LessonPage />} />
          <Route path="*" element={<CatalogPage />} />
        </Routes>
      </main>
    </>
  );
}
