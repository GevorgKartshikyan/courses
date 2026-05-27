"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-client";
import { MODULES, FINAL_PRACTICAL } from "../../lib/course-content";
import { scoreCategory, computeFinalPct, DECISION_LABELS, DECISION_COLORS } from "../../lib/scoring";

export default function AdminPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState("");

  const showToast = (t) => { setToast(t); setTimeout(() => setToast(""), 2600); };

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/auth"); return; }
    const { data: me } = await supabase.from("profiles").select("is_admin").eq("id", user.id).single();
    if (!me?.is_admin) { setDenied(true); setLoading(false); return; }

    const [{ data: profiles }, { data: progress }, { data: quizzes }, { data: finals }, { data: practices }, { data: decisions }] = await Promise.all([
      supabase.from("profiles").select("*"),
      supabase.from("course_progress").select("user_id, module_id, completed"),
      supabase.from("quiz_results").select("user_id, module_id, score_pct"),
      supabase.from("final_results").select("*"),
      supabase.from("practice_answers").select("*"),
      supabase.from("admin_decisions").select("*"),
    ]);

    const byUser = {};
    (profiles || []).forEach((p) => { if (!p.is_admin) byUser[p.id] = { ...p, modules: 0, final: null, mini: null, finalPractice: null, decision: null }; });
    (progress || []).forEach((r) => { if (byUser[r.user_id] && r.completed) byUser[r.user_id].modules++; });
    const quizByUser = {};
    (quizzes || []).forEach((r) => { (quizByUser[r.user_id] = quizByUser[r.user_id] || {})[r.module_id] = r.score_pct; });
    (finals || []).forEach((r) => { if (byUser[r.user_id]) byUser[r.user_id].final = r; });
    (practices || []).forEach((r) => {
      if (!byUser[r.user_id]) return;
      if (r.kind === "mini") byUser[r.user_id].mini = r;
    });
    (decisions || []).forEach((r) => { if (byUser[r.user_id]) byUser[r.user_id].decision = r; });

    const arr = Object.values(byUser).map((u) => {
      const fp = u.final && u.final.status === "graded" ? u.final.final_pct : null;
      return { ...u, quiz: quizByUser[u.id] || {}, finalPct: fp, cat: fp != null ? scoreCategory(fp) : null };
    });
    setRows(arr);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const list = useMemo(() => {
    let arr = [...rows];
    if (search) arr = arr.filter((u) => `${u.full_name} ${u.email} ${u.city || ""}`.toLowerCase().includes(search.toLowerCase()));
    if (filter === "completed") arr = arr.filter((u) => u.final);
    else if (filter === "pending") arr = arr.filter((u) => u.final && u.final.status === "pending");
    else if (filter !== "all") arr = arr.filter((u) => u.cat?.key === filter);
    return arr.sort((a, b) => (b.finalPct ?? -1) - (a.finalPct ?? -1));
  }, [rows, search, filter]);

  const avg = useMemo(() => {
    const scored = rows.filter((u) => u.finalPct != null);
    return scored.length ? Math.round(scored.reduce((s, u) => s + u.finalPct, 0) / scored.length) : 0;
  }, [rows]);

  const exportCSV = () => {
    const head = ["Անուն", "Email", "Հեռախոս", "Telegram", "Տարիք", "Քաղաք", "Մոդուլներ", "Final %", "Տեսություն", "Տրամաբանություն", "Գործնական", "Կարգավիճակ", "Որոշում", "Նշում"];
    const data = list.map((u) => [
      u.full_name, u.email, u.phone || "", u.telegram || "", u.age || "", u.city || "",
      `${u.modules}/${MODULES.length}`, u.finalPct ?? "", u.final?.theory_pct ?? "", u.final?.logic_pct ?? "", u.final?.practical_pct ?? "",
      u.final ? u.final.status : "", u.decision?.decision || "", (u.decision?.note || "").replace(/\n/g, " "),
    ]);
    const csv = [head, ...data].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "b24_candidates.csv";
    a.click();
    showToast("CSV ներբեռնված ✓");
  };

  if (loading) return <div style={{ padding: 80, textAlign: "center", color: "var(--muted)" }}>Բեռնում...</div>;
  if (denied) return <div style={{ padding: 80, textAlign: "center", color: "var(--bad)" }}>Մուտքն արգելված է — միայն ադմինիստրատորների համար։</div>;

  return (
    <div className="animate-fade" style={{ paddingTop: 28 }}>
      <h2 className="serif" style={{ fontSize: 28, margin: "0 0 4px" }}>Admin վահանակ</h2>
      <p style={{ color: "var(--muted)", marginTop: 0 }}>Թեկնածուների կառավարում և ձեռքով գնահատում։</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginBottom: 20 }}>
        {[
          ["Ընդհանուր", rows.length],
          ["Թեստ հանձնած", rows.filter((u) => u.final).length],
          ["Սպասում գնահ.", rows.filter((u) => u.final && u.final.status === "pending").length],
          ["Միջին միավոր", avg + "%"],
        ].map(([l, v]) => (
          <div key={l} className="card" style={{ padding: 16 }}>
            <div style={{ fontSize: 26, fontWeight: 800, color: "var(--accent)" }}>{v}</div>
            <div style={{ fontSize: 13, color: "var(--muted)" }}>{l}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        <input className="inp" placeholder="🔍 Որոնել..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: "1 1 200px", maxWidth: 280 }} />
        <select className="inp" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ width: "auto" }}>
          <option value="all">Բոլորը</option>
          <option value="pending">Սպասում գնահատման</option>
          <option value="completed">Թեստ հանձնած</option>
          <option value="internship">71–100 (Ստաժ.)</option>
          <option value="maybe">41–70 (Ներուժ)</option>
          <option value="no">0–40 (Ոչ)</option>
        </select>
        <button className="btn btn-primary" onClick={exportCSV} style={{ padding: "11px 18px" }}>⬇ Export CSV</button>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {list.length === 0 ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>Թեկնածուներ չկան</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", fontSize: 13.5, minWidth: 760 }}>
              <thead>
                <tr style={{ background: "var(--surface2)" }}>
                  {["#", "Անուն", "Քաղաք", "Մոդուլ", "Միավոր", "Որոշում", ""].map((h) => (
                    <th key={h} style={{ padding: "11px 14px", fontWeight: 600, color: "var(--muted)", textAlign: "right" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((u, i) => (
                  <tr key={u.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ padding: "11px 14px", color: "var(--muted)" }}>{i + 1}</td>
                    <td style={{ padding: "11px 14px", textAlign: "right" }}>
                      <div style={{ fontWeight: 600 }}>{u.full_name}</div>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>{u.email}</div>
                    </td>
                    <td style={{ padding: "11px 14px", color: "var(--muted)", textAlign: "right" }}>{u.city || "—"}</td>
                    <td style={{ padding: "11px 14px", textAlign: "right" }}>{u.modules}/{MODULES.length}</td>
                    <td style={{ padding: "11px 14px", textAlign: "right" }}>
                      {u.final ? (
                        u.final.status === "graded" ? (
                          <span style={{ fontWeight: 700, color: u.cat.color }}>{u.finalPct}%</span>
                        ) : (
                          <span style={{ color: "var(--warn)", fontSize: 12.5, fontWeight: 600 }}>⏳ սպասում</span>
                        )
                      ) : (
                        <span style={{ color: "var(--muted)" }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "right" }}>
                      {u.decision?.decision ? (
                        <span style={{ background: DECISION_COLORS[u.decision.decision] + "22", color: DECISION_COLORS[u.decision.decision], padding: "3px 9px", borderRadius: 7, fontSize: 12, fontWeight: 600 }}>
                          {DECISION_LABELS[u.decision.decision]}
                        </span>
                      ) : <span style={{ color: "var(--muted)" }}>—</span>}
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "right" }}>
                      <button className="btn btn-ghost" onClick={() => setSelected(u)} style={{ padding: "6px 12px", fontSize: 12.5 }}>Բացել</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <CandidateModal
          supabase={supabase}
          u={selected}
          onClose={() => setSelected(null)}
          onSaved={() => { setSelected(null); load(); showToast("Պահպանված ✓"); }}
        />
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

function CandidateModal({ supabase, u, onClose, onSaved }) {
  const [note, setNote] = useState(u.decision?.note || "");
  const [decision, setDecision] = useState(u.decision?.decision || "");
  // manual grading of practical (final) + mini practice
  const [practicalScore, setPracticalScore] = useState(u.final?.practical_pct ?? "");
  const [miniScore, setMiniScore] = useState(u.mini?.admin_score ?? "");
  const [miniFeedback, setMiniFeedback] = useState(u.mini?.admin_feedback ?? "");
  const [busy, setBusy] = useState(false);

  const cat = u.finalPct != null ? scoreCategory(u.finalPct) : null;
  const dur = u.final?.duration_sec ? `${Math.floor(u.final.duration_sec / 60)} ր ${u.final.duration_sec % 60} վ` : "—";

  const saveGrade = async () => {
    setBusy(true);
    // grade final practical → compute final_pct → mark graded
    if (u.final && practicalScore !== "") {
      const pp = Math.max(0, Math.min(100, parseInt(practicalScore, 10) || 0));
      const fp = computeFinalPct({ theory_pct: u.final.theory_pct, logic_pct: u.final.logic_pct, practical_pct: pp });
      await supabase.from("final_results").update({ practical_pct: pp, final_pct: fp, status: "graded" }).eq("user_id", u.id);
    }
    // grade mini practice
    if (u.mini && (miniScore !== "" || miniFeedback)) {
      await supabase.from("practice_answers")
        .update({ admin_score: miniScore === "" ? null : Math.max(0, Math.min(100, parseInt(miniScore, 10) || 0)), admin_feedback: miniFeedback })
        .eq("user_id", u.id).eq("kind", "mini");
    }
    // decision + note
    await supabase.from("admin_decisions").upsert(
      { user_id: u.id, decision: decision || null, note, updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );
    setBusy(false);
    onSaved();
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 80, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} className="card animate-fade" style={{ maxWidth: 620, width: "100%", maxHeight: "88vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h3 style={{ margin: "0 0 2px", fontSize: 22 }}>{u.full_name}</h3>
            <div style={{ fontSize: 13, color: "var(--muted)" }}>{u.email} • {u.phone} • {u.telegram}</div>
            <div style={{ fontSize: 13, color: "var(--muted)" }}>Տարիք՝ {u.age || "—"} • {u.city || "—"}</div>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ padding: "6px 12px" }}>✕</button>
        </div>

        {u.final ? (
          <div style={{ background: "var(--surface2)", borderRadius: 12, padding: 16, margin: "16px 0", borderLeft: `4px solid ${cat ? cat.color : "var(--warn)"}` }}>
            {cat ? (
              <div style={{ fontSize: 28, fontWeight: 800, color: cat.color }}>{u.finalPct}% — {cat.label}</div>
            ) : (
              <div style={{ fontSize: 17, fontWeight: 700, color: "var(--warn)" }}>⏳ Սպասում է գործնական մասի գնահատման</div>
            )}
            <div style={{ display: "flex", gap: 18, fontSize: 13, color: "var(--muted)", marginTop: 8, flexWrap: "wrap" }}>
              <span>Տեսություն՝ {u.final.theory_pct}%</span>
              <span>Տրամաբանություն՝ {u.final.logic_pct}%</span>
              <span>Գործնական՝ {u.final.practical_pct ?? "—"}{u.final.practical_pct != null ? "%" : ""}</span>
              <span>⏱ {dur}</span>
            </div>
          </div>
        ) : (
          <div style={{ color: "var(--muted)", margin: "16px 0", fontSize: 14 }}>
            Թեկնածուն դեռ չի հանձնել եզրափակիչ թեստը։ Ավարտված մոդուլներ՝ {u.modules}/{MODULES.length}
          </div>
        )}

        {/* Mini practice */}
        {u.mini && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 14 }}>📝 Mini practice (Module 9)</div>
            <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: 12, fontSize: 13.5, whiteSpace: "pre-wrap", color: "var(--muted)" }}>{u.mini.answer_text}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input className="inp" type="number" min="0" max="100" placeholder="Միավոր /100" value={miniScore} onChange={(e) => setMiniScore(e.target.value)} style={{ width: 130 }} />
              <input className="inp" placeholder="Feedback (ոչ պարտադիր)" value={miniFeedback} onChange={(e) => setMiniFeedback(e.target.value)} style={{ flex: 1, minWidth: 180 }} />
            </div>
          </div>
        )}

        {/* Final open answers + manual grade */}
        {u.final?.practical_answers && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 14 }}>🗒 Բաց պատասխաններ (եզրափակիչ)</div>
            {u.final.practical_answers.map((a, i) => (
              <div key={i} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 3 }}>{FINAL_PRACTICAL[i]?.q}</div>
                <div style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontSize: 13.5, whiteSpace: "pre-wrap" }}>{a || "(դատարկ)"}</div>
              </div>
            ))}
            <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
              <span style={{ fontSize: 13.5, color: "var(--muted)" }}>Գործնական մասի միավոր՝</span>
              <input className="inp" type="number" min="0" max="100" placeholder="/100" value={practicalScore} onChange={(e) => setPracticalScore(e.target.value)} style={{ width: 110 }} />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>(կհաշվարկվի վերջնական %-ը՝ տես. 45% + տրամ. 25% + գործ. 30%)</span>
            </div>
          </div>
        )}

        <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 14 }}>Admin նշում</div>
        <textarea className="inp" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Նշումներ թեկնածուի մասին..." style={{ marginBottom: 14, resize: "vertical" }} />

        <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 14 }}>Որոշում</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {["rejected", "maybe", "internship"].map((s) => (
            <button key={s} className="btn" onClick={() => setDecision(decision === s ? "" : s)}
              style={{ flex: 1, minWidth: 100, padding: 11, background: decision === s ? DECISION_COLORS[s] : "var(--surface2)", color: decision === s ? "#fff" : "var(--text)", border: `1.5px solid ${DECISION_COLORS[s]}` }}>
              {DECISION_LABELS[s]}
            </button>
          ))}
        </div>

        <button className="btn btn-primary" onClick={saveGrade} disabled={busy} style={{ width: "100%" }}>
          {busy ? "Պահպանվում է..." : "Պահպանել գնահատումը և որոշումը"}
        </button>
      </div>
    </div>
  );
}
