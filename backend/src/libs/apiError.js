// Errors that are safe to expose to the client, plus a wrapper that forwards
// rejected promises from async route handlers to the error middleware.

export class ApiError extends Error {
  constructor(statusCode, message, options = {}) {
    super(message, { cause: options.cause });
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.expose = true;
    if (options.details !== undefined) this.details = options.details;
  }
}

export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
