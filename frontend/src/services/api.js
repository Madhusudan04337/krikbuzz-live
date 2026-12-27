const BACKEND_URL = (
    import.meta.env.VITE_BACKEND_URL || ''
).replace(/\/+$/, '');

const API_BASE_URL = `${BACKEND_URL}/api`;

export class ApiError extends Error {
    constructor(message, status, data) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
    }
}

export async function apiRequest(
    endpoint,
    { method = 'GET', body, token, signal } = {}
) {
    const headers = {
        Accept: 'application/json',
    };

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        if (response.status === 401 && token) {
            window.dispatchEvent(
                new CustomEvent('auth:expired', {
                    detail: { token },
                })
            );
        }

        throw new ApiError(
            data?.error || `Request failed (${response.status})`,
            response.status,
            data
        );
    }

    return data;
}