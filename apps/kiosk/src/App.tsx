import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import HomePage from "./pages/HomePage";
import DetailPage from "./pages/DetailPage";
import QuizPage from "./pages/QuizPage";

export default function App() {
  useEffect(() => {
    const tryFs = () => {
      const el = document.documentElement;
      void el.requestFullscreen?.().catch(() => {});
    };
    const t = window.setTimeout(tryFs, 800);
    return () => clearTimeout(t);
  }, []);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/species/:id" element={<DetailPage />} />
      <Route path="/quiz" element={<QuizPage />} />
    </Routes>
  );
}
