export default class EventEmitter<T> {
  minutes: number;
  func: Function;
  running = false;
  nextRun: number; // timestamp in ms
  extra?: T[];
  progress?: number;
  dataCheckedToday: Map<string, Date> = new Map();

  constructor(minutes: number, func: Function) {
    this.func = func;
    this.minutes = minutes;
    this.updateNextRun();
  }

  updateNextRun() {
    this.nextRun = Date.now() + this.minutes * 60000;
  }

  async run() {
    try {
      await this.func.call(this);
    } catch (e) {
      console.error("EventEmitter error:", e);
    } finally {
      this.updateNextRun();
      this.running = false;
    }
  }

  check() {
    if (this.running) return;
    if (Date.now() >= this.nextRun) {
      this.running = true;
      this.run();
    }
  }
}
