import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ALL_ROLES, ROLES } from '../../config/constants.js';
import { AppError } from '../errors/AppError.js';

const DEMO_USERS_BY_ROLE = {
  [ROLES.ADMIN]: { id: 'usr-admin-01', name: 'Budi Santoso', email: 'admin@cryoguard.id', role: ROLES.ADMIN },
  [ROLES.OPERATOR]: { id: 'usr-op-01', name: 'Siti Rahayu', email: 'operator@cryoguard.id', role: ROLES.OPERATOR },
  [ROLES.SUPERVISOR]: { id: 'usr-sup-01', name: 'Hendra Wijaya', email: 'supervisor@cryoguard.id', role: ROLES.SUPERVISOR },
  [ROLES.PETUGAS]: { id: 'usr-pet-01', name: 'Agus Pratama', email: 'petugas@cryoguard.id', role: ROLES.PETUGAS },
  [ROLES.MANAJEMEN]: { id: 'usr-mgt-01', name: 'Dewi Lestari', email: 'manajemen@cryoguard.id', role: ROLES.MANAJEMEN },
};

/**
 * Supports:
 * 1. Authorization: Bearer <jwt>
 * 2. X-Demo-Role: ADMIN | OPERATOR | SUPERVISOR | PETUGAS | MANAJEMEN
 * 3. Default demo ADMIN context when neither header is supplied (for seamless dashboard demo)
 */
export function authMiddleware(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      req.user = {
        id: decoded.sub || decoded.id,
        name: decoded.name,
        email: decoded.email,
        role: decoded.role,
      };
      return next();
    } catch {
      return next(AppError.unauthorized('Invalid or expired JWT token.'));
    }
  }

  const demoRole = req.headers['x-demo-role']?.toString().toUpperCase();
  if (demoRole) {
    if (!ALL_ROLES.includes(demoRole)) {
      return next(
        AppError.badRequest(
          `Invalid X-Demo-Role '${demoRole}'. Allowed roles: ${ALL_ROLES.join(', ')}.`
        )
      );
    }
    req.user = { ...DEMO_USERS_BY_ROLE[demoRole] };
    return next();
  }

  // Default fallback for unauthenticated demo browsing
  req.user = { ...DEMO_USERS_BY_ROLE[ROLES.ADMIN] };
  return next();
}
