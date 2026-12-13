import { useMemo, useState } from 'react';
import { HOUR_IDS, displayDigits, formatDate, formatNumber, getHourSummary, localizedText } from '../core';
import { shorten } from '../core/today/verse';
import { MAX_MARKS } from '../core/marks/store';
import { filterMarks } from '../core/marks/filter';
import type { Mark } from '../core/marks/store';
import { AppHeader } from '../components/AppHeader';
import { BookmarkFilledIcon, BookmarkIcon } from '../components/icons';
import { NoteSheet } from '../components/NoteSheet';
import { VerseShareSheet } from '../components/VerseShareSheet';
import type { VerseImageInput } from '../platform/share';
import { useT } from '../hooks/useT';
import { navigate, goBack } from '../router';
import { useMarks, useMarksActions, useSettings } from '../state/AppState';
import { copyText, shareText } from '../platform/textShare';

/**
 * صفحة التحديدات: كل اللي اتعلّم بالقلم الفسفوري في مكان واحد، بنوته،
 * وبيفتح القارئ على نفس السطر. مفيش قايمة تانية للمحفوظ: السطر المحفوظ
 * القديم بقى تحديد على الفقرة كلها وقت التحميل.
 */
export function FavoritesScreen() {
  const t = useT();
  const { language } = useSettings();
  const marks = useMarks();
  const { remove, clear, setNote, setName, toggleStar } = useMarksActions();
  const [status, setStatus] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [editing, setEditing] = useState<Mark | null>(null);
  // تسمية الإشارة: خانة تانية في نفس الورقة، عشان الإشارة يبقى لها اسم يعرفها بيه.
  const [renaming, setRenaming] = useState<Mark | null>(null);
  // فلتر المفضلة: بيوري النجوم بس.
  const [starredOnly, setStarredOnly] = useState(false);
  const [shareInput, setShareInput] = useState<VerseImageInput | null>(null);
  const [shareName, setShareName] = useState('agpeya-mark.png');
  // قايمة «⋯» لكل سطر: بتفتح زراير المشاركة النصية والمسح بعيد عن الأزرار الأساسية.
  const [moreOpen, setMoreOpen] = useState<string | null>(null);
  // البحث بين التحديدات والملاحظات: القايمة بتكبر مع الوقت، والبحث بيوصل للسطر على طول.
  const [query, setQuery] = useState('');

  // ترتيب الكتاب: الساعة زي ما هي في الأجبية، وبعدها القسم والفقرة.
  // التحديد الجديد بيروح مكانه في الصلاة، مش فوق القايمة.
  const ordered = useMemo(
    () =>
      [...marks].sort((a, b) => {
        // المفضلة فوق، وبعدها ترتيب الكتاب زي ما هو.
        if (a.starred !== b.starred) return a.starred ? -1 : 1;
        const byHour = HOUR_IDS.indexOf(a.hourId) - HOUR_IDS.indexOf(b.hourId);
        if (byHour !== 0) return byHour;
        if (a.sectionIndex !== b.sectionIndex) return a.sectionIndex - b.sectionIndex;
        if (a.paragraphIndex !== b.paragraphIndex) return a.paragraphIndex - b.paragraphIndex;
        return a.start - b.start;
      }),
    [marks],
  );

  const visible = useMemo(() => {
    const nameOf = (hourId: Mark['hourId']) => {
      const summary = getHourSummary(hourId);
      return summary ? localizedText(summary.name, language) : '';
    };
    const found = filterMarks(ordered, query, (mark) => ({
      name: mark.name ?? '',
      quote: mark.quote,
      note: mark.note ?? '',
      hourName: nameOf(mark.hourId),
      sectionTitle: mark.sectionTitle[language] ?? mark.sectionTitle.ar ?? '',
    }));
    return starredOnly ? found.filter((mark) => mark.starred) : found;
  }, [ordered, query, language, starredOnly]);

  // الأرقام العربي-هندي الصغيرة (خصوصًا ٥) بتتشابه مع ٠ في الخط الصغير،
  // وده رقم حقيقي على الشاشة، فبنكتبه بالحروف لحد عشرة.
  const AR_COUNT_WORDS: Record<number, string> = {
    1: 'تحديد واحد',
    2: 'تحديدان',
    3: 'ثلاثة تحديدات',
    4: 'أربعة تحديدات',
    5: 'خمسة تحديدات',
    6: 'ستة تحديدات',
    7: 'سبعة تحديدات',
    8: 'ثمانية تحديدات',
    9: 'تسعة تحديدات',
    10: 'عشرة تحديدات',
  };
  // الرقم اللي في العنوان بيتبع الفلتر: «الكل» بيعدّ كل التحديدات،
  // و«المفضلة» بيعدّ اللي في المفضلة بس، عشان الرقم ما يبقاش مضلّل.
  const shownCount = starredOnly ? marks.filter((mark) => mark.starred).length : marks.length;
  const countLabel =
    language === 'ar' && shownCount <= 10
      ? (AR_COUNT_WORDS[shownCount] ?? t('marksCountOne'))
      : shownCount === 1
        ? t('marksCountOne')
        : shownCount === 2
          ? t('marksCountTwo')
          : shownCount <= 10
            ? t('marksCountFew', { n: shownCount })
            : t('marksCount', { n: shownCount });

  return (
    <div className="screen screen--favorites">
      <AppHeader
        onBack={goBack}
        backLabel={t('a11yBack')}
        title={t('marksTitle')}
        subtitle={shownCount ? countLabel : undefined}
      />

      <p className="favorites__lead">{t('marksLead')}</p>

      <button
        type="button"
        className="continue favorites__memorize"
        onClick={() => navigate({ name: 'memorize' })}
      >
        <span className="continue__label">{t('memorizeTitle')}</span>
        <span className="continue__row">‹</span>
      </button>

      {marks.length > 1 ? (
        <input
          className="search__field favorites__search"
          type="search"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={t('marksSearchPlaceholder')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t('marksSearchPlaceholder')}
        />
      ) : null}

      {query.trim() && marks.length > 0 ? (
        <p className="search__meta" role="status">
          {visible.length === 0
            ? t('marksSearchNoMatch')
            : t('marksSearchResults', {
                n: formatNumber(visible.length, language),
                total: formatNumber(marks.length, language),
              })}
        </p>
      ) : null}

      {status ? (
        <p className="favorites__status" role="status">
          {status}
        </p>
      ) : null}

      {marks.length > 0 ? (
        <div className="fav__filters" role="group" aria-label={t('marksStarredOnly')}>
          <button
            type="button"
            className={`fav__chip${starredOnly ? '' : ' fav__chip--on'}`}
            aria-pressed={!starredOnly}
            onClick={() => setStarredOnly(false)}
          >
            {t('marksAll')}
          </button>
          <button
            type="button"
            className={`fav__chip${starredOnly ? ' fav__chip--on' : ''}`}
            aria-pressed={starredOnly}
            onClick={() => setStarredOnly(true)}
          >
            {t('marksStarredOnly')}
          </button>
        </div>
      ) : null}

      {marks.length > 0 && visible.length === 0 && starredOnly ? (
        <p className="favorites__status">{t('marksNoStarred')}</p>
      ) : null}

      {marks.length === 0 ? (
        <div className="favorites__empty">
          <p>{t('marksEmpty')}</p>
          <button type="button" className="link-btn link-btn--tap" onClick={() => navigate({ name: 'day' })}>
            {t('marksEmptyAction')}
          </button>
        </div>
      ) : (
        <ul className="favorites">
          {visible.map((mark) => {
            const summary = getHourSummary(mark.hourId);
            const hourName = summary ? localizedText(summary.name, language) : '';
            const sectionTitle = mark.sectionTitle[language] ?? mark.sectionTitle.ar ?? '';
            const latin = mark.lang === 'en';
            return (
              <li className="fav" key={mark.id}>
                <button
                  type="button"
                  className="fav__open"
                  onClick={() => navigate({ name: 'hour', hourId: mark.hourId, section: mark.sectionIndex, mark: mark.id })}
                >
                  {mark.name ? <span className="fav__name">{mark.name}</span> : null}
                  <span className="fav__where">
                    {hourName}
                    {sectionTitle ? ` · ${sectionTitle}` : ''}
                    {summary ? ` · ${t('sectionLabel', { n: mark.sectionIndex + 1, total: summary.sectionCount })}` : ''}
                  </span>
                  <span className="fav__text" lang={latin ? 'en' : 'ar'} dir={latin ? 'ltr' : 'rtl'}>
                    {latin ? '\u201c' : '\u00ab'}
                    <mark className="hl">{displayDigits(mark.quote, language)}</mark>
                    {latin ? '\u201d' : '\u00bb'}
                  </span>
                  <span className="fav__meta">{t('marksSavedAt', { date: formatDate(mark.savedAt, language) })}</span>
                </button>
                {mark.note ? (
                  <p className="fav__note" lang={language === 'en' ? 'en' : 'ar'} dir={language === 'en' ? 'ltr' : 'rtl'}>
                    {mark.note}
                  </p>
                ) : null}
                <div className="fav__actions">
                  <button
                    type="button"
                    className={`link-btn link-btn--tap fav__star${mark.starred ? ' fav__star--on' : ''}`}
                    aria-pressed={mark.starred}
                    aria-label={mark.starred ? t('marksUnstar') : t('marksStar')}
                    onClick={() => toggleStar(mark.id)}
                  >
                    {mark.starred ? <BookmarkFilledIcon size={15} /> : <BookmarkIcon size={15} />}
                    <span>{mark.starred ? t('marksUnstar') : t('marksStar')}</span>
                  </button>
                  <button
                    type="button"
                    className="link-btn link-btn--tap"
                    onClick={async () => {
                      const ok = await copyText(displayDigits(mark.quote, language));
                      setStatus(ok ? t('marksCopied') : t('marksCopyFailed'));
                    }}
                  >
                    {t('marksCopy')}
                  </button>
                  <button
                    type="button"
                    className="link-btn link-btn--tap"
                    onClick={() => {
                      const text = displayDigits(mark.quote, language).trim();
                      if (!text) return;
                      setShareName(`agpeya-mark-${mark.id}.png`);
                      setShareInput({
                        text,
                        language: mark.lang,
                        header: hourName,
                        sectionTitle,
                        slotLabel: t('marksTitle'),
                        reference: sectionTitle ? `${hourName} · ${sectionTitle}` : hourName,
                        appName: t('appName'),
                      });
                    }}
                  >
                    {t('marksShareImage')}
                  </button>
                  <button type="button" className="link-btn link-btn--tap" onClick={() => setEditing(mark)}>
                    {mark.note ? t('noteEdit') : t('noteAdd')}
                  </button>
                  <button
                    type="button"
                    className="link-btn link-btn--tap fav__more"
                    aria-expanded={moreOpen === mark.id}
                    aria-label={t('marksMore')}
                    title={t('marksMore')}
                    onClick={() => setMoreOpen(moreOpen === mark.id ? null : mark.id)}
                  >
                    <span aria-hidden="true">⋯</span>
                  </button>
                </div>
                {moreOpen === mark.id ? (
                  <div className="fav__actions fav__actions--more">
                    <button
                      type="button"
                      className="link-btn link-btn--tap"
                      onClick={async () => {
                        const result = await shareText(displayDigits(mark.quote, language), t('appName'));
                        setStatus(
                          result === 'shared'
                            ? t('marksShared')
                            : result === 'cancelled'
                              ? null
                              : t('marksShareFailed'),
                        );
                      }}
                    >
                      {t('marksShare')}
                    </button>
                    <button type="button" className="link-btn link-btn--tap" onClick={() => setRenaming(mark)}>
                      {mark.name ? t('marksRenameEdit') : t('marksRename')}
                    </button>
                    <button
                      type="button"
                      className="link-btn link-btn--tap fav__remove"
                      aria-label={t('marksRemoveMark', { text: displayDigits(shorten(mark.quote, 40), language) })}
                      onClick={() => {
                        remove(mark.id);
                        setStatus(t('marksRemoved'));
                      }}
                    >
                      {t('marksRemove')}
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {marks.length >= MAX_MARKS - 50 ? (
        <p className="favorites__cap">{t('marksCapNote', { n: formatNumber(MAX_MARKS, language) })}</p>
      ) : null}

      {marks.length > 0 ? (
        confirming ? (
          <div className="confirm" role="alertdialog" aria-label={t('marksClear')}>
            <p className="confirm__title">{t('marksClear')}</p>
            <p className="confirm__body">{t('marksClearConfirm')}</p>
            <div className="confirm__actions">
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  clear();
                  setConfirming(false);
                  setStatus(t('marksRemoved'));
                }}
              >
                {t('confirm')}
              </button>
              <button type="button" className="btn" onClick={() => setConfirming(false)}>
                {t('cancel')}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="link-btn link-btn--tap favorites__clear" onClick={() => setConfirming(true)}>
            {t('marksClear')}
          </button>
        )
      ) : null}

      <VerseShareSheet
        open={shareInput !== null}
        input={shareInput}
        filename={shareName}
        onClose={() => setShareInput(null)}
      />

      <NoteSheet
        open={editing !== null}
        title={t('noteEditTitle')}
        label={t('noteLabel')}
        placeholder={t('notePlaceholder')}
        quote={editing?.quote ?? ''}
        initial={editing?.note ?? ''}
        saveLabel={t('save')}
        cancelLabel={t('cancel')}
        onSave={(note) => {
          if (!editing) return;
          setNote(editing.id, note);
          setEditing(null);
          setStatus(t('noteSaved'));
        }}
        onCancel={() => setEditing(null)}
      />

      <NoteSheet
        open={renaming !== null}
        title={t('marksRenameTitle')}
        label={t('marksNameLabel')}
        placeholder={t('marksNamePlaceholder')}
        quote={renaming?.quote ?? ''}
        initial={renaming?.name ?? ''}
        saveLabel={t('save')}
        cancelLabel={t('cancel')}
        onSave={(name) => {
          if (!renaming) return;
          setName(renaming.id, name);
          setRenaming(null);
          setStatus(t('marksNameSaved'));
        }}
        onCancel={() => setRenaming(null)}
      />
    </div>
  );
}
