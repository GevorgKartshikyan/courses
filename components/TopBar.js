"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../lib/supabase-client";
import { useTheme } from "./ThemeProvider";

export default function TopBar() {
  const { dark, toggle } = useTheme();
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      setUser(data.user);
      if (data.user) {
        const { data: p } = await supabase
          .from("profiles")
          .select("full_name, is_admin")
          .eq("id", data.user.id)
          .single();
        if (p) {
          setIsAdmin(p.is_admin);
          setName(p.full_name || "");
        }
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div
      className="no-print"
      style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "color-mix(in srgb, var(--surface) 92%, transparent)",
        backdropFilter: "blur(10px)", borderBottom: "1px solid var(--border)",
      }}
    >
      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "13px 18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Link href={user ? (isAdmin ? "/admin" : "/dashboard") : "/"} style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", color: "var(--text)" }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: "linear-gradient(135deg, var(--accent), #6d28d9)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 15 }}>B24</div>
          <div style={{ fontWeight: 700, fontSize: 15.5 }}>CRM ուսուցում</div>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button className="btn btn-ghost" onClick={toggle} style={{ padding: "9px 13px", fontSize: 17 }} title="Թեմա">
            {dark ? "☀️" : "🌙"}
          </button>
          {user ? (
            <>
              {name && <span style={{ fontSize: 13.5, color: "var(--muted)" }}>{name.split(" ")[0]}</span>}
              {isAdmin && <span style={{ fontSize: 13, color: "var(--warn)", fontWeight: 600 }}>ADMIN</span>}
              <button className="btn btn-ghost" onClick={logout}>Ելք</button>
            </>
          ) : (
            <Link href="/auth" className="btn btn-primary" style={{ padding: "9px 18px", textDecoration: "none" }}>
              Մուտք / Գրանցում
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
