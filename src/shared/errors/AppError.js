/**
 * RFC 7807 Problem Details compliant Application Error.
 */
export class AppError extends Error {
  constructor({
    status = 500,
    title = 'Internal Server Error',
    detail = 'An unexpected error occurred.',
    type = 'https://cryoguard.io/problems/internal-error',
    instance = undefined,
    errors = undefined,
  }) {
    super(detail);
    this.name = 'AppError';
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.type = type;
    this.instance = instance;
    this.errors = errors;
    Error.captureStackTrace?.(this, this.constructor);
  }

  toProblemDetails(requestPath) {
    const body = {
      type: this.type,
      title: this.title,
      status: this.status,
      detail: this.detail,
      instance: this.instance || requestPath,
    };
    if (this.errors) {
      body.errors = this.errors;
    }
    return body;
  }

  static badRequest(detail, errors) {
    return new AppError({
      status: 400,
      title: 'Bad Request',
      detail,
      type: 'https://cryoguard.io/problems/bad-request',
      errors,
    });
  }

  static unauthorized(detail = 'Authentication required.') {
    return new AppError({
      status: 401,
      title: 'Unauthorized',
      detail,
      type: 'https://cryoguard.io/problems/unauthorized',
    });
  }

  static forbidden(detail = 'You do not have permission to perform this action.') {
    return new AppError({
      status: 403,
      title: 'Forbidden',
      detail,
      type: 'https://cryoguard.io/problems/forbidden',
    });
  }

  static notFound(detail = 'Resource not found.') {
    return new AppError({
      status: 404,
      title: 'Not Found',
      detail,
      type: 'https://cryoguard.io/problems/not-found',
    });
  }

  static conflict(detail = 'Resource conflict.') {
    return new AppError({
      status: 409,
      title: 'Conflict',
      detail,
      type: 'https://cryoguard.io/problems/conflict',
    });
  }

  static unprocessable(detail = 'Validation failed.', errors) {
    return new AppError({
      status: 422,
      title: 'Unprocessable Entity',
      detail,
      type: 'https://cryoguard.io/problems/validation-error',
      errors,
    });
  }
}
