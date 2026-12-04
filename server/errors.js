class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

const NotFound = (message) => new AppError(404, message);
const Conflict = (message) => new AppError(409, message);
const Forbidden = (message) => new AppError(403, message);
const Unauthorized = (message) => new AppError(401, message);
const BadRequest = (message) => new AppError(400, message);

module.exports = { AppError, NotFound, Conflict, Forbidden, Unauthorized, BadRequest };
