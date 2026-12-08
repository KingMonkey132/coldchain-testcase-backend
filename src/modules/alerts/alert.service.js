import { v4 as uuidv4 } from 'uuid';
import { ALERT_STATUS, EVENTS } from '../../config/constants.js';
import { AppError } from '../../shared/errors/AppError.js';
import { eventBus } from '../../shared/messaging/eventBus.js';
import { sseBroker } from '../../shared/sse/sseBroker.js';
import { store } from '../../infrastructure/database/store.js';
import { alertRepository } from './alert.repository.js';

export const alertService = {
  listAlerts(filter) {
    return alertRepository.findAll(filter);
  },

  createAlertIfNotDuplicate({
    deviceId,
    deviceSerialNo,
    ruleId,
    type,
    severity,
    message,
    observedVal,
    thresholdVal,
  }) {
    const existing = alertRepository.findActiveDuplicate(deviceId, ruleId, type);
    if (existing) {
      // Update observed value on existing active alert rather than duplicating
      return alertRepository.update(existing.id, {
        observedVal,
        message,
      });
    }

    const alert = {
      id: `alt-${uuidv4().slice(0, 8)}`,
      deviceId,
      deviceSerialNo,
      ruleId,
      type,
      severity,
      status: ALERT_STATUS.OPEN,
      message,
      observedVal,
      thresholdVal,
      triggeredAt: new Date().toISOString(),
      ackedBy: null,
      ackedAt: null,
      closedBy: null,
      closedAt: null,
      closeNote: null,
    };

    alertRepository.create(alert);
    eventBus.publish(EVENTS.ALERT_TRIGGERED, alert);
    sseBroker.broadcast('alert', alert, deviceId);
    return alert;
  },

  ackAlert(id, actor) {
    const alert = alertRepository.findById(id);
    if (!alert) {
      throw AppError.notFound(`Alert '${id}' not found.`);
    }
    if (alert.status === ALERT_STATUS.CLOSED) {
      throw AppError.conflict('Cannot acknowledge an already closed alert.');
    }

    const beforeState = { status: alert.status };
    const updated = alertRepository.update(id, {
      status: ALERT_STATUS.ACK,
      ackedBy: actor?.id || 'system',
      ackedAt: new Date().toISOString(),
    });

    store.recordAudit({
      actor,
      action: 'ALERT_ACKED',
      entityType: 'alert',
      entityId: id,
      beforeState,
      afterState: { status: updated.status },
    });

    sseBroker.broadcast('alert_updated', updated, updated.deviceId);
    return updated;
  },

  closeAlert(id, note, actor) {
    const alert = alertRepository.findById(id);
    if (!alert) {
      throw AppError.notFound(`Alert '${id}' not found.`);
    }
    if (alert.status === ALERT_STATUS.CLOSED) {
      throw AppError.conflict('Alert is already closed.');
    }

    const beforeState = { status: alert.status };
    const updated = alertRepository.update(id, {
      status: ALERT_STATUS.CLOSED,
      closedBy: actor?.id || 'system',
      closedAt: new Date().toISOString(),
      closeNote: note || 'Resolved by operator.',
    });

    store.recordAudit({
      actor,
      action: 'ALERT_CLOSED',
      entityType: 'alert',
      entityId: id,
      beforeState,
      afterState: { status: updated.status, closeNote: updated.closeNote },
    });

    sseBroker.broadcast('alert_updated', updated, updated.deviceId);
    return updated;
  },
};
