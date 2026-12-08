import { AppError } from '../errors/AppError.js';

export function requireRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(AppError.unauthorized('User context is missing.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        AppError.forbidden(
          `Role '${req.user.role}' is not authorized. Required: ${allowedRoles.join(', ')}.`
        )
      );
    }
    return next();
  };
}
