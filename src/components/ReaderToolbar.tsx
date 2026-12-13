import { formatNumber } from '../core';
import { FontStepper } from './FontStepper';
import { IconButton } from './IconButton';
import { Segmented } from './Segmented';
import { ArrowUpIcon, BookmarkFilledIcon, BookmarkIcon, MoonIcon, SearchIcon, ShareIcon, SunIcon, TimerIcon } from './icons';
import { useIsDark } from '../hooks/useIsDark';
import { useT } from '../hooks/useT';
import { useSettings, useSettingsActions } from '../state/AppState';

interface ReaderToolbarProps {
  /** القسم الحالي (0-based) والإجمالي، لعرض العدّاد. */
  index: number;
  total: number;
  /** حفظ السطر اللي عند علامة القراءة؛ غيابه يعني الشاشة مابتحفظش. */
  onSaveLine?: () => void;
  lineSaved?: boolean;
  /** مشاركة القسم الحالي كصورة؛ غيابه يعني الشاشة مابتشاركش. */
  onShare?: () => void;
  /** رجوع لأول الصلاة؛ بيظهر في الشريط من أول ما تدخل. */
  onBackToTop?: () => void;
  /** بحث جوه نص الساعة الحالية؛ غيابه يعني الشاشة مابتدوّرش. */
  onSearch?: () => void;
  /** البحث مفتوح؟ */
  searchOpen?: boolean;
  /** مؤقت «صلّي معايا»؛ غيابه يعني الشاشة ماعندهاش مؤقت. */
  onTimer?: () => void;
  /** المؤقت شغال؟ */
  timerOn?: boolean;
}

/** شريط القراءة: لغة، حجم خط، مظهر، حفظ السطر، وعدّاد الموضع. */
export function ReaderToolbar({
  index,
  total,
  onSaveLine,
  lineSaved = false,
  onShare,
  onBackToTop,
  onSearch,
  searchOpen = false,
  onTimer,
  timerOn = false,
}: ReaderToolbarProps) {
  const t = useT();
  const { language, fontStep } = useSettings();
  const { setLanguage, increaseFontStep, decreaseFontStep, setThemeMode } = useSettingsActions();
  const isDark = useIsDark();

  return (
    <div className="reader-toolbar" role="toolbar" aria-label={t('readerTools')}>
      <Segmented
        ariaLabel={t('a11yLanguage')}
        className="reader-toolbar__lang"
        value={language}
        onChange={setLanguage}
        options={[
          { value: 'ar', label: t('arabic'), ariaLabel: t('arabic') },
          { value: 'en', label: t('english'), ariaLabel: t('english') },
        ]}
      />
      <FontStepper
        fontStep={fontStep}
        onDecrease={decreaseFontStep}
        onIncrease={increaseFontStep}
        decreaseLabel={t('a11yDecreaseFont')}
        increaseLabel={t('a11yIncreaseFont')}
      />
      {onSaveLine ? (
        <IconButton
          label={lineSaved ? t('a11yLineSaved') : t('a11ySaveLine')}
          onClick={onSaveLine}
          pressed={lineSaved}
        >
          {lineSaved ? <BookmarkFilledIcon size={16} /> : <BookmarkIcon size={16} />}
        </IconButton>
      ) : null}
      {onShare ? (
        <IconButton label={t('a11yShareSection')} onClick={onShare}>
          <ShareIcon size={16} />
        </IconButton>
      ) : null}
      {onSearch ? (
        <IconButton label={t('readerSearch')} onClick={onSearch} pressed={searchOpen}>
          <SearchIcon size={16} />
        </IconButton>
      ) : null}
      {onTimer ? (
        <IconButton label={t('timerTitle')} onClick={onTimer} pressed={timerOn}>
          <TimerIcon size={16} />
        </IconButton>
      ) : null}
      <IconButton label={t('a11yToggleTheme')} onClick={() => setThemeMode(isDark ? 'light' : 'dark')}>
        {isDark ? <SunIcon /> : <MoonIcon />}
      </IconButton>
      {onBackToTop ? (
        <IconButton label={t('a11yBackToTop')} onClick={onBackToTop}>
          <ArrowUpIcon size={16} />
        </IconButton>
      ) : null}
      <span className="reader-toolbar__count" aria-label={t('dayProgress', { done: index + 1, total })}>
        {/* عزل اتجاهي حوالين العدّاد: الشرطة المايلة بين رقمين علامة محايدة، فبدون عزل
            الرقمين بيتقلبوا لو العين مشيت من الشمال لليمين. */}
        {`\u2066${formatNumber(index + 1, language)}\u200e/\u200e${formatNumber(total, language)}\u2069`}
      </span>
    </div>
  );
}
