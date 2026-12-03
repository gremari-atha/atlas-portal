export class ServerClock {
  private server = 0;
  private start = 0;
  constructor(private monotonic = () => performance.now()) {}
  observe(serverTime: string, requestStarted = this.monotonic()) {
    const server = Date.parse(serverTime);
    if (!Number.isFinite(server)) throw new Error("Invalid server time");
    this.server = server;
    this.start = requestStarted;
  }
  now() {
    return this.server + Math.max(0, this.monotonic() - this.start);
  }
  remaining(deadline: string | null | undefined) {
    return deadline ? Math.max(0, Date.parse(deadline) - this.now()) : 0;
  }
}
