# sdk-event-emitter

Strongly typed async event emitter with `once`, per-listener timeouts, AbortSignal unsubscription, and aggregated error reporting. Built with TypeScript for TypeScript SDK primitives, auth, telemetry, and developer tooling, it is zero-runtime-dependency and exercised entirely offline in tests.

## Problem

Untyped emitters hide payload contracts and leak listeners. This emitter keys handlers by event name to payload types, awaits async listeners, and fails predictably.

## Quickstart

1. Install:

```bash
npm install
```

2. Use it:

```ts
import { TypedEmitter } from './src/index';
const bus = new TypedEmitter();
bus.on('ping', (p) => console.log(p));
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Emit awaits all listeners concurrently, removing `once` handlers first and racing timeouts where configured. Multiple failures aggregate into one `AggregateError`; unsubscribe handles support AbortSignal too.

## Usage

```ts
await bus.emit('ping', { n: 1 });
```

## License

Apache-2.0. See [LICENSE](LICENSE).
