import axios from 'axios';

export interface ApiError {
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
}

const FALLBACK = 'Something went wrong. Please try again.';

/** Normalises any thrown value (Axios or otherwise) into a predictable shape. */
export function toApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return { status: 0, code: 'NETWORK_ERROR', message: 'We could not reach the server. Check your connection and try again.', fieldErrors: {} };
    }
    const data = (err.response.data ?? {}) as { code?: string; message?: string; errors?: Record<string, string[]> };
    const fieldErrors = Object.fromEntries(
      Object.entries(data.errors ?? {}).map(([field, msgs]) => [field, Array.isArray(msgs) ? msgs[0] : String(msgs)]),
    );
    return {
      status: err.response.status,
      code: data.code ?? 'ERROR',
      message: data.message ?? FALLBACK,
      fieldErrors,
    };
  }
  return { status: 0, code: 'UNKNOWN', message: FALLBACK, fieldErrors: {} };
}
