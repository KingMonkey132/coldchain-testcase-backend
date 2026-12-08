import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { store } from '../../infrastructure/database/store.js';
import { authRepository } from './auth.repository.js';

function sanitizeUser(user) {
  const { password: _password, ...safe } = user;
  return safe;
}

export const authService = {
  login({ email, password }) {
    const user = authRepository.findByEmail(email);
    if (!user || user.password !== password) {
      throw AppError.unauthorized('Invalid email or password.');
    }
    if (!user.isActive) {
      throw AppError.forbidden('User account is deactivated.');
    }

    const token = jwt.sign(
      { sub: user.id, name: user.name, email: user.email, role: user.role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    return {
      accessToken: token,
      tokenType: 'Bearer',
      expiresIn: env.jwtExpiresIn,
      user: sanitizeUser(user),
    };
  },

  listUsers(filter) {
    return authRepository.findAll(filter).map(sanitizeUser);
  },

  createUser(payload, actor) {
    const existing = authRepository.findByEmail(payload.email);
    if (existing) {
      throw AppError.conflict(`User with email '${payload.email}' already exists.`);
    }

    const user = {
      id: `usr-${uuidv4().slice(0, 8)}`,
      name: payload.name,
      email: payload.email.toLowerCase(),
      password: payload.password || 'password123',
      role: payload.role,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    authRepository.create(user);
    store.recordAudit({
      actor,
      action: 'USER_CREATED',
      entityType: 'user',
      entityId: user.id,
      afterState: sanitizeUser(user),
    });

    return sanitizeUser(user);
  },

  updateUser(id, patch, actor) {
    const existing = authRepository.findById(id);
    if (!existing) {
      throw AppError.notFound(`User '${id}' not found.`);
    }

    const beforeState = sanitizeUser(existing);
    const updated = authRepository.update(id, patch);
    store.recordAudit({
      actor,
      action: 'USER_UPDATED',
      entityType: 'user',
      entityId: id,
      beforeState,
      afterState: sanitizeUser(updated),
    });

    return sanitizeUser(updated);
  },

  listAuditLogs(filter) {
    return authRepository.findAuditLogs(filter);
  },
};
