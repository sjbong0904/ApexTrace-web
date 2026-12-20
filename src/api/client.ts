/** Same origin: the web Worker forwards /api/* to apextrace-api (in dev, the Vite proxy does). */
const API_BASE_URL = '/api/v2';

export class ApiError extends Error {
    status: number;
    code: string;
    /** Current resource version, on 409 stale_version. */
    current?: number;

    constructor(status: number, code: string, current?: number, cause?: unknown) {
        super(`API ${status}: ${code}`, { cause });
        this.name = 'ApiError';
        this.status = status;
        this.code = code;
        this.current = current;
    }
}

export async function apiGet<T>(path: string): Promise<T> {
    let response: Response;
    try {
        response = await fetch(API_BASE_URL + path);
    } catch (cause) {
        throw new ApiError(0, 'network_error', undefined, cause);
    }
    let data: unknown;
    try {
        data = await response.json();
    } catch (cause) {
        throw new ApiError(response.status, 'invalid_response', undefined, cause);
    }
    if (!response.ok) {
        const error = (data as { error?: { code?: string; current?: number } } | null)?.error;
        throw new ApiError(response.status, error?.code ?? 'http_error', error?.current);
    }
    return data as T;
}
