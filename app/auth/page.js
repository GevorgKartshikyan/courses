"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase-client";

export default function AuthPage() {
  const router = useRouter();
  const supabase = createClient();
  const [mode, setMode] = useState("register");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ fullName: "", email: "", phone: "", telegram: "", age: "", city: "", password: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;

  const register = async () => {
    if (!f.fullName || !f.email || !f.password) return setMsg("Լրացրու անունը, email-ը և գաղտնաբառը");
    if (f.password.length < 6) return setMsg("Գաղտնաբառը պետք է լինի առնվազն 6 նիշ");
    setBusy(true);
    setMsg("");
    const { error } = await supabase.auth.signUp({
      email: f.email.trim().toLowerCase(),
      password: f.password,
      options: {
        data: {
          full_name: f.fullName,
          phone: f.phone,
          telegram: f.telegram,
          age: f.age,
          city: f.city,
        },
      },
    });
    setBusy(false);
    if (error) return setMsg("Սխալ՝ " + error.message);
    setMsg("Գրանցումը հաջողվեց ✓ Ստուգիր email-դ հաստատման համար (եթե հաստատումը միացված է), ապա մուտք գործիր։");
    setMode("login");
  };

  const login = async () => {
    setBusy(true);
    setMsg("");
    const email = f.email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: f.password });
    setBusy(false);
    if (error) return setMsg("Սխալ email կամ գաղտնաբառ");
    // determine admin
    const { data: p } = await supabase.from("profiles").select("is_admin").eq("id", data.user.id).single();
    router.push(p?.is_admin ? "/admin" : "/dashboard");
    router.refresh();
  };

  return (
    <div className="animate-fade" style={{ maxWidth: 480, margin: "40px auto 0" }}>
      <div style={{ display: "flex", gap: 6, padding: 5, background: "var(--surface2)", borderRadius: 13, marginBottom: 22 }}>
        {[["register", "Գրանցում"], ["login", "Մուտք"]].map(([k, l]) => (
          <button key={k} onClick={() => { setMode(k); setMsg(""); }} className="btn"
            style={{ flex: 1, padding: 10, background: mode === k ? "var(--surface)" : "transparent", color: "var(--text)", boxShadow: mode === k ? "0 2px 8px rgba(0,0,0,.15)" : "none" }}>
            {l}
          </button>
        ))}
      </div>

      <div className="card">
        {mode === "register" ? (
          <div style={{ display: "grid", gap: 12 }}>
            <Field label="Անուն Ազգանուն" value={f.fullName} onChange={set("fullName")} />
            <Field label="Email" type="email" value={f.email} onChange={set("email")} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Հեռախոս" value={f.phone} onChange={set("phone")} />
              <Field label="Telegram" value={f.telegram} onChange={set("telegram")} placeholder="@username" />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Տարիք" type="number" value={f.age} onChange={set("age")} />
              <Field label="Քաղաք" value={f.city} onChange={set("city")} />
            </div>
            <Field label="Գաղտնաբառ" type="password" value={f.password} onChange={set("password")} />
            <button className="btn btn-primary" onClick={register} disabled={busy} style={{ marginTop: 6 }}>
              {busy ? "Գրանցում..." : "Գրանցվել"}
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            <Field label="Email" value={f.email} onChange={set("email")} />
            <Field label="Գաղտնաբառ" type="password" value={f.password} onChange={set("password")} />
            <button className="btn btn-primary" onClick={login} disabled={busy} style={{ marginTop: 6 }}>
              {busy ? "Մուտք..." : "Մուտք գործել"}
            </button>
            {adminEmail && (
              <div style={{ fontSize: 12.5, color: "var(--muted)", textAlign: "center", marginTop: 4 }}>
                Admin մուտք՝ գրանցիր <code>{adminEmail}</code> email-ով
              </div>
            )}
          </div>
        )}
        {msg && <div style={{ marginTop: 14, fontSize: 13.5, color: "var(--accent)", textAlign: "center" }}>{msg}</div>}
      </div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, placeholder }) {
  return (
    <label style={{ display: "block" }}>
      <span style={{ fontSize: 13, color: "var(--muted)", display: "block", marginBottom: 5 }}>{label}</span>
      <input className="inp" type={type} value={value} onChange={onChange} placeholder={placeholder} />
    </label>
  );
}
