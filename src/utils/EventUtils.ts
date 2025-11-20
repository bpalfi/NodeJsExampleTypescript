import { EventEmitter } from 'events';

/**
 * EventUtils — Typed EventEmitter helpers and a small EventBus.
 */

// Typed mapping of event names to payload types
export type EventMap = Record<string, any>;

export class EventBus<E extends EventMap = Record<string, any>> {
  private emitter = new EventEmitter();

  /** Register a persistent listener for an event */
  on<K extends keyof E & string>(event: K, listener: (payload: E[K]) => void): this {
    this.emitter.on(event, listener as any);
    return this;
  }

  /** Register a one-time listener for an event */
  once<K extends keyof E & string>(event: K, listener: (payload: E[K]) => void): this {
    this.emitter.once(event, listener as any);
    return this;
  }

  /** Remove a specific listener */
  off<K extends keyof E & string>(event: K, listener: (payload: E[K]) => void): this {
    this.emitter.off(event, listener as any);
    return this;
  }

  /** Emit an event with typed payload */
  emit<K extends keyof E & string>(event: K, payload: E[K]): boolean {
    return this.emitter.emit(event, payload);
  }

  /** Remove all listeners (optionally for a specific event) */
  removeAllListeners<K extends keyof E & string>(event?: K): this {
    if (event) this.emitter.removeAllListeners(event);
    else this.emitter.removeAllListeners();
    return this;
  }

  /** Number of listeners for event */
  listenerCount<K extends keyof E & string>(event: K): number {
    return this.emitter.listenerCount(event);
  }
}

/**
 * Wait for the next occurrence of an event on an EventEmitter-like object.
 * Includes optional timeout (ms) after which the promise rejects.
 */
export function waitFor<T = unknown>(
  emitter: { once: (event: string, cb: (payload: T) => void) => any; off?: (event: string, cb: (payload: T) => void) => any },
  event: string,
  timeoutMs?: number
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let timer: NodeJS.Timeout | undefined;

    const onEvent = (payload: T) => {
      if (timer) clearTimeout(timer);
      cleanup();
      resolve(payload);
    };

    const onTimeout = () => {
      cleanup();
      reject(new Error(`Timed out waiting for event: ${event}`));
    };

    const cleanup = () => {
      if (typeof emitter.off === 'function') emitter.off(event, onEvent);
    };

    emitter.once(event, onEvent);
    if (timeoutMs != null) {
      timer = setTimeout(onTimeout, timeoutMs);
    }
  });
}

// Convenience re-exports
export { EventEmitter };
