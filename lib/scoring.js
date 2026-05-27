// Score categories per spec: 0–40 / 41–70 / 71–100
export function scoreCategory(pct) {
  if (pct == null) return null;
  if (pct <= 40)
    return {
      key: "no",
      label: "Առայժմ խորհուրդ չի տրվում",
      color: "#e05252",
      advice: "Հիմքերը դեռ ամրապնդման կարիք ունեն։ Խորհուրդ ենք տալիս կրկնել մոդուլները։",
    };
  if (pct <= 70)
    return {
      key: "maybe",
      label: "Ունի ներուժ պրակտիկայով",
      color: "#e0a23a",
      advice: "Լավ սկիզբ է։ Մի փոքր պրակտիկայով կարող ես հասնել խորհուրդ տրվող մակարդակի։",
    };
  return {
    key: "internship",
    label: "Խորհուրդ է տրվում ստաժավորման",
    color: "#3aa86b",
    advice: "Հիանալի արդյունք։ Դու ունես ներուժ՝ դառնալու Bitrix24 ներդրման մասնագետ։",
  };
}

export const DECISION_LABELS = {
  rejected: "Մերժված",
  maybe: "Միգուցե",
  internship: "Ստաժավորում",
};

export const DECISION_COLORS = {
  rejected: "#e05252",
  maybe: "#e0a23a",
  internship: "#3aa86b",
};

// Final score weighting once admin has graded the practical part
export function computeFinalPct({ theory_pct, logic_pct, practical_pct }) {
  const p = practical_pct ?? 0;
  return Math.round((theory_pct ?? 0) * 0.45 + (logic_pct ?? 0) * 0.25 + p * 0.3);
}
