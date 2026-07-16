import { EventEmitter } from "node:events";

const globalBus = globalThis as unknown as { hooklabEventBus?: EventEmitter };
export const eventBus = globalBus.hooklabEventBus ?? new EventEmitter();
eventBus.setMaxListeners(100);
globalBus.hooklabEventBus = eventBus;

export function publishEvent(payload: unknown) {
  eventBus.emit("event", JSON.stringify(payload));
}
