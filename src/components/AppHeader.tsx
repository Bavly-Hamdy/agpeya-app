import type { ReactNode } from 'react';
import { BackIcon } from './icons';
import { IconButton } from './IconButton';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  onBack?: () => void;
  backLabel?: string;
  actions?: ReactNode;
  sticky?: boolean;
  /** شريط رقيق أسفل الهيدر (نسبة التقدّم مثلًا) */
  footer?: ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  eyebrow,
  onBack,
  backLabel,
  actions,
  sticky = false,
  footer,
}: AppHeaderProps) {
  return (
    <header className={['app-header', sticky ? 'app-header--sticky' : ''].filter(Boolean).join(' ')}>
      <div className="app-header__row">
        {onBack ? (
          <IconButton label={backLabel ?? 'Back'} onClick={onBack} className="icon-btn--back">
            <BackIcon size={19} />
          </IconButton>
        ) : (
          <span />
        )}
        <div className="app-header__titles">
          {eyebrow ? <p className="app-header__eyebrow">{eyebrow}</p> : null}
          <h1 className="app-header__title">{title}</h1>
          {subtitle ? <p className="app-header__subtitle">{subtitle}</p> : null}
        </div>
        <div className="app-header__actions">{actions}</div>
      </div>
      {footer ? <div className="app-header__footer">{footer}</div> : null}
    </header>
  );
}
