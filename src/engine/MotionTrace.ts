/** A short, game-time history of a moving point. Used for echoes and flight trails. */
export interface TracePoint { x: number; y: number; time: number }

export class MotionTrace {
  private points: TracePoint[] = [];
  private previous?: TracePoint;
  private time = 0;
  private nextSample = 0;

  constructor(private readonly duration = 1100, private readonly interval = 45) {}

  reset(): void {
    this.points = [];
    this.previous = undefined;
    this.time = 0;
    this.nextSample = 0;
  }

  update(x: number, y: number, delta: number): void {
    if (![x, y, delta].every(Number.isFinite) || delta < 0) { this.reset(); return; }
    const previous = this.previous;
    // A restart, teleport or long suspension must never leave a line across the level.
    if (!previous || delta > 500 || Math.hypot(x - previous.x, y - previous.y) > Math.max(180, delta * 2)) {
      this.reset();
      this.previous = { x, y, time: 0 };
      this.points.push(this.previous);
      this.nextSample = this.interval;
      return;
    }
    this.time += delta;
    const current = { x, y, time: this.time };
    const span = current.time - previous.time;
    while (this.nextSample <= current.time && span > 0) {
      const t = (this.nextSample - previous.time) / span;
      this.points.push({
        x: previous.x + (x - previous.x) * t,
        y: previous.y + (y - previous.y) * t,
        time: this.nextSample,
      });
      this.nextSample += this.interval;
    }
    this.previous = current;
    while (this.points.length > 1 && this.points[1].time < this.time - this.duration) this.points.shift();
  }

  atAge(age: number): TracePoint | undefined {
    if (!this.previous || age < 0 || age > this.duration) return;
    const target = this.time - age;
    if (target < 0 || target < this.points[0]?.time) return;
    const points = this.points;
    const next = points.findIndex(p => p.time >= target);
    if (next === 0) return points[0];
    const right = next < 0 ? this.previous : points[next];
    const left = next < 0 ? points[points.length - 1] : points[next - 1];
    if (!left || !right) return;
    const t = right.time === left.time ? 0 : (target - left.time) / (right.time - left.time);
    return { x: left.x + (right.x - left.x) * t, y: left.y + (right.y - left.y) * t, time: target };
  }

  samples(): readonly TracePoint[] { return this.points; }
}
