export function scheduleInRealTime(callback: () => void, delay: number) {
  const timer = window.setTimeout(callback, delay);
  return () => window.clearTimeout(timer);
}

// The debug clock keeps movement, sprite frames and scene waits on the same
// timeline. The production overlay uses Motion and browser timing as usual.
export class MascotPlayback {
  private realStart = performance.now();
  private sceneStart = this.realStart;
  private rate = 1;
  private phaseStart = this.sceneStart;
  private listeners = new Set<(seek: boolean) => void>();
  private stopAtStart?: () => void;

  now = () => Math.max(this.phaseStart, this.sceneStart + (performance.now() - this.realStart) * this.rate);

  markPhase() {
    this.phaseStart = this.now();
    if (this.rate < 0) this.setRate(0);
  }

  step(direction: number) {
    this.update(0, Math.max(this.phaseStart, this.now() + direction * 1000 / 60), true);
  }

  restart() {
    this.update(0, this.phaseStart, true);
  }

  setRate(rate: number) {
    const now = this.now();
    if (rate < 0 && now <= this.phaseStart) rate = 0;
    if (rate !== this.rate) this.update(rate, now, rate === 0);
  }

  private update(rate: number, position: number, seek: boolean) {
    this.stopAtStart?.();
    this.sceneStart = position;
    this.realStart = performance.now();
    this.rate = rate;
    if (rate < 0) {
      this.stopAtStart = scheduleInRealTime(() => this.update(0, this.phaseStart, true), Math.ceil((position - this.phaseStart) / -rate));
    }
    this.listeners.forEach(listener => listener(seek));
  }

  get speed() { return this.rate; }

  subscribe(listener: (seek: boolean) => void) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  schedule = (callback: () => void, delay: number) => {
    const deadline = this.now() + delay;
    let cancelTimer: (() => void) | undefined;
    const armTimer = () => {
      cancelTimer?.();
      if (this.rate < 0 || (!this.rate && this.now() < deadline)) return;
      cancelTimer = scheduleInRealTime(() => {
        if (this.now() < deadline) { armTimer(); return; }
        unsubscribe();
        callback();
      }, Math.ceil(Math.max(0, deadline - this.now()) / (this.rate || 1)));
    };
    const unsubscribe = this.subscribe(armTimer);
    armTimer();
    return () => { cancelTimer?.(); unsubscribe(); };
  };

  driver = (update: (timestamp: number) => void) => {
    const start = this.now();
    const tick = () => update(Math.max(start, this.now()));
    let request = 0;
    let unsubscribe: (() => void) | undefined;
    const cancelFrame = () => { cancelAnimationFrame(request); request = 0; };
    const queueFrame = () => {
      if (!this.rate) { cancelFrame(); return; }
      if (!request) request = requestAnimationFrame(() => {
        request = 0;
        tick();
        if (unsubscribe) queueFrame();
      });
    };
    return {
      now: this.now,
      start: () => {
        unsubscribe ??= this.subscribe(seek => {
          if (seek) tick();
          queueFrame();
        });
        queueFrame();
      },
      stop: () => { cancelFrame(); unsubscribe?.(); unsubscribe = undefined; },
    };
  };
}
