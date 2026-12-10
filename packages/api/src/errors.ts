import { type ApiErrorBody, type ErrorCode } from '@adsapp/shared';

/** One field problem from the server's VALIDATION_FAILED answer. */
export interface FieldIssue {
  /** Dotted path into the request body, e.g. "timings.mon.0.close"; "" for the whole body. */
  path: string;
  message: string;
}

/**
 * Every failed request becomes an ApiError with the server's `{ code, message, details }`.
 * Network failures get code `NETWORK` and status 0.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode | 'NETWORK';
  readonly details: Record<string, unknown>;

  constructor(
    status: number,
    body: Omit<Partial<ApiErrorBody>, 'code'> & { code: ErrorCode | 'NETWORK' },
  ) {
    super(body.message ?? 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.details = body.details ?? {};
  }

  /** Field problems the server reported (empty unless VALIDATION_FAILED). */
  get issues(): FieldIssue[] {
    const raw = this.details.issues;
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (i): i is FieldIssue =>
        typeof i === 'object' &&
        i !== null &&
        typeof (i as FieldIssue).path === 'string' &&
        typeof (i as FieldIssue).message === 'string',
    );
  }

  /** Seconds to wait, for RATE_LIMITED, OTP_LOCKED, ACCOUNT_LOCKED and ALREADY_REPORTED. */
  get retryAfter(): number | null {
    const v = this.details.retryAfter;
    return typeof v === 'number' && v > 0 ? v : null;
  }

  detail<T = unknown>(key: string): T | undefined {
    return this.details[key] as T | undefined;
  }
}

export function isApiError(error: unknown, code?: ErrorCode | 'NETWORK'): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}

/** Turns whatever a failed response body is into an ApiError. */
export function toApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object' && typeof (body as ApiErrorBody).code === 'string') {
    return new ApiError(status, body as ApiErrorBody);
  }
  return new ApiError(status, {
    code: status >= 500 ? 'INTERNAL' : 'BAD_REQUEST',
    message: 'Something went wrong. Please try again.',
  });
}
