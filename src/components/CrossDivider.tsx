/**
 * فاصل الصفحات: صليب قبطي صغير مذهَّب في نص سطر رفيع.
 * نفس هندسة الأيقونة (أذرع متفتحة وأطراف مستديرة) مصغَّرة، ومش متحرك.
 */
export function CrossDivider() {
  return (
    <div className="cross-divider" aria-hidden="true">
      <span className="cross-divider__rule" />
      <svg className="cross-divider__mark" viewBox="0 0 40 40" role="presentation">
        <defs>
          <linearGradient id="crossDividerGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E8CE7A" />
            <stop offset="1" stopColor="#C9A227" />
          </linearGradient>
        </defs>
        <path
          d="M20 4.5c1.6 0 2.7 1.1 2.7 2.6v9.4h9.6c1.5 0 2.6 1.1 2.6 2.7s-1.1 2.7-2.6 2.7h-9.6v9.4c0 1.5-1.1 2.6-2.7 2.6s-2.7-1.1-2.7-2.6v-9.4H7.7c-1.5 0-2.6-1.1-2.6-2.7s1.1-2.7 2.6-2.7h9.6V7.1c0-1.5 1.1-2.6 2.7-2.6Z"
          fill="url(#crossDividerGold)"
        />
      </svg>
      <span className="cross-divider__rule" />
    </div>
  );
}
