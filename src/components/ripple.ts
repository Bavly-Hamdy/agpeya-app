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
