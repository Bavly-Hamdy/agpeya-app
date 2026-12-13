/**
 * سحب الورقة لتحت لقفلها.
 *
 * بيتفعّل من المقبض الصغير اللي فوق الورقة بس، مش من أي حتة في الورقة: لو
 * سمعنا على الورقة كلها، السحب بيبقى بيتخانق مع سكرول المحتوى جواها.
 * السحب أقل من ١١٠px بيرجّع الورقة مكانها، وأكتر منها بيقفلها.
 */
const CLOSE_DISTANCE = 110;

export function installSheetDrag(): void {
  if (typeof document === 'undefined') return;

  let panel: HTMLElement | null = null;
  let startY = 0;
  let distance = 0;
  let active = false;
  let pointerId = -1;

  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Element | null;
    if (!target || typeof target.closest !== 'function') return;
    if (!target.closest('.sheet__grab')) return;
    const found = target.closest<HTMLElement>('.sheet__panel');
    if (!found) return;
    panel = found;
    active = true;
    startY = event.clientY;
    distance = 0;
    pointerId = event.pointerId;
    found.style.transition = 'none';
  });

  document.addEventListener(
    'pointermove',
    (event) => {
      if (!active || !panel || event.pointerId !== pointerId) return;
      distance = Math.max(0, event.clientY - startY);
      panel.style.transform = `translate3d(0, ${distance}px, 0)`;
    },
    { passive: true },
  );

  const finish = (event: PointerEvent) => {
    if (!active || !panel || event.pointerId !== pointerId) return;
    const target = panel;
    const backdrop = target.parentElement;
    active = false;
    target.style.transition = 'transform 200ms var(--ease-out)';

    if (distance > CLOSE_DISTANCE) {
      target.style.transform = 'translate3d(0, 100%, 0)';
      window.setTimeout(() => {
        target.style.transition = '';
        target.style.transform = '';
        // الضغط على الخلفية هو نفس مسار الإغلاق اللي الورقة بتفهمه.
        backdrop?.click();
      }, 170);
    } else {
      target.style.transform = '';
      window.setTimeout(() => {
        target.style.transition = '';
      }, 220);
    }

    panel = null;
    distance = 0;
  };

  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);
}
