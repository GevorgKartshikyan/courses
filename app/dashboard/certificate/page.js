"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase-client";

export default function CertificatePage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [final, setFinal] = useState(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/auth"); return; }
      const [{ data: p }, { data: f }] = await Promise.all([
        supabase.from("profiles").select("full_name").eq("id", user.id).single(),
        supabase.from("final_results").select("final_pct, status, created_at").eq("user_id", user.id).maybeSingle(),
      ]);
      setProfile(p);
      setFinal(f);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div style={{ padding: 80, textAlign: "center", color: "var(--muted)" }}>Բեռնում...</div>;

  if (!final || final.status !== "graded" || (final.final_pct ?? 0) <= 70) {
    return (
      <div className="animate-fade" style={{ maxWidth: 520, margin: "40px auto 0" }}>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 38, marginBottom: 10 }}>🔒</div>
          <p style={{ color: "var(--muted)" }}>Վկայականը հասանելի է միայն 70%-ից բարձր արդյունք ստանալուց հետո (ադմինի գնահատումից հետո)։</p>
          <button className="btn btn-ghost" onClick={() => router.push("/dashboard")} style={{ marginTop: 10 }}>← Վերադառնալ</button>
        </div>
      </div>
    );
  }

  const date = new Date(final.created_at).toLocaleDateString("hy-AM", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="animate-fade" style={{ maxWidth: 720, margin: "30px auto 0" }}>
      <button className="btn btn-ghost no-print" onClick={() => router.push("/dashboard")} style={{ marginBottom: 18 }}>← Վերադառնալ</button>
      <div style={{ background: "linear-gradient(135deg,#0f1729,#1e2d4a)", color: "#fff", borderRadius: 18, padding: "48px 40px", textAlign: "center", border: "2px solid #3b82f6", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 160, height: 160, borderRadius: "50%", background: "radial-gradient(circle,#3b82f655,transparent)" }} />
        <div style={{ fontSize: 13, letterSpacing: 3, opacity: 0.7, textTransform: "uppercase" }}>Վկայական</div>
        <div className="serif" style={{ fontSize: 26, margin: "12px 0 4px" }}>Bitrix24 CRM ուսուցում</div>
        <div style={{ width: 60, height: 3, background: "#3b82f6", margin: "16px auto" }} />
        <div style={{ fontSize: 14, opacity: 0.8 }}>Սույնով հաստատվում է, որ</div>
        <div className="serif" style={{ fontSize: 34, fontWeight: 700, margin: "10px 0", color: "#7dd3fc" }}>{profile?.full_name}</div>
        <div style={{ fontSize: 15, opacity: 0.9, maxWidth: 480, margin: "0 auto" }}>
          հաջողությամբ ավարտել է Bitrix24 CRM ներդրման նախնական դասընթացը՝ ստանալով <b>{final.final_pct}%</b> արդյունք։
        </div>
        <div style={{ marginTop: 28, display: "flex", justifyContent: "space-between", fontSize: 13, opacity: 0.7 }}>
          <div>📅 {date}</div>
          <div>🎓 Խորհուրդ է տրվում ստաժավորման</div>
        </div>
      </div>
      <div className="no-print" style={{ textAlign: "center", marginTop: 14, fontSize: 13, color: "var(--muted)" }}>
        Տպելու համար օգտագործիր բրաուզերի Print (Ctrl/Cmd + P)։
      </div>
    </div>
  );
}
