import type { Controls } from '../input/controls.ts';
import { el } from './dom.ts';
import { icon } from './icons.ts';

const REACH = 56;
const SPRINT_AT = 0.74;

/** A stick that appears under your left thumb, and two buttons for the right. Push the stick into its outer ring to sprint. */
export function touchPad(controls: Controls): HTMLElement {
  const knob = el('div', 'stick-knob');
  const base = el('div', 'stick', el('div', 'stick-walk'), knob);
  const zone = el('div', 'stick-zone', base);
  let finger: number | null = null;
  let origin = { x: 0, y: 0 };

  const move = (e: PointerEvent): void => {
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    const length = Math.hypot(dx, dy);
    const push = Math.min(1, length / REACH);
    const k = length > 0 ? (push * REACH) / length : 0;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const sprint = push >= SPRINT_AT;
    base.classList.toggle('sprinting', sprint);
    const strength = push < 0.16 ? 0 : sprint ? 1 : 0.45 + (push / SPRINT_AT) * 0.55;
    Object.assign(
      controls.stick,
      length > 0 ? { x: (dx / length) * strength, y: (dy / length) * strength, sprint } : { x: 0, y: 0, sprint: false },
    );
  };
  const end = (e?: PointerEvent): void => {
    if (finger === null || (e && e.pointerId !== finger)) return;
    base.style.left = '';
    base.style.top = '';
    finger = null;
    base.classList.remove('held', 'sprinting');
    knob.style.transform = '';
    Object.assign(controls.stick, { x: 0, y: 0, sprint: false });
  };
  zone.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    e.preventDefault();
    finger = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    const box = zone.getBoundingClientRect();
    origin = { x: e.clientX, y: e.clientY };
    base.style.left = `${e.clientX - box.left}px`;
    base.style.top = `${e.clientY - box.top}px`;
    base.classList.add('held');
    move(e);
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId === finger) move(e);
  });
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', end);
  controls.onRelease = end;

  const pad = (name: 'pounce' | 'paw', label: string): HTMLElement => {
    const node = el('button', `pad pad-${name}`, icon(name), el('span', '', label));
    node.type = 'button';
    node.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      controls.press(name);
      node.classList.add('down');
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const)
      node.addEventListener(type, () => node.classList.remove('down'));
    return node;
  };
  const root = el('div', 'touch', zone, pad('paw', 'Paw'), pad('pounce', 'Pounce'));
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  return root;
}
