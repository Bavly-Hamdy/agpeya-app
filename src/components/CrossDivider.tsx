/**
 * فاصل الصفحات: صليب قبطي صغير مذهَّب في نص سطر رفيع.
 * نفس هندسة صليب الأيقونة بالحرف (أذرع متفتحة وأطراف مستديرة)، ومش متحرك.
 */
export function CrossDivider() {
  return (
    <div className="cross-divider" aria-hidden="true">
      <span className="cross-divider__rule" />
      <svg className="cross-divider__mark" viewBox="0 0 100 100" role="presentation">
        <defs>
          <linearGradient id="crossDividerGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E8CE7A" />
            <stop offset="1" stopColor="#C9A227" />
          </linearGradient>
        </defs>
        <g fill="url(#crossDividerGold)">
          <path d="M43.5 50 L41 16 Q41 11.5 45.5 11.5 L54.5 11.5 Q59 11.5 59 16 L56.5 50 Z" />
          <path d="M43.5 50 L41 84 Q41 88.5 45.5 88.5 L54.5 88.5 Q59 88.5 59 84 L56.5 50 Z" />
          <path d="M50 43.5 L16 41 Q11.5 41 11.5 45.5 L11.5 54.5 Q11.5 59 16 59 L50 56.5 Z" />
          <path d="M50 43.5 L84 41 Q88.5 41 88.5 45.5 L88.5 54.5 Q88.5 59 84 59 L50 56.5 Z" />
          <circle cx="50" cy="9.2" r="6.4" />
          <circle cx="50" cy="90.8" r="6.4" />
          <circle cx="9.2" cy="50" r="6.4" />
          <circle cx="90.8" cy="50" r="6.4" />
          <circle cx="50" cy="50" r="10.4" />
        </g>
      </svg>
      <span className="cross-divider__rule" />
    </div>
  );
}
