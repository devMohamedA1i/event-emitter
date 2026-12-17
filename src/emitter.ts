export type Handler<T = unknown> = (payload: T) => void | Promise<void>;

export interface OnOptions {
  once?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
}

interface ListenerRecord {
  handler: Handler<never>;
  once: boolean;
  timeoutMs?: number;
}

export class TypedEmitter<EventMap extends Record<string, unknown>> {
  private listeners = new Map<string, Set<ListenerRecord>>();

  on<K extends keyof EventMap & string>(event: K, handler: Handler<EventMap[K]>, options: OnOptions = {}): () => void {
    const record: ListenerRecord = {
      handler: handler as Handler<never>,
      once: options.once ?? false,
      timeoutMs: options.timeoutMs,
    };
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(record);
    if (options.signal) {
      if (options.signal.aborted) {
        this.listeners.get(event)!.delete(record);
      } else {
        options.signal.addEventListener('abort', () => {
          this.listeners.get(event)?.delete(record);
        }, { once: true });
      }
    }
    return () => { this.listeners.get(event)?.delete(record); };
  }

  once<K extends keyof EventMap & string>(event: K, handler: Handler<EventMap[K]>, options: OnOptions = {}): () => void {
    return this.on(event, handler, { ...options, once: true });
  }

  off<K extends keyof EventMap & string>(event: K, handler?: Handler<EventMap[K]>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    if (!handler) { set.clear(); return; }
    for (const record of [...set]) {
      if (record.handler === (handler as Handler<never>)) set.delete(record);
    }
  }

  listenerCount<K extends keyof EventMap & string>(event: K): number {
    return this.listeners.get(event)?.size ?? 0;
  }

  async emit<K extends keyof EventMap & string>(event: K, payload: EventMap[K]): Promise<void> {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    const snapshot = [...set];
    const errors: unknown[] = [];
    await Promise.all(snapshot.map(async (record) => {
      if (record.once) set.delete(record);
      try {
        if (record.timeoutMs !== undefined) {
          await Promise.race([
            Promise.resolve(record.handler(payload as never)),
            new Promise<never>((_, reject) => {
              setTimeout(() => reject(new Error(`listener for ${event} timed out`)), record.timeoutMs);
            }),
          ]);
        } else {
          await record.handler(payload as never);
        }
      } catch (e) {
        errors.push(e);
      }
    }));
    if (errors.length === 1) throw errors[0];
    if (errors.length > 1) throw new AggregateError(errors, `${errors.length} listeners failed for ${event}`);
  }
}
