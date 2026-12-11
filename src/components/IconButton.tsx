import type { ReactNode } from 'react';

interface IconButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
  pressed?: boolean;
  variant?: 'ghost' | 'outline';
  className?: string;
}

export function IconButton({
  label,
  onClick,
  children,
  disabled = false,
  pressed,
  variant = 'ghost',
  className,
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={['icon-btn', variant === 'outline' ? 'icon-btn--outline' : '', className ?? '']
        .filter(Boolean)
        .join(' ')}
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
