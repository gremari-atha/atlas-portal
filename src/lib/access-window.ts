import { ServerClock } from "./clock";
// Owns sensitive memory and its fixed authorization bound. A generation fences
// in-flight responses across refresh, navigation and deadline cleanup.
export class AccessWindow<T> {
  private clock: ServerClock;
  private deadline = Infinity;
  private generation = 0;
  private value?: T;
  private active = false;
  constructor(private monotonic = () => performance.now()) {
    this.clock = new ServerClock(monotonic);
  }
  start(server: string, deadline: string, requestStarted = this.monotonic()) {
    const parsed = Date.parse(deadline);
    if (!Number.isFinite(parsed)) {
      this.clear();
      throw new Error("Invalid access deadline");
    }
    this.clock.observe(server, requestStarted);
    this.deadline = Math.min(this.deadline, parsed);
    this.active = true;
    this.value = undefined;
    return ++this.generation;
  }
  remaining() {
    return this.active ? Math.max(0, this.deadline - this.clock.now()) : 0;
  }
  accept(generation: number, value: T) {
    if (generation !== this.generation || this.remaining() <= 0) return false;
    this.value = value;
    return true;
  }
  read() {
    if (this.remaining() <= 0) this.clear();
    return this.value;
  }
  clear() {
    this.value = undefined;
    this.active = false;
    this.generation++;
  }
}
