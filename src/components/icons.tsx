import type { SVGProps } from 'react';

/**
 * مجموعة الأيقونات: شبكة واحدة ٢٤×٢٤، صندوق بصري ٤–٢٠ (٢px تنفّس)، سُمك خط
 * واحد ١٫٥، وأطراف مدوّرة. مفيش أيقونة بتخرج عن القواعد دي، عشان تبان كعيلة
 * واحدة على الشاشة مهما اختلف حجمها.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, strokeWidth = 1.6, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ------------------------------------------------------------------ العلامة */

/** علامة التطبيق: صليب بأطراف منقّطة، مرسوم بخط شعري واحد. */
export function MarkIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 6.5v12M6.5 11.5h11" />
      <circle cx="12" cy="4" r="1.4" />
      <circle cx="12" cy="21" r="1.4" />
      <circle cx="4" cy="11.5" r="1.4" />
      <circle cx="20" cy="11.5" r="1.4" />
    </Svg>
  );
}

/* ------------------------------------------------------------------- التنقّل */

/** الرئيسية: مدخل قوس قبطي — قوس مدبّب على قاعدة. */
export function HomeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.6 20.2v-7.6a7.4 7.4 0 0 1 14.8 0v7.6" />
      <path d="M9.6 20.2v-3.4a2.4 2.4 0 0 1 4.8 0v3.4" />
    </Svg>
  );
}

/** الصلوات: كتاب مفتوح بعلامة صليب على الكعب. */
export function HoursIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 7.2C10.2 5.9 8 5.2 5 5.2v11.6c3 0 5.2.7 7 2 1.8-1.3 4-2 7-2V5.2c-3 0-5.2.7-7 2z" />
      <path d="M12 7.2v11.6" />
      <path d="M12 4.2v1.6M11.2 4.9h1.6" />
    </Svg>
  );
}

/** الطقس: تقويم معلّق، والخانة الأولى عليها صليب صغير. */
export function CalendarIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4.2" y="5.6" width="15.6" height="14.2" rx="1.6" />
      <path d="M4.2 10h15.6M8.6 3.8v3.4M15.4 3.8v3.4" />
      <path d="M8.2 14.4v2.6M7 15.6h2.4" />
    </Svg>
  );
}

/** التسبيح: حلقة خرز بعلامة صليب في القمّة. */
export function BeadsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4.6v2" />
      <path d="M10.7 5.6h2.6" />
      <path d="M5.4 18.2a8.2 8.2 0 0 1 13.2 0" />
      <circle cx="7.2" cy="11.4" r="1.2" />
      <circle cx="12" cy="9.4" r="1.2" />
      <circle cx="16.8" cy="11.4" r="1.2" />
      <circle cx="12" cy="15.6" r="1.2" />
    </Svg>
  );
}

/** المفضلة: علامة كتاب بحزّ صغير. */
export function MarksIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.8 4.4h10.4v15.2L12 16.2l-5.2 3.4z" />
      <path d="M12 8.2v3.2" />
    </Svg>
  );
}

/* --------------------------------------------------------------- تحكّم وأدوات */

export function BackIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14.6 5.4 8 12l6.6 6.6" />
    </Svg>
  );
}

export function ChevronIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9.4 5.4 16 12l-6.6 6.6" />
    </Svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6.6 6.6l10.8 10.8M17.4 6.6 6.6 17.4" />
    </Svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 5.6v12.8M5.6 12h12.8" />
    </Svg>
  );
}

export function MinusIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5.6 12h12.8" />
    </Svg>
  );
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 18.6V5.4M6.6 10.8 12 5.4l5.4 5.4" />
    </Svg>
  );
}

/**
 * الإعدادات: ترس ٨ أسنان، على شبكة ٢٤ بمركز (١٢،١٢) بالظبط، نصف قطر خارجي
 * ٨٫٦ وداخلي ٦٫٣، والأسنان متساوية على محاور ٤٥°. المسار محسوب من المعادلة
 * مش مرسوم بالإيد، عشان ما يبقاش معوّج.
 */
