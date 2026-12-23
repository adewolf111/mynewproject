/** An error with an HTTP status attached, so the error handler knows what to send. */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  static badRequest(msg, details) { return new ApiError(400, msg, details); }
  static notFound(msg = 'Resource not found') { return new ApiError(404, msg); }
  static unsupported(msg) { return new ApiError(415, msg); }
}
