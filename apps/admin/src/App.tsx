import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import Layout from "./layout/Layout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import SpeciesListPage from "./pages/SpeciesListPage";
import SpeciesEditPage from "./pages/SpeciesEditPage";
import CartelListPage from "./pages/CartelListPage";
import CartelEditPage from "./pages/CartelEditPage";
import BackupPage from "./pages/BackupPage";
import QuizListPage from "./pages/QuizListPage";
import QuizEditPage from "./pages/QuizEditPage";

function Private({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-slate-500">Chargement…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AdminBackupGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <Private>
              <Layout />
            </Private>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="species" element={<SpeciesListPage />} />
          <Route path="species/new" element={<SpeciesEditPage />} />
          <Route path="species/:id" element={<SpeciesEditPage />} />
          <Route path="cartels" element={<CartelListPage />} />
          <Route path="cartels/new" element={<CartelEditPage />} />
          <Route path="cartels/:id" element={<CartelEditPage />} />
          <Route path="quizzes" element={<QuizListPage />} />
          <Route path="quizzes/:id" element={<QuizEditPage />} />
          <Route
            path="backup"
            element={
              <AdminBackupGate>
                <BackupPage />
              </AdminBackupGate>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
