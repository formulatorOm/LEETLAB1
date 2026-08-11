// Shared response helpers so controllers don't repeat res.status().json() shapes.

export const sendSuccess = (res, status, message, payload = {}) =>
  res.status(status).json({ success: true, message, ...payload });

export const sendFailure = (res, status, message) =>
  res.status(status).json({ success: false, message });

export const sendServerError = (res, error, message = "Internal server error") =>
  res.status(500).json({ success: false, message, error: error.message });

// Shape used by the auth/problem endpoints: { error, details? }
export const sendError = (res, status, error, details) =>
  res.status(status).json(details === undefined ? { error } : { error, details });
