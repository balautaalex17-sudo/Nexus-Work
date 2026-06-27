// UTC-day helper for the Retention Engine (server side). The pure transforms
// (streak/dailyGoal/pushTriggers) keep their own import-free copies of the day
// math so they stay node-probe checkable without a TS loader; this is the
// canonical helper for the impure boundary + actions.

/** "YYYY-MM-DD" in UTC. */
export function utcDay(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}
