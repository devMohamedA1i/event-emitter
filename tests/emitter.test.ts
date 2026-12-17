import { describe, expect, it, vi } from 'vitest';
import { TypedEmitter } from '../src/index';

type Events = { ping: { n: number }; pong: string };

describe('TypedEmitter', () => {
  it('delivers typed payloads and unsubscribes', async () => {
    const emitter = new TypedEmitter<Events>();
    const handler = vi.fn();
    const off = emitter.on('ping', handler);
    await emitter.emit('ping', { n: 1 });
    expect(handler).toHaveBeenCalledWith({ n: 1 });
    off();
    await emitter.emit('ping', { n: 2 });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('once fires a single time', async () => {
    const emitter = new TypedEmitter<Events>();
    const handler = vi.fn();
    emitter.once('pong', handler);
    await emitter.emit('pong', 'a');
    await emitter.emit('pong', 'b');
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('honors AbortSignal and listener timeouts', async () => {
    const emitter = new TypedEmitter<Events>();
    const ac = new AbortController();
    const handler = vi.fn();
    emitter.on('ping', handler, { signal: ac.signal });
    ac.abort();
    await emitter.emit('ping', { n: 1 });
    expect(handler).not.toHaveBeenCalled();

    const slow = new TypedEmitter<Events>();
    slow.on('ping', async () => { await new Promise((r) => setTimeout(r, 50)); }, { timeoutMs: 5 });
    await expect(slow.emit('ping', { n: 1 })).rejects.toThrow(/timed out/);
  });
});
