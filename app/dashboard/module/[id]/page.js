"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "../../../../lib/supabase-client";
import { MODULES } from "../../../../lib/course-content";

export default function ModulePage() {
  const supabase = createClient();
  const router = useRouter();
  const params = useParams();
  const idx = parseInt(params.id, 10);
  const m = MODULES[idx];

  const [userId, setUserId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(null);
  const [practiceText, setPracticeText] = useState("");
  const [savedPractice, setSavedPractice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/auth"); return; }
      setUserId(user.id);
      const { data: qz } = await supabase.from("quiz_results").select("score_pct").eq("user_id", user.id).eq("module_id", m.id).maybeSingle();
      if (qz) { setQuizScore(qz.score_pct); setSubmitted(true); }
      if (m.isPractice) {
        const { data: pr } = await supabase.from("practice_answers").select("*").eq("user_id", user.id).eq("kind", "mini").maybeSingle();
        if (pr) { setSavedPractice(pr); setPracticeText(pr.answer_text || ""); }
      }
    })();
  }, [m]);

  if (!m) return <div style={{ padding: 80, textAlign: "center" }}>Մոդուլը չգտնվեց</div>;

  const showToast = (t) => { setToast(t); setTimeout(() => setToast(""), 2600); };

  const markComplete = async () => {
    await supabase.from("course_progress").upsert(
      { user_id: userId, module_id: m.id, completed: true, completed_at: new Date().toISOString() },
      { onConflict: "user_id,module_id" }
    );
  };

  const submitQuiz = async () => {
    let correct = 0;
    m.quiz.forEach((q, i) => { if (answers[i] === q.correct) correct++; });
    const pct = Math.round((correct / m.quiz.length) * 100);
    setSubmitted(true);
    setQuizScore(pct);
    setBusy(true);
    await supabase.from("quiz_results").upsert(
      { user_id: userId, module_id: m.id, score_pct: pct, answers },
      { onConflict: "user_id,module_id" }
    );
    await markComplete();
    setBusy(false);
    showToast(`Quiz ավարտված՝ ${pct}% ✓`);
  };

  const submitPractice = async () => {
    if (practiceText.trim().length < 30) return showToast("Գրիր ավելի մանրամասն պատասխան");
    setBusy(true);
    await supabase.from("practice_answers").upsert(
      { user_id: userId, kind: "mini", answer_text: practiceText },
      { onConflict: "user_id,kind" }
    );
    await markComplete();
    setSavedPractice({ answer_text: practiceText, admin_score: null });
    setBusy(false);
    showToast("Պատասխանը պահպանվեց ✓ Կգնահատի ադմինիստրատորը");
  };

  const completeNoQuiz = async () => {
    setBusy(true);
    await markComplete();
    setBusy(false);
    showToast("Մոդուլն ավարտված է ✓");
    router.push("/dashboard");
  };

  return (
    <div className="animate-fade" style={{ paddingTop: 24, maxWidth: 760, margin: "0 auto" }}>
      <button className="btn btn-ghost" onClick={() => router.push("/dashboard")} style={{ marginBottom: 18 }}>← Վերադառնալ</button>

      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: "var(--accent)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>{m.n}</div>
        <span style={{ fontSize: 13, color: "var(--muted)" }}>{m.duration}</span>
      </div>
      <h2 className="serif" style={{ fontSize: 30, margin: "8px 0 6px" }}>{m.title}</h2>
      <p style={{ color: "var(--muted)", marginTop: 0, fontSize: 15.5 }}>{m.desc}</p>

      <div className="card" style={{ marginTop: 18 }}>
        {m.lesson.map((p, i) => <p key={i} style={{ margin: i === 0 ? "0 0 14px" : "14px 0", fontSize: 15.5 }}>{p}</p>)}
      </div>

      {m.scenario && (
        <div className="card" style={{ marginTop: 16, background: "var(--accent-soft)", border: "1px solid var(--accent)" }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>📋 Սցենար</div>
          <p style={{ margin: 0, fontSize: 15 }}>{m.scenario}</p>
          {m.tasks && <ul style={{ marginTop: 12, paddingLeft: 20 }}>{m.tasks.map((tk, i) => <li key={i} style={{ marginBottom: 6, fontSize: 14.5 }}>{tk}</li>)}</ul>}
        </div>
      )}

      {m.examples && <ListCard title="💡 Իրական օրինակներ" items={m.examples} />}

      {m.notes && (
        <div className="card" style={{ marginTop: 16, borderLeft: "4px solid var(--warn)" }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>⚠️ Կարևոր նշումներ</div>
          {m.notes.map((n, i) => <p key={i} style={{ margin: "0 0 8px", fontSize: 14.5, color: "var(--muted)" }}>{n}</p>)}
        </div>
      )}

      {m.miniTask && <SimpleCard title="🧠 Mini task" text={m.miniTask} />}
      {m.practical && <SimpleCard title="✍️ Գործնական վարժություն" text={m.practical} />}
      {m.selfAssessment && <ListCard title="🪞 Ինքնագնահատում" items={m.selfAssessment} />}

      {m.isPractice && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 700, marginBottom: 10 }}>📝 Քո պատասխանը</div>
          <textarea className="inp" rows={8} value={practiceText} onChange={(e) => setPracticeText(e.target.value)} placeholder="Գրիր քո մանրամասն պատասխանը 4 կետերի համար..." style={{ resize: "vertical", lineHeight: 1.6 }} />
          {savedPractice && (
            <div style={{ marginTop: 12, background: "var(--surface2)", padding: 12, borderRadius: 10, fontSize: 14 }}>
              {savedPractice.admin_score != null ? (
                <>
                  <div style={{ fontWeight: 700 }}>Գնահատական՝ {savedPractice.admin_score}/100</div>
                  {savedPractice.admin_feedback && <div style={{ color: "var(--muted)", marginTop: 4 }}>{savedPractice.admin_feedback}</div>}
                </>
              ) : (
                <div style={{ color: "var(--muted)" }}>⏳ Պատասխանը պահպանված է, սպասում է ադմինի գնահատման։</div>
              )}
            </div>
          )}
          <button className="btn btn-primary" onClick={submitPractice} disabled={busy} style={{ marginTop: 12 }}>
            {busy ? "Պահպանում..." : "Ուղարկել"}
          </button>
        </div>
      )}

      {m.exercise && (
        <div className="card" style={{ marginTop: 16, background: "var(--surface2)" }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>🤔 Մտածողական վարժություն</div>
          <p style={{ margin: 0, fontSize: 14.5 }}>{m.exercise}</p>
        </div>
      )}

      {m.quiz && (
        <div className="card" style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 14 }}>📊 Quiz ({m.quiz.length} հարց)</div>
          {m.quiz.map((q, qi) => (
            <div key={qi} style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14.5 }}>{qi + 1}. {q.q}</div>
              <div style={{ display: "grid", gap: 7 }}>
                {q.a.map((opt, oi) => {
                  const chosen = answers[qi] === oi;
                  const isCorrect = submitted && oi === q.correct;
                  const isWrong = submitted && chosen && oi !== q.correct;
                  return (
                    <button key={oi} className="btn" onClick={() => !submitted && setAnswers({ ...answers, [qi]: oi })}
                      style={{
                        textAlign: "right", padding: "10px 13px", fontSize: 14, fontWeight: 500,
                        background: isCorrect ? "color-mix(in srgb, var(--good) 14%, transparent)" : isWrong ? "color-mix(in srgb, var(--bad) 14%, transparent)" : chosen ? "var(--accent-soft)" : "var(--surface2)",
                        color: "var(--text)",
                        border: `1.5px solid ${isCorrect ? "var(--good)" : isWrong ? "var(--bad)" : chosen ? "var(--accent)" : "var(--border)"}`,
                        cursor: submitted ? "default" : "pointer",
                      }}>
                      {opt}{isCorrect ? " ✓" : isWrong ? " ✗" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {!submitted ? (
            <button className="btn btn-primary" onClick={submitQuiz} disabled={busy} style={{ width: "100%", marginTop: 6 }}>Ստուգել պատասխանները</button>
          ) : (
            <div style={{ textAlign: "center", color: "var(--good)", fontWeight: 700, marginTop: 6 }}>✓ Ավարտված՝ {quizScore}%</div>
          )}
        </div>
      )}

      {!m.quiz && !m.isPractice && (
        <button className="btn btn-primary" style={{ width: "100%", marginTop: 16 }} onClick={completeNoQuiz} disabled={busy}>
          Նշել որպես ավարտված ✓
        </button>
      )}

      {toast && <div style={toastStyle}>{toast}</div>}
    </div>
  );
}

const toastStyle = {
  position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
  background: "var(--accent)", color: "#fff", padding: "12px 22px", borderRadius: 12,
  boxShadow: "0 8px 30px rgba(0,0,0,.3)", zIndex: 100, fontSize: 14, fontWeight: 500,
};

function ListCard({ title, items }) {
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div style={{ fontWeight: 700, marginBottom: 10 }}>{title}</div>
      <ul style={{ margin: 0, paddingLeft: 20 }}>
        {items.map((x, i) => <li key={i} style={{ marginBottom: 8, fontSize: 14.5 }}>{x}</li>)}
      </ul>
    </div>
  );
}
function SimpleCard({ title, text }) {
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>{title}</div>
      <p style={{ margin: 0, fontSize: 14.5 }}>{text}</p>
    </div>
  );
}