export function SettingsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M10.05 6.01 L10.21 3.59 L13.79 3.59 L13.95 6.01 L14.86 6.39 L16.68 4.79 L19.21 7.32 L17.61 9.14 L17.99 10.05 L20.41 10.21 L20.41 13.79 L17.99 13.95 L17.61 14.86 L19.21 16.68 L16.68 19.21 L14.86 17.61 L13.95 17.99 L13.79 20.41 L10.21 20.41 L10.05 17.99 L9.14 17.61 L7.32 19.21 L4.79 16.68 L6.39 14.86 L6.01 13.95 L3.59 13.79 L3.59 10.21 L6.01 10.05 L6.39 9.14 L4.79 7.32 L7.32 4.79 L9.14 6.39 Z" />
    </Svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="3.8" />
      <path d="M12 3.4v1.8M12 18.8v1.8M3.4 12h1.8M18.8 12h1.8M6 6l1.3 1.3M16.7 16.7 18 18M18 6l-1.3 1.3M7.3 16.7 6 18" />
    </Svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M19.4 14.6A7.6 7.6 0 0 1 9.4 4.6a7.6 7.6 0 1 0 10 10z" />
    </Svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 11.2v5M12 8v.4" />
    </Svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5.4 12.8l4.2 4.2L18.6 7.4" />
    </Svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4.6 20.4 19.4H3.6z" />
      <path d="M12 10v4.2M12 16.9v.5" />
    </Svg>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.4 5.6A2.4 2.4 0 0 1 6.8 3.2H19v14.6H6.8a2.4 2.4 0 0 0-2.4 2.4z" />
      <path d="M4.4 20.2a2.4 2.4 0 0 1 2.4-2.4H19v2.4H6.8" />
    </Svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="11" cy="11" r="6.4" />
      <path d="M15.7 15.7 20 20" />
    </Svg>
  );
}

export function BookmarkIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7 4.4h10v15.2L12 16.4l-5 3.2z" />
    </Svg>
  );
}

export function BookmarkFilledIcon(props: IconProps) {
  return (
    <Svg fill="currentColor" stroke="none" {...props}>
      <path d="M7 4.4h10v15.2L12 16.4l-5 3.2z" />
    </Svg>
  );
}

/** ساعة رملية/عدّاد: دائرة بسهمين — بيتستخدم لمؤقت الصلاة. */
export function TimerIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="13" r="7.4" />
      <path d="M12 9.4V13l2.4 1.6" />
      <path d="M9.6 3.4h4.8" />
    </Svg>
  );
}

export function ShareIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 15.4V4.4" />
      <path d="M8.2 8.2 12 4.4l3.8 3.8" />
      <path d="M5.2 13.4v5.2a1.4 1.4 0 0 0 1.4 1.4h10.8a1.4 1.4 0 0 0 1.4-1.4v-5.2" />
    </Svg>
  );
}

export function ListenIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.4 14.6v-2.2a7.6 7.6 0 0 1 15.2 0v2.2" />
      <path d="M4.4 14.2h1.8a1.4 1.4 0 0 1 1.4 1.4v3.2a1.4 1.4 0 0 1-1.4 1.4H4.4z" />
      <path d="M19.6 14.2h-1.8a1.4 1.4 0 0 0-1.4 1.4v3.2a1.4 1.4 0 0 0 1.4 1.4h1.8z" />
    </Svg>
  );
}

export function StopIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="6.4" y="6.4" width="11.2" height="11.2" rx="1.6" />
    </Svg>
  );
}

export function ListIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4.6 7h14.8M4.6 12h14.8M4.6 17h9.4" />
    </Svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8.4 5.6 18.6 12 8.4 18.4z" />
    </Svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9.2 5.6v12.8M14.8 5.6v12.8" />
    </Svg>
  );
}

/** تنزيل: سهم لتحت على قاعدة — بيستخدم في زر تنزيل الصوت. */
export function DownloadIcon(props: IconProps) {
  return (
    <svg
      width={props.size ?? 20}
      height={props.size ?? 20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 4v10" />
      <path d="m7.5 10 4.5 4.5 4.5-4.5" />
      <path d="M5 19h14" />
    </svg>
  );
}
