import type { ExerciseDifficulty } from '../../utils/exerciseUtils';

export const DIFFICULTY_BADGE_CLASSES: Record<ExerciseDifficulty, string> = {
  basic: 'bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 border-emerald-500/35',
  standard: 'bg-amber-500/15 text-amber-950 dark:text-amber-200 border-amber-500/40',
  exam: 'bg-rose-500/15 text-rose-900 dark:text-rose-200 border-rose-500/35',
};

export function scrollElementIntoViewSafe(el: HTMLElement | null): void {
  if (!el) return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}
