/**
 * موجة اللمس (ripple): دايرة بتطلع من مكان الصباع وبتختفي، على أي سطح بيمسك
 * `.ripple`. العنصر لازم يكون position: relative و overflow: hidden.
 */
export function spawnRipple(event: { currentTarget: HTMLElement; clientX: number; clientY: number }): void {
  const host = event.currentTarget;
  const rect = host.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 2.2;
  const span = document.createElement('span');
  span.className = 'ripple';
  span.style.width = `${size}px`;
  span.style.height = `${size}px`;
  span.style.left = `${event.clientX - rect.left - size / 2}px`;
  span.style.top = `${event.clientY - rect.top - size / 2}px`;
  host.appendChild(span);
  span.addEventListener('animationend', () => span.remove(), { once: true });
}

/**
 * نفس الموجة، بس لكل الشاشات: بدل ما كل كارت يوصّل الهاندلر بنفسه، بنسمع
 * مرة واحدة على المستند وأي عنصر في القايمة دي بياخد موجة.
 */
const RIPPLE_TARGETS = [
  '.quick__card',
  '.fav',
  '.search__hit',
  '.continue',
  '.today-teaser',
  '.row--link',
  '.card-style',
].join(',');

export function installRippleDelegate(): void {
  if (typeof document === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.addEventListener(
    'pointerdown',
    (event) => {
      const target = event.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;
      const host = target.closest<HTMLElement>(RIPPLE_TARGETS);
      if (!host) return;
      spawnRipple({ currentTarget: host, clientX: event.clientX, clientY: event.clientY });
    },
    { passive: true },
  );
}
