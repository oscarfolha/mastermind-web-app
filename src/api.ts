import type { ApiError, ApiOk, ApiRequest, ErrorCode } from '../shared/protocol.js';

export class RequestError extends Error {
  constructor(readonly code: ErrorCode | 'offline', readonly gone = false) {
    super(code);
  }
}

export async function callApi(request: ApiRequest): Promise<ApiOk> {
  let response: Response;
  let body: ApiOk | ApiError;
  try {
    response = await fetch('/api/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(10_000),
    });
    body = (await response.json()) as ApiOk | ApiError;
  } catch {
    throw new RequestError('offline');
  }
  if ('error' in body) throw new RequestError(body.error, body.gone);
  return body;
}
