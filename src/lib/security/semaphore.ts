// Pure counted semaphore with a bounded FIFO wait queue and per-waiter
// timeout. IMPORT-FREE on purpose: active/probe-semaphore.mjs loads this
// file directly via Node type-stripping (this repo's no-test-runner
// convention), which breaks the moment a runtime import appears.
//
// Semantics: up to maxConcurrent holders at once; the next maxQueue callers
// wait FIFO up to maxWaitMs; anyone beyond that (or who times out waiting)
// gets SemaphoreRejection. State is module-instance-local, so on Vercel
// Fluid Compute the cap is PER WARM INSTANCE — deliberate: the job is to
// protect each process from pile-up, not to be a distributed rate limiter.

export interface SemaphoreConfig {
  maxConcurrent: number;
  maxQueue: number;
  maxWaitMs: number;
}

export class SemaphoreRejection extends Error {
  readonly kind: "queue_full" | "wait_timeout";

  constructor(kind: "queue_full" | "wait_timeout") {
    super(kind === "queue_full" ? "Semaphore queue is full." : "Timed out waiting for a semaphore slot.");
    this.name = "SemaphoreRejection";
    this.kind = kind;
  }
}

interface Waiter {
  resolve: (release: () => void) => void;
  reject: (error: SemaphoreRejection) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class CountedSemaphore {
  private active = 0;
  private queue: Waiter[] = [];
  private readonly cfg: SemaphoreConfig;

  constructor(cfg: SemaphoreConfig) {
    this.cfg = cfg;
  }

  get activeCount(): number {
    return this.active;
  }

  get queuedCount(): number {
    return this.queue.length;
  }

  private makeRelease(): () => void {
    let released = false;
    return () => {
      if (released) return; // idempotent — a double release must not free two slots
      released = true;
      const next = this.queue.shift();
      if (next) {
        // Hand the slot straight to the next waiter: active count unchanged.
        clearTimeout(next.timer);
        next.resolve(this.makeRelease());
      } else {
        this.active--;
      }
    };
  }

  acquire(): Promise<() => void> {
    if (this.active < this.cfg.maxConcurrent) {
      this.active++;
      return Promise.resolve(this.makeRelease());
    }
    if (this.queue.length >= this.cfg.maxQueue) {
      return Promise.reject(new SemaphoreRejection("queue_full"));
    }
    return new Promise<() => void>((resolve, reject) => {
      const waiter: Waiter = {
        resolve,
        reject,
        timer: setTimeout(() => {
          const idx = this.queue.indexOf(waiter);
          if (idx >= 0) this.queue.splice(idx, 1);
          reject(new SemaphoreRejection("wait_timeout"));
        }, this.cfg.maxWaitMs),
      };
      // NOTE: deliberately not unref()'d. In the real server the event loop
      // is already kept alive by the HTTP listener regardless, so unref()
      // buys nothing there — but it DOES break this module's own Node-probe
      // test harness (active/probe-semaphore.mjs): once nothing else keeps
      // an isolated Node process alive, an unref'd timer never fires and the
      // awaited rejection hangs, which Node force-exits as an "unsettled
      // top-level await" (exit 13) instead of letting the timeout resolve.
      this.queue.push(waiter);
    });
  }
}
