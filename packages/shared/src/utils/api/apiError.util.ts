/**
 * Standard Reusable API Operational Error Class
 * Shared across the Monorepo, camelCase format
 */
export class ApiError extends Error {
  public statusCode: number;
  public data: unknown = null;
  public success: boolean = false;
  public errors: unknown[];

  constructor(
    statusCode: number,
    message = "Something went wrong",
    errors: unknown[] = [],
    stack = "",
  ) {
    super(message);
    this.statusCode = statusCode;
    this.message = message;
    this.errors = errors;

    if (stack) {
      this.stack = stack;
    } else {
      const errorWithCapture = Error as unknown as {
        captureStackTrace?: (target: object, ctor: unknown) => void;
      };
      if (typeof errorWithCapture.captureStackTrace === "function") {
        errorWithCapture.captureStackTrace(this, this.constructor);
      }
    }
  }
}
