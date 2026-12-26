/**
 * Operational application error mapped to an explicit HTTP status code.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertUuid(value: string | string[] | undefined, label = 'ID'): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !UUID_REGEX.test(raw)) {
    throw new AppError(400, `Invalid ${label} format.`);
  }
  return raw;
}
