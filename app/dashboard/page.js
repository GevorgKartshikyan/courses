"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-client";
import { MODULES } from "../../lib/course-content";
import { scoreCategory } from "../../lib/scoring";

export default function Dashboard() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [progress, setProgress] = useState({});
  const [quiz, setQuiz] = useState({});
  const [final, setFinal] = useState(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/auth"); return; }
      const [{ data: p }, { data: prog }, { data: qz }, { data: fin }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase.from("course_progress").select("module_id, completed").eq("user_id", user.id),
        supabase.from("quiz_results").select("module_id, score_pct").eq("user_id", user.id),
        supabase.from("final_results").select("*").eq("user_id", user.id).maybeSingle(),
      ]);
      setProfile(p);
      const pm = {}; (prog || []).forEach((r) => { if (r.completed) pm[r.module_id] = true; });
      setProgress(pm);
      const qm = {}; (qz || []).forEach((r) => { qm[r.module_id] = r.score_pct; });
      setQuiz(qm);
      setFinal(fin);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div style={{ padding: 80, textAlign: "center", color: "var(--muted)" }}>Բեռնում...</div>;

  const done = MODULES.filter((m) => progress[m.id]).length;
  const finalDone = final ? 1 : 0;
  const pct = Math.round(((done + finalDone) / (MODULES.length + 1)) * 100);
  const allDone = done === MODULES.length;
  // show category only when admin has graded (final_pct present), else "pending"
  const graded = final && final.status === "graded" && final.final_pct != null;
  const cat = graded ? scoreCategory(final.final_pct) : null;

  return (
    <div className="animate-fade" style={{ paddingTop: 30 }}>
      <h2 className="serif" style={{ fontSize: 28, margin: "0 0 4px" }}>Բարի գալուստ, {profile?.full_name?.split(" ")[0] || ""} 👋</h2>
      <p style={{ color: "var(--muted)", marginTop: 0 }}>Քո ուսուցման առաջընթացը։</p>

      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 14 }}>
          <span style={{ fontWeight: 600 }}>Ընդհանուր առաջընթաց</span>
          <span style={{ color: "var(--accent)", fontWeight: 700 }}>{pct}%</span>
        </div>
        <div style={{ height: 10, background: "var(--surface2)", borderRadius: 99, overflow: "hidden" }}>
          <div style={{ height: "100%", width: pct + "%", background: "linear-gradient(90deg, var(--accent), #6d28d9)", borderRadius: 99, transition: "width .5s ease" }} />
        </div>
        <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 8 }}>
          {done}/{MODULES.length} մոդուլ ավարտված{final ? " • Final test հանձնված" : ""}
        </div>
      </div>

      {final && (
        <div className="card" style={{ marginBottom: 22, borderLeft: `4px solid ${cat ? cat.color : "var(--warn)"}` }}>
          {graded ? (
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>Քո վերջնական արդյունքը</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: cat.color }}>{final.final_pct}% — {cat.label}</div>
              </div>
              {final.final_pct > 70 && (
                <Link href="/dashboard/certificate" className="btn btn-primary" style={{ textDecoration: "none" }}>🎓 Վկայական</Link>
              )}
            </div>
          ) : (
            <div>
              <div style={{ fontWeight: 700, color: "var(--warn)" }}>⏳ Թեստը հանձնված է, սպասում է գնահատման</div>
              <div style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 4 }}>
                Տեսություն՝ {final.theory_pct}% • Տրամաբանություն՝ {final.logic_pct}%։ Բաց պատասխանները կգնահատի ադմինիստրատորը։
              </div>
            </div>
          )}
        </div>
      )}

      <div className="stagger" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 14 }}>
        {MODULES.map((m, i) => {
          const completed = progress[m.id];
          const qs = quiz[m.id];
          return (
            <Link key={m.id} href={`/dashboard/module/${i}`} className="card card-hover" style={{ textDecoration: "none", color: "var(--text)", padding: 18, display: "block" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: completed ? "var(--good)" : "var(--surface2)", color: completed ? "#fff" : "var(--muted)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14 }}>
                  {completed ? "✓" : m.n}
                </div>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>{m.duration}</span>
              </div>
              <div style={{ fontWeight: 700, fontSize: 16, marginTop: 12 }}>{m.title}</div>
              <div style={{ fontSize: 13.5, color: "var(--muted)", marginTop: 5 }}>{m.desc}</div>
              {qs != null && <div style={{ fontSize: 12.5, color: "var(--good)", marginTop: 8 }}>Quiz՝ {qs}%</div>}
            </Link>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 22, textAlign: "center", background: allDone ? "var(--accent-soft)" : "var(--surface2)", border: `1px solid ${allDone ? "var(--accent)" : "var(--border)"}` }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>🏁 Եզրափակիչ թեստ</div>
        <div style={{ fontSize: 14, color: "var(--muted)", marginBottom: 14 }}>
          {allDone ? "Բոլոր մոդուլներն ավարտված են։ Պատրաստ ես հանձնելու եզրափակիչ թեստը։" : `Ավարտիր բոլոր մոդուլները (${done}/${MODULES.length}), որպեսզի բացվի եզրափակիչ թեստը։`}
        </div>
        {allDone ? (
          <Link href="/dashboard/final" className="btn btn-primary" style={{ textDecoration: "none" }}>
            {final ? "Կրկին հանձնել" : "Սկսել եզրափակիչ թեստը"}
          </Link>
        ) : (
          <button className="btn btn-primary" disabled>Սկսել եզրափակիչ թեստը</button>
        )}
      </div>
    </div>
  );
}
