import confetti from 'canvas-confetti';

export function triggerCelebrationConfetti(): void {
  if (typeof window === 'undefined') return;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  try {
    confetti({
      particleCount: 55,
      spread: 68,
      origin: {y: 0.78},
      colors: ['#4F46E5', '#059669', '#F59E0B', '#6366F1', '#10B981'],
      disableForReducedMotion: true,
    });
  } catch {
    // Gracefully ignore in restricted environments
  }
}
