import type { ReactNode } from 'react';
import { AlertIcon, InfoIcon } from './icons';

interface BannerProps {
  tone?: 'info' | 'warning';
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}

export function Banner({ tone = 'info', children, action }: BannerProps) {
  return (
    <div className={['banner', `banner--${tone}`].join(' ')} role="status">
      <span className="banner__icon" aria-hidden="true">
        {tone === 'warning' ? <AlertIcon size={18} /> : <InfoIcon size={18} />}
      </span>
      <p className="banner__text">{children}</p>
      {action ? (
        <button type="button" className="banner__action" onClick={action.onClick}>
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
