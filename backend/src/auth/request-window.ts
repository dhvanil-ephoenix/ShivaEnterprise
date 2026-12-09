import { HttpException, HttpStatus } from '@nestjs/common';

/** Entries are inserted in expiry order. Memory stays bounded even with many distinct callers. */
export class RequestWindow {
  private readonly entries = new Map<string, { count: number; until: number }>();

  constructor(private readonly max: number, private readonly durationMs: number) {}

  consume(key: string, now = Date.now()) {
    for (const [id, entry] of this.entries) {
      if (now < entry.until) break;
      this.entries.delete(id);
    }
    const entry = this.entries.get(key);
    if (entry ? entry.count >= this.max : this.entries.size >= 10_000) {
      throw new HttpException('Too many requests. Try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }
    if (entry) entry.count++;
    else this.entries.set(key, { count: 1, until: now + this.durationMs });
  }
}
