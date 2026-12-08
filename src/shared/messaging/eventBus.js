import { EventEmitter } from 'node:events';

/**
 * In-process EventBus simulating RabbitMQ topic exchanges with retry and DLQ tracking.
 * Topics: telemetry.received, alert.triggered, workorder.created, workorder.updated
 */
class EventBus {
  constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(50);
    this.dlq = [];
    this.stats = {
      published: 0,
      processed: 0,
      retried: 0,
      deadLettered: 0,
    };
  }

  subscribe(topic, handler, { maxRetries = 2 } = {}) {
    const wrapped = async (payload) => {
      let attempt = 0;
      while (attempt <= maxRetries) {
        try {
          await handler(payload);
          this.stats.processed += 1;
          return;
        } catch (err) {
          attempt += 1;
          if (attempt <= maxRetries) {
            this.stats.retried += 1;
          } else {
            this.stats.deadLettered += 1;
            this.dlq.push({
              topic,
              payload,
              error: err?.message || String(err),
              failedAt: new Date().toISOString(),
            });
          }
        }
      }
    };
    this.emitter.on(topic, wrapped);
    return () => this.emitter.off(topic, wrapped);
  }

  publish(topic, payload) {
    this.stats.published += 1;
    const envelope = {
      topic,
      timestamp: new Date().toISOString(),
      data: payload,
    };
    this.emitter.emit(topic, envelope);
    return envelope;
  }

  getMetrics() {
    return {
      ...this.stats,
      dlqSize: this.dlq.length,
    };
  }

  getDlq() {
    return [...this.dlq];
  }

  reset() {
    this.dlq = [];
    this.stats = { published: 0, processed: 0, retried: 0, deadLettered: 0 };
  }
}

export const eventBus = new EventBus();
