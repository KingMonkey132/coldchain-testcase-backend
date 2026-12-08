import { v4 as uuidv4 } from 'uuid';
import {
  EVENTS,
  WORK_ORDER_PRIORITY,
  WORK_ORDER_STATUS,
} from '../../config/constants.js';
import { AppError } from '../../shared/errors/AppError.js';
import { eventBus } from '../../shared/messaging/eventBus.js';
import { sseBroker } from '../../shared/sse/sseBroker.js';
import { store } from '../../infrastructure/database/store.js';
import { authRepository } from '../auth/auth.repository.js';
import { deviceRepository } from '../devices/device.repository.js';
import { workOrderRepository } from './workOrder.repository.js';

function evaluateSla(wo) {
  if (wo.status === WORK_ORDER_STATUS.DONE) {
    return wo;
  }
  const overdue = Date.now() > new Date(wo.slaDueAt).getTime();
  if (overdue && !wo.isEscalated) {
    return workOrderRepository.update(wo.id, { isEscalated: true });
  }
  return wo;
}

export const workOrderService = {
  listWorkOrders(filter) {
    return workOrderRepository.findAll(filter).map(evaluateSla);
  },

  createWorkOrder(payload, actor) {
    const device = deviceRepository.findById(payload.deviceId);
    if (!device) {
      throw AppError.notFound(`Device '${payload.deviceId}' not found.`);
    }

    let assignee = null;
    if (payload.assignedTo) {
      assignee = authRepository.findById(payload.assignedTo);
      if (!assignee) {
        throw AppError.unprocessable(`Assignee user '${payload.assignedTo}' not found.`);
      }
    }

    const seq = String(workOrderRepository.nextSequence()).padStart(4, '0');
    const priority = payload.priority || WORK_ORDER_PRIORITY.HIGH;
    const defaultSlaHours = priority === WORK_ORDER_PRIORITY.CRITICAL ? 2 : 4;
    const slaDueAt =
      payload.slaDueAt ||
      new Date(Date.now() + defaultSlaHours * 3600 * 1000).toISOString();

    const wo = {
      id: `wo-${uuidv4().slice(0, 8)}`,
      woNumber: `WO-2026-${seq}`,
      alertId: payload.alertId || null,
      deviceId: device.id,
      deviceSerialNo: device.serialNo,
      title: payload.title,
      description: payload.description || '',
      priority,
      status: assignee ? WORK_ORDER_STATUS.ASSIGNED : WORK_ORDER_STATUS.NEW,
      assignedTo: assignee?.id || null,
      assignedToName: assignee?.name || null,
      slaDueAt,
      isEscalated: Date.now() > new Date(slaDueAt).getTime(),
      createdBy: actor?.id || 'system',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
    };

    workOrderRepository.create(wo);
    workOrderRepository.addActivity({
      id: `act-${uuidv4().slice(0, 8)}`,
      workOrderId: wo.id,
      actorId: actor?.id || 'system',
      actorName: actor?.name || 'System',
      action: 'CREATED',
      note: `Work order ${wo.woNumber} dibuat.`,
      evidenceUrl: null,
      createdAt: new Date().toISOString(),
    });

    store.recordAudit({
      actor,
      action: 'WORK_ORDER_CREATED',
      entityType: 'work_order',
      entityId: wo.id,
      afterState: wo,
    });

    eventBus.publish(EVENTS.WORKORDER_CREATED, wo);
    sseBroker.broadcast('workorder', wo, wo.deviceId);
    return wo;
  },

  updateWorkOrder(id, patch, actor) {
    const existing = workOrderRepository.findById(id);
    if (!existing) {
      throw AppError.notFound(`Work order '${id}' not found.`);
    }

    const beforeState = { ...existing };
    const nextPatch = { ...patch };

    if (patch.assignedTo !== undefined) {
      if (patch.assignedTo === null) {
        nextPatch.assignedToName = null;
      } else {
        const assignee = authRepository.findById(patch.assignedTo);
        if (!assignee) {
          throw AppError.unprocessable(`Assignee user '${patch.assignedTo}' not found.`);
        }
        nextPatch.assignedToName = assignee.name;
        if (!patch.status && existing.status === WORK_ORDER_STATUS.NEW) {
          nextPatch.status = WORK_ORDER_STATUS.ASSIGNED;
        }
      }
    }

    if (nextPatch.status === WORK_ORDER_STATUS.DONE) {
      nextPatch.completedAt = new Date().toISOString();
    } else {
      const effectiveSla = nextPatch.slaDueAt || existing.slaDueAt;
      if (Date.now() > new Date(effectiveSla).getTime()) {
        nextPatch.isEscalated = true;
      }
    }

    const updated = workOrderRepository.update(id, nextPatch);

    workOrderRepository.addActivity({
      id: `act-${uuidv4().slice(0, 8)}`,
      workOrderId: id,
      actorId: actor?.id || 'system',
      actorName: actor?.name || 'System',
      action: 'UPDATED',
      note:
        patch.note ||
        `Status: ${existing.status} -> ${updated.status}${updated.isEscalated ? ' (ESCALATED)' : ''}`,
      evidenceUrl: null,
      createdAt: new Date().toISOString(),
    });

    store.recordAudit({
      actor,
      action: 'WORK_ORDER_UPDATED',
      entityType: 'work_order',
      entityId: id,
      beforeState,
      afterState: updated,
    });

    eventBus.publish(EVENTS.WORKORDER_UPDATED, updated);
    sseBroker.broadcast('workorder_updated', updated, updated.deviceId);
    return updated;
  },

  addEvidence(id, { note, evidenceUrl }, actor) {
    const existing = workOrderRepository.findById(id);
    if (!existing) {
      throw AppError.notFound(`Work order '${id}' not found.`);
    }

    const activity = workOrderRepository.addActivity({
      id: `act-${uuidv4().slice(0, 8)}`,
      workOrderId: id,
      actorId: actor?.id || 'system',
      actorName: actor?.name || 'System',
      action: 'EVIDENCE_UPLOADED',
      note: note || 'Bukti penanganan lapangan diunggah.',
      evidenceUrl: evidenceUrl || null,
      createdAt: new Date().toISOString(),
    });

    return activity;
  },

  listActivities(id) {
    const existing = workOrderRepository.findById(id);
    if (!existing) {
      throw AppError.notFound(`Work order '${id}' not found.`);
    }
    return workOrderRepository.findActivitiesByWorkOrderId(id);
  },
};
