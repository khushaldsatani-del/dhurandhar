/** Minimal tween/timer system driven by the engine loop (so it pauses with the game). */
export type Ease = (t: number) => number;
export const Ease = {
  linear: (t: number) => t,
  inOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t * t * t,
};

interface Job {
  elapsed: number;
  duration: number;
  update?: (t: number) => void;
  ease: Ease;
  resolve: () => void;
}

const jobs: Job[] = [];

export const Tweens = {
  /** Animate t from 0→1 over `ms`. */
  run(ms: number, update: (t: number) => void, ease: Ease = Ease.inOut): Promise<void> {
    return new Promise((resolve) => jobs.push({ elapsed: 0, duration: Math.max(1, ms), update, ease, resolve }));
  },
  wait(ms: number): Promise<void> {
    return new Promise((resolve) => jobs.push({ elapsed: 0, duration: Math.max(1, ms), ease: Ease.linear, resolve }));
  },
  tick(dtMs: number): void {
    for (let i = jobs.length - 1; i >= 0; i--) {
      const j = jobs[i];
      j.elapsed += dtMs;
      const t = Math.min(1, j.elapsed / j.duration);
      j.update?.(j.ease(t));
      if (t >= 1) {
        jobs.splice(i, 1);
        j.resolve();
      }
    }
  },
  clear(): void {
    jobs.length = 0;
  },
};

export const wait = (ms: number): Promise<void> => Tweens.wait(ms);
