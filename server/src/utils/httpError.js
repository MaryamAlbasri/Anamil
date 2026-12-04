// Creates an error with an HTTP status code.
// Usage in a controller: throw createError(404, "Lesson not found");
export function createError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
