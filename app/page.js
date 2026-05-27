import Link from "next/link";

export default function Home() {
  const cards = [
    { icon: "📇", h: "Ի՞նչ է CRM-ը", p: "Համակարգ, որտեղ ընկերությունը պահում է իր հաճախորդների տվյալները, զանգերը և գործարքները՝ մեկ տեղում։" },
    { icon: "🧩", h: "Ի՞նչ է Bitrix24-ը", p: "Ամբողջական աշխատանքային հարթակ՝ CRM, առաջադրանքներ, chat, ինքնաշխատացում և հաղորդակցում մեկ տեղում։" },
    { icon: "🛠️", h: "Ի՞նչ է անում ներդրողը", p: "Հասկանում է բիզնեսի կարիքը և կարգավորում CRM-ը, որպեսզի ընկերության աշխատանքն ավելի կազմակերպված լինի։" },
    { icon: "🎯", h: "Ո՞ւմ համար է", p: "Բոլորի, ով սիրում է խնդիրներ լուծել և ուզում է նոր մասնագիտություն՝ նույնիսկ առանց IT կրթության։" },
  ];
  const reqs = [
    "IT կրթությունը պարտադիր չէ",
    "Կարևորը տրամաբանությունն ու պատասխանատվությունն է",
    "Ցանկալի է համակարգչից օգտվելու հիմնական գիտելիքներ",
  ];

  return (
    <div className="animate-fade">
      <section style={{ position: "relative", textAlign: "center", padding: "70px 16px 56px", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 60% 50% at 50% 0%, var(--accent-soft), transparent)", opacity: 0.7, pointerEvents: "none" }} />
        <div style={{ position: "relative" }}>
          <div style={{ display: "inline-block", padding: "6px 14px", borderRadius: 99, background: "var(--surface2)", border: "1px solid var(--border)", fontSize: 13, color: "var(--muted)", marginBottom: 24 }}>
            Անվճար նախնական դասընթաց • 3 ժամ
          </div>
          <h1 className="serif" style={{ fontSize: "clamp(30px,5vw,52px)", lineHeight: 1.12, margin: "0 0 18px", letterSpacing: "-.5px", fontWeight: 700 }}>
            Դարձիր <span style={{ color: "var(--accent)" }}>Bitrix24 CRM</span>
            <br />ներդրման մասնագետ
          </h1>
          <p style={{ fontSize: "clamp(15px,2vw,19px)", color: "var(--muted)", maxWidth: 620, margin: "0 auto 32px" }}>
            Անցիր անվճար նախնական դասընթաց, հանձնի թեստ և իմացի՝ արդյոք այս մասնագիտությունը քեզ համապատասխանում է։
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/auth" className="btn btn-primary" style={{ padding: "14px 30px", fontSize: 16, textDecoration: "none" }}>Սկսել ուսուցումը →</Link>
            <Link href="/auth" className="btn btn-ghost" style={{ padding: "14px 26px", fontSize: 16, textDecoration: "none" }}>Մուտք գործել</Link>
          </div>
        </div>
      </section>

      <section className="stagger" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 16, marginTop: 30 }}>
        {cards.map((x, i) => (
          <div key={i} className="card card-hover">
            <div style={{ fontSize: 28, marginBottom: 10 }}>{x.icon}</div>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>{x.h}</div>
            <div style={{ color: "var(--muted)", fontSize: 14 }}>{x.p}</div>
          </div>
        ))}
      </section>

      <section className="card" style={{ marginTop: 30, background: "var(--surface2)" }}>
        <h3 style={{ margin: "0 0 16px", fontSize: 20 }}>Ի՞նչ է պահանջվում</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 14 }}>
          {reqs.map((r, i) => (
            <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ color: "var(--good)", fontWeight: 800, fontSize: 17 }}>✓</span>
              <span style={{ fontSize: 14.5 }}>{r}</span>
            </div>
          ))}
        </div>
      </section>

      <footer style={{ marginTop: 50, paddingTop: 24, borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, fontSize: 13.5, color: "var(--muted)" }}>
        <div>📧 info@b24training.am</div>
        <div>💬 Telegram: @b24training</div>
        <div>© 2026 Bitrix24 CRM ուսուցում</div>
      </footer>
    </div>
  );
}
