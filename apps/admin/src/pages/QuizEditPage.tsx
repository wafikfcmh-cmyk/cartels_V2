import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import { api, type Cartel, type I18n, type Quiz, type QuizQuestion, type QuizSettings } from "../api/client";

const emptyI18n = (): I18n => ({ fr: "", en: "", ar: "" });

function updateI18n(cur: I18n | undefined, lang: keyof I18n, v: string): I18n {
  return { ...emptyI18n(), ...cur, [lang]: v };
}

export default function QuizEditPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const isNew = id === "new";

  const [cartels, setCartels] = useState<Cartel[]>([]);
  const [cartelId, setCartelId] = useState("");
  const [title, setTitle] = useState<I18n>(emptyI18n());
  const [active, setActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [settings, setSettings] = useState<QuizSettings>({
    soundsEnabled: true,
    animationsEnabled: true,
    pointsPerQuestion: 1,
    messages: {
      perfect: emptyI18n(),
      good: emptyI18n(),
      retry: emptyI18n(),
    },
  });
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void api.get<{ items: Cartel[] }>("/api/cartels", { params: { limit: 500 } }).then(({ data }) => {
      setCartels(data.items);
      if (isNew && data.items[0]) {
        setCartelId((prev) => prev || data.items[0]!._id);
      }
    });
  }, [isNew]);

  useEffect(() => {
    if (isNew || !id) return;
    void (async () => {
      try {
        const { data } = await api.get<Quiz & { questions: QuizQuestion[] }>(`/api/quizzes/${id}`);
        setCartelId(typeof data.cartelId === "string" ? data.cartelId : data.cartelId._id);
        setTitle(data.title ?? emptyI18n());
        setActive(data.active);
        setSortOrder(data.sortOrder ?? 0);
        const s = data.settings ?? {};
        setSettings({
          soundsEnabled: s.soundsEnabled !== false,
          animationsEnabled: s.animationsEnabled !== false,
          pointsPerQuestion: typeof s.pointsPerQuestion === "number" ? s.pointsPerQuestion : 1,
          messages: {
            perfect: { ...emptyI18n(), ...s.messages?.perfect },
            good: { ...emptyI18n(), ...s.messages?.good },
            retry: { ...emptyI18n(), ...s.messages?.retry },
          },
        });
        setQuestions([...(data.questions ?? [])].sort((a, b) => a.order - b.order));
      } catch {
        await Swal.fire({ icon: "error", title: "Quiz introuvable" });
        nav("/quizzes");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isNew, nav]);

  const saveQuizMeta = async () => {
    if (!cartelId) {
      await Swal.fire({ icon: "warning", title: "Cartel requis" });
      return;
    }
    const payload = {
      cartelId,
      title,
      active,
      sortOrder,
      settings,
    };
    try {
      setSaving(true);
      if (isNew) {
        const { data } = await api.post<Quiz>("/api/quizzes", payload);
        await Swal.fire({ icon: "success", title: "Quiz créé", timer: 900, showConfirmButton: false });
        nav(`/quizzes/${data._id}`, { replace: true });
      } else {
        await api.patch(`/api/quizzes/${id}`, payload);
        await Swal.fire({ icon: "success", title: "Enregistré", timer: 900, showConfirmButton: false });
      }
    } catch {
      await Swal.fire({ icon: "error", title: "Enregistrement impossible" });
    } finally {
      setSaving(false);
    }
  };

  const addQuestion = async () => {
    if (!id || isNew) {
      await Swal.fire({ icon: "info", title: "Enregistrez le quiz avant d’ajouter des questions." });
      return;
    }
    try {
      const { data } = await api.post<QuizQuestion>(`/api/quizzes/${id}/questions`, {
        type: "mcq",
        stem: emptyI18n(),
        options: [
          { text: emptyI18n() },
          { text: emptyI18n() },
          { text: emptyI18n() },
          { text: emptyI18n() },
        ],
        correctIndex: 0,
        explanation: emptyI18n(),
      });
      setQuestions((prev) => [...prev, data].sort((a, b) => a.order - b.order));
    } catch {
      await Swal.fire({ icon: "error", title: "Ajout impossible" });
    }
  };

  const patchQuestion = async (qid: string, body: Partial<QuizQuestion>) => {
    if (!id || isNew) return;
    try {
      const { data } = await api.patch<QuizQuestion>(`/api/quizzes/${id}/questions/${qid}`, body);
      setQuestions((prev) =>
        prev
          .map((q) => (q._id === qid ? { ...q, ...data } : q))
          .sort((a, b) => a.order - b.order)
      );
    } catch {
      await Swal.fire({ icon: "error", title: "Mise à jour impossible" });
    }
  };

  const deleteQuestion = async (q: QuizQuestion) => {
    if (!id || isNew) return;
    const r = await Swal.fire({
      title: "Supprimer cette question ?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Supprimer",
    });
    if (!r.isConfirmed) return;
    try {
      await api.delete(`/api/quizzes/${id}/questions/${q._id}`);
      setQuestions((prev) => prev.filter((x) => x._id !== q._id));
    } catch {
      await Swal.fire({ icon: "error", title: "Suppression impossible" });
    }
  };

  const moveQuestion = async (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= questions.length) return;
    const ids = questions.map((q) => q._id);
    const t = ids[idx]!;
    ids[idx] = ids[j]!;
    ids[j] = t;
    if (!id || isNew) return;
    try {
      const { data } = await api.patch<{ questions: QuizQuestion[] }>(`/api/quizzes/${id}/questions/reorder`, {
        orderedQuestionIds: ids,
      });
      setQuestions([...(data.questions ?? [])].sort((a, b) => a.order - b.order));
    } catch {
      await Swal.fire({ icon: "error", title: "Réordonnancement impossible" });
    }
  };

  if (loading) {
    return <p className="text-slate-500">Chargement…</p>;
  }

  return (
    <div>
      <Link to="/quizzes" className="text-sm text-teal-700 hover:underline">
        ← Quiz
      </Link>
      <h1 className="text-2xl font-semibold mt-2 mb-6">{isNew ? "Nouveau quiz" : "Modifier le quiz"}</h1>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 max-w-4xl mb-8">
        <h2 className="text-lg font-semibold text-slate-800">Informations</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Cartel</label>
            <select
              className="mt-1 w-full rounded border px-3 py-2"
              value={cartelId}
              onChange={(e) => setCartelId(e.target.value)}
              disabled={!isNew}
            >
              {cartels.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.label} (#{c.number})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Ordre d’affichage</label>
            <input
              type="number"
              className="mt-1 w-full rounded border px-3 py-2"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
            />
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {(["fr", "en", "ar"] as const).map((lng) => (
            <div key={lng}>
              <label className="text-sm font-medium uppercase">{lng} — Titre</label>
              <input
                className="mt-1 w-full rounded border px-3 py-2"
                value={title[lng] ?? ""}
                onChange={(e) => setTitle(updateI18n(title, lng, e.target.value))}
              />
            </div>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Quiz actif sur la borne
        </label>

        <h3 className="text-md font-semibold text-slate-800 pt-2">Paramètres borne</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.soundsEnabled !== false}
              onChange={(e) => setSettings({ ...settings, soundsEnabled: e.target.checked })}
            />
            Sons
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.animationsEnabled !== false}
              onChange={(e) => setSettings({ ...settings, animationsEnabled: e.target.checked })}
            />
            Animations
          </label>
          <div>
            <label className="text-sm font-medium">Points par bonne réponse</label>
            <input
              type="number"
              min={1}
              max={100}
              className="mt-1 w-full rounded border px-3 py-2"
              value={settings.pointsPerQuestion ?? 1}
              onChange={(e) =>
                setSettings({ ...settings, pointsPerQuestion: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="text-sm font-medium text-slate-700">Messages finaux (optionnel — laisse vide pour textes par défaut sur la borne)</div>
          {(["perfect", "good", "retry"] as const).map((key) => (
            <div key={key} className="rounded-lg border border-slate-100 p-3 bg-slate-50/80">
              <div className="text-xs uppercase text-slate-500 mb-2">{key}</div>
              <div className="grid sm:grid-cols-3 gap-2">
                {(["fr", "en", "ar"] as const).map((lng) => (
                  <input
                    key={lng}
                    className="rounded border px-2 py-1.5 text-sm"
                    placeholder={lng}
                    value={settings.messages?.[key]?.[lng] ?? ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        messages: {
                          ...settings.messages,
                          perfect: { ...emptyI18n(), ...settings.messages?.perfect },
                          good: { ...emptyI18n(), ...settings.messages?.good },
                          retry: { ...emptyI18n(), ...settings.messages?.retry },
                          [key]: updateI18n(settings.messages?.[key], lng, e.target.value),
                        },
                      })
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void saveQuizMeta()}
          className="rounded-lg bg-teal-700 text-white px-5 py-2 text-sm font-medium hover:bg-teal-800 disabled:opacity-60"
        >
          {saving ? "…" : "Enregistrer le quiz"}
        </button>
      </div>

      {!isNew && id && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-800">Questions</h2>
            <button
              type="button"
              onClick={() => void addQuestion()}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
            >
              + Question
            </button>
          </div>

          {questions.length === 0 ? (
            <p className="text-slate-500 text-sm">Aucune question — ajoutez-en une.</p>
          ) : (
            <ul className="space-y-6">
              {questions.map((q, idx) => (
                <li key={q._id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      Question {idx + 1} · {q.type === "boolean" ? "Vrai / Faux" : "QCM"}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="text-sm px-2 py-1 rounded border hover:bg-slate-50"
                        onClick={() => void moveQuestion(idx, -1)}
                        disabled={idx === 0}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="text-sm px-2 py-1 rounded border hover:bg-slate-50"
                        onClick={() => void moveQuestion(idx, 1)}
                        disabled={idx === questions.length - 1}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="text-sm text-red-600 hover:underline"
                        onClick={() => void deleteQuestion(q)}
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600">Type</label>
                    <select
                      className="mt-1 rounded border px-2 py-1.5 text-sm"
                      value={q.type}
                      onChange={(e) => {
                        const type = e.target.value as "mcq" | "boolean";
                        const nextOpts =
                          type === "boolean"
                            ? [{ text: emptyI18n() }, { text: emptyI18n() }]
                            : q.options.length >= 4
                              ? q.options.slice(0, 4)
                              : [
                                  ...q.options,
                                  ...Array.from({ length: Math.max(0, 4 - q.options.length) }, () => ({
                                    text: emptyI18n(),
                                  })),
                                ];
                        void patchQuestion(q._id, {
                          type,
                          options: nextOpts,
                          correctIndex: Math.min(q.correctIndex, nextOpts.length - 1),
                        });
                      }}
                    >
                      <option value="mcq">QCM</option>
                      <option value="boolean">Vrai / Faux</option>
                    </select>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2">
                    {(["fr", "en", "ar"] as const).map((lng) => (
                      <div key={lng}>
                        <label className="text-xs text-slate-500">Énoncé ({lng})</label>
                        <textarea
                          className="mt-0.5 w-full rounded border px-2 py-1.5 text-sm min-h-[72px]"
                          value={q.stem[lng] ?? ""}
                          onChange={(e) =>
                            void patchQuestion(q._id, { stem: updateI18n(q.stem, lng, e.target.value) })
                          }
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-600">Réponses (cochez la bonne)</div>
                    {q.options.map((opt, oi) => (
                      <div
                        key={oi}
                        className="flex flex-wrap items-start gap-2 rounded-lg bg-slate-50/90 p-2 border border-slate-100"
                      >
                        <label className="flex items-center gap-1 pt-2 shrink-0 cursor-pointer">
                          <input
                            type="radio"
                            name={`correct-${q._id}`}
                            checked={q.correctIndex === oi}
                            onChange={() => void patchQuestion(q._id, { correctIndex: oi })}
                          />
                          <span className="text-xs text-slate-600">OK</span>
                        </label>
                        <div className="grid sm:grid-cols-3 gap-2 flex-1 min-w-0">
                          {(["fr", "en", "ar"] as const).map((lng) => (
                            <input
                              key={lng}
                              className="rounded border px-2 py-1.5 text-sm w-full"
                              placeholder={`${lng}`}
                              value={opt.text[lng] ?? ""}
                              onChange={(e) => {
                                const next = q.options.map((o, j) =>
                                  j === oi
                                    ? { text: updateI18n(o.text, lng, e.target.value) }
                                    : o
                                );
                                void patchQuestion(q._id, { options: next });
                              }}
                            />
                          ))}
                        </div>
                        {q.type === "mcq" && q.options.length > 2 && (
                          <button
                            type="button"
                            className="text-xs text-red-600 px-1"
                            onClick={() => {
                              const next = q.options.filter((_, j) => j !== oi);
                              void patchQuestion(q._id, {
                                options: next,
                                correctIndex: Math.min(q.correctIndex, next.length - 1),
                              });
                            }}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                    {q.type === "mcq" && q.options.length < 8 && (
                      <button
                        type="button"
                        className="text-sm text-teal-700 hover:underline"
                        onClick={() =>
                          void patchQuestion(q._id, {
                            options: [...q.options, { text: emptyI18n() }],
                          })
                        }
                      >
                        + Réponse
                      </button>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2">
                    {(["fr", "en", "ar"] as const).map((lng) => (
                      <div key={lng}>
                        <label className="text-xs text-slate-500">Explication ({lng})</label>
                        <textarea
                          className="mt-0.5 w-full rounded border px-2 py-1.5 text-sm min-h-[56px]"
                          value={q.explanation?.[lng] ?? ""}
                          onChange={(e) =>
                            void patchQuestion(q._id, {
                              explanation: updateI18n(q.explanation ?? emptyI18n(), lng, e.target.value),
                            })
                          }
                        />
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
