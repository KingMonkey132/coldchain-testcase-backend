import { v4 as uuidv4 } from 'uuid';

/**
 * Server-Sent Events (SSE) Broker for real-time telemetry, alerts, and work orders.
 */
class SseBroker {
  constructor() {
    this.clients = new Map();
  }

  addClient(res, filter = {}) {
    const clientId = uuidv4();
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    this.clients.set(clientId, { res, filter });
    this.sendToClient(res, 'connected', {
      clientId,
      timestamp: new Date().toISOString(),
    });

    const heartbeat = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        this.removeClient(clientId);
      }
    }, 25000);

    res.on('close', () => {
      clearInterval(heartbeat);
      this.removeClient(clientId);
    });

    return clientId;
  }

  removeClient(clientId) {
    this.clients.delete(clientId);
  }

  sendToClient(res, event, data) {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  broadcast(event, data, deviceId = null) {
    for (const [clientId, client] of this.clients.entries()) {
      if (client.filter.deviceId && deviceId && client.filter.deviceId !== deviceId) {
        continue;
      }
      try {
        this.sendToClient(client.res, event, data);
      } catch {
        this.removeClient(clientId);
      }
    }
  }

  getClientCount() {
    return this.clients.size;
  }
}

export const sseBroker = new SseBroker();
