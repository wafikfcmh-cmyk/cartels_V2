import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function LoginPage() {
  const { user, login, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  if (loading) return <div className="p-8 text-center text-slate-500">Chargement…</div>;
  if (user) return <Navigate to="/" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    try {
      await login(email, password);
    } catch {
      setErr("Identifiants incorrects.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg border border-slate-200"
      >
        <h1 className="text-2xl font-semibold text-slate-900 mb-1">Administration</h1>
        <p className="text-sm text-slate-500 mb-6">Cartels — connexion sécurisée</p>
        {err && <p className="text-sm text-red-600 mb-4">{err}</p>}
        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2 mb-4"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />
        <label className="block text-sm font-medium text-slate-700 mb-1">Mot de passe</label>
        <input
          className="w-full rounded-lg border border-slate-300 px-3 py-2 mb-6"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        <button
          type="submit"
          className="w-full rounded-lg bg-teal-700 text-white py-2.5 font-medium hover:bg-teal-800"
        >
          Se connecter
        </button>
      </form>
    </div>
  );
}
