"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase-client";
import { FINAL_THEORY, FINAL_LOGIC, FINAL_PRACTICAL } from "../../../lib/course-content";

const TOTAL_SEC = 40 * 60;

export default function FinalTestPage() {
  const supabase = createClient();
  const router = useRouter();
  const [userId, setUserId] = useState(null);
  const [phase, setPhase] = useState("intro"); // intro | test | done
  const [theory, setTheory] = useState({});
  const [logic, setLogic] = useState({});
  const [practical, setPractical] = useState(["", "", ""]);
  const [timeLeft, setTimeLeft] = useState(TOTAL_SEC);
  const [busy, setBusy] = useState(false);
  const [warned, setWarned] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) { router.push("/auth"); return; }
      setUserId(data.user.id);
    });
  }, []);

  useEffect(() => {
    if (phase !== "test") return;
    if (timeLeft <= 0) { finish(); return; }
    const id = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, timeLeft]);

  // basic anti-cheat: warn on tab blur
  useEffect(() => {
    if (phase !== "test") return;
    const onBlur = () => { if (!warned) { setWarned(true); showToast("⚠️ Մի լքիր թեստի էջը"); } };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [phase, warned]);

  const showToast = (t) => { setToast(t); setTimeout(() => setToast(""), 2600); };
  const mm = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const ss = String(timeLeft % 60).padStart(2, "0");

  const finish = async () => {
    if (busy) return;
    setBusy(true);
    let tc = 0; FINAL_THEORY.forEach((q, i) => { if (theory[i] === q.correct) tc++; });
    let lc = 0; FINAL_LOGIC.forEach((q, i) => { if (logic[i] === q.correct) lc++; });
    const theory_pct = Math.round((tc / FINAL_THEORY.length) * 100);
    const logic_pct = Math.round((lc / FINAL_LOGIC.length) * 100);

    // status 'pending' — admin grades practical part manually, then final_pct is computed
    await supabase.from("final_results").upsert(
      {
        user_id: userId,
        theory_pct, logic_pct,
        practical_pct: null, final_pct: null,
        theory_answers: theory, logic_answers: logic, practical_answers: practical,
        duration_sec: TOTAL_SEC - timeLeft,
        status: "pending",
      },
      { onConflict: "user_id" }
    );
    setBusy(false);
    setPhase("done");
  };

  if (phase === "intro") {
    return (
      <div className="animate-fade" style={{ maxWidth: 600, margin: "40px auto 0" }}>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🏁</div>
          <h2 className="serif" style={{ margin: "0 0 10px" }}>Եզրափակիչ թեստ</h2>
          <p style={{ color: "var(--muted)" }}>
            Թեստը բաղկացած է 3 մասից՝ տեսություն (30), տրամաբանություն (10) և գործնական մտածողություն (3 բաց հարց)։
            Ունես <b style={{ color: "var(--accent)" }}>40 րոպե</b>։ Թայմերը սկսելուց հետո չի կանգնում։
          </p>
          <div style={{ background: "var(--surface2)", borderRadius: 10, padding: 12, fontSize: 13.5, color: "var(--muted)", margin: "14px 0" }}>
            ⏱️ 40 րոպե • 🔒 Էջը մի լքիր • 🧑‍💼 Բաց պատասխանները գնահատում է ադմինիստրատորը
          </div>
          <button className="btn btn-primary" onClick={() => setPhase("test")}>Սկսել թեստը</button>
          <div><button className="btn btn-ghost" onClick={() => router.push("/dashboard")} style={{ marginTop: 10 }}>Չեղարկել</button></div>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="animate-fade" style={{ maxWidth: 560, margin: "40px auto 0" }}>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>✅</div>
          <h2 className="serif" style={{ margin: "0 0 10px" }}>Թեստն ուղարկված է</h2>
          <p style={{ color: "var(--muted)" }}>
            Շնորհակալություն։ Տեսական և տրամաբանական մասերը գնահատվել են ավտոմատ։ Քո բաց պատասխանները կգնահատի ադմինիստրատորը,
            որից հետո կտեսնես վերջնական արդյունքդ dashboard-ում։
          </p>
          <button className="btn btn-primary" onClick={() => router.push("/dashboard")} style={{ marginTop: 12 }}>Վերադառնալ dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade" style={{ maxWidth: 760, margin: "20px auto 0" }}>
      <div style={{ position: "sticky", top: 60, zIndex: 30, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <span style={{ fontWeight: 700 }}>Եզրափակիչ թեստ</span>
        <span style={{ fontFamily: "monospace", fontSize: 20, fontWeight: 700, color: timeLeft < 120 ? "var(--bad)" : "var(--accent)" }}>⏱ {mm}:{ss}</span>
      </div>

      <Block title="Մաս 1 — Տեսություն (30 հարց)" questions={FINAL_THEORY} answers={theory} setAnswer={(i, v) => setTheory({ ...theory, [i]: v })} />
      <Block title="Մաս 2 — Տրամաբանություն (10 հարց)" questions={FINAL_LOGIC} answers={logic} setAnswer={(i, v) => setLogic({ ...logic, [i]: v })} />

      <div className="card" style={{ marginTop: 18 }}>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>Մաս 3 — Գործնական մտածողություն (3 բաց հարց)</div>
        {FINAL_PRACTICAL.map((p, i) => (
          <div key={i} style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 14.5 }}>{i + 1}. {p.q}</div>
            <textarea className="inp" rows={4} value={practical[i]} onChange={(e) => { const np = [...practical]; np[i] = e.target.value; setPractical(np); }} style={{ resize: "vertical" }} placeholder="Քո պատասխանը..." />
          </div>
        ))}
      </div>

      <button className="btn btn-primary" onClick={finish} disabled={busy} style={{ width: "100%", marginTop: 18, padding: 15 }}>
        {busy ? "Ուղարկվում է..." : "Ավարտել և ուղարկել թեստը"}
      </button>

      {toast && <div style={toastStyle}>{toast}</div>}
    </div>
  );
}

const toastStyle = {
  position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
  background: "var(--accent)", color: "#fff", padding: "12px 22px", borderRadius: 12,
  boxShadow: "0 8px 30px rgba(0,0,0,.3)", zIndex: 100, fontSize: 14, fontWeight: 500,
};

function Block({ title, questions, answers, setAnswer }) {
  return (
    <div className="card" style={{ marginTop: 18 }}>
      <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 14 }}>{title}</div>
      {questions.map((q, qi) => (
        <div key={qi} style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 7, fontSize: 14.5 }}>{qi + 1}. {q.q}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
            {q.a.map((opt, oi) => {
              const chosen = answers[qi] === oi;
              return (
                <button key={oi} className="btn" onClick={() => setAnswer(qi, oi)}
                  style={{ textAlign: "right", padding: "9px 12px", fontSize: 13.5, fontWeight: 500, background: chosen ? "var(--accent-soft)" : "var(--surface2)", color: "var(--text)", border: `1.5px solid ${chosen ? "var(--accent)" : "var(--border)"}` }}>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
