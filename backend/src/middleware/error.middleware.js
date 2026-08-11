import { Prisma } from "@prisma/client";
import { ApiError } from "../libs/apiError.js";

const isDevelopment = () => process.env.NODE_ENV !== "production";

const fromPrismaError = (error) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return new ApiError(409, "Resource already exists", { cause: error });
      case "P2003":
        return new ApiError(400, "Referenced resource does not exist", { cause: error });
      case "P2025":
        return new ApiError(404, "Resource not found", { cause: error });
      default:
        return null;
    }
  }
  if (error instanceof Prisma.PrismaClientValidationError) {
    return new ApiError(400, "Invalid request payload", { cause: error });
  }
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return new ApiError(503, "Database is unavailable", { cause: error });
  }
  return null;
};

export const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));
};

// Single place where every propagated error is logged and turned into a response.
export const errorHandler = (error, req, res, next) => {
  const mapped = error instanceof ApiError ? error : fromPrismaError(error);
  const statusCode = mapped?.statusCode ?? 500;

  console.error(`[error] ${req.method} ${req.originalUrl} -> ${statusCode}`, error);

  if (res.headersSent) {
    // Response already started: let Express destroy the connection instead of
    // appending a second body.
    return next(error);
  }

  const body = {
    success: false,
    error: mapped?.expose ? mapped.message : "Internal server error",
  };
  if (mapped?.details !== undefined) body.details = mapped.details;
  if (isDevelopment()) {
    body.debug = { message: error.message, stack: error.stack };
  }

  res.status(statusCode).json(body);
};
