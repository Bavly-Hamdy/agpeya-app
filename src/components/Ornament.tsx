/** زخرفة الهوية: صليب قبطي وضفيرة ذهبية، مرسومين بخطوط رفيعة. */

interface OrnamentProps {
  size?: number;
  className?: string;
}

/** صليب قبطي: ذراعان متساويتان، نقطة في كل طرف، ودائرة في القلب. */
export function CopticCross({ size = 18, className }: OrnamentProps) {
  return (
    <svg
      className={['orn', className].filter(Boolean).join(' ')}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 3.4v17.2M3.4 12h17.2" />
      <circle cx="12" cy="12" r="2.5" />
      <circle cx="12" cy="3.1" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="12" cy="20.9" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="3.1" cy="12" r="1.05" fill="currentColor" stroke="none" />
      <circle cx="20.9" cy="12" r="1.05" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** ضفيرة أفقية: خطّان متعاكسان بيتشابكوا، زي إطار المخطوط. */
export function Braid({ className }: { className?: string }) {
  return (
    <svg
      className={['braid', className].filter(Boolean).join(' ')}
      viewBox="0 0 120 12"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 6c4-5 12-5 16 0s12 5 16 0 12-5 16 0 12 5 16 0 12-5 16 0 12 5 16 0 12-5 16 0 8 3 8 0" />
      <path
        d="M0 6c4 5 12 5 16 0s12-5 16 0 12 5 16 0 12-5 16 0 12 5 16 0 12-5 16 0 12 5 16 0 8-3 8 0"
        opacity="0.5"
      />
    </svg>
  );
}
