// An error we throw on purpose, carrying the HTTP status to send back
export default class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}
