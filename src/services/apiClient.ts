import type { ApiConfig } from '../models/budget';

function errorDetail(body: string): string {
    if (!body) return '';
    try {
        const parsed: unknown = JSON.parse(body);
        if (
            typeof parsed === 'object' &&
            parsed !== null &&
            'detail' in parsed &&
            typeof parsed.detail === 'string'
        ) {
            return parsed.detail;
        }
    } catch {
        return body;
    }
    return body;
}

async function fetchResponse(
    config: ApiConfig,
    path: string,
    options: RequestInit = {},
): Promise<Response> {
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (config.token.trim()) {
        headers.set(
            'Authorization',
            `Bearer ${config.token.replace(/^Bearer\s+/i, '')}`,
        );
    }
    const isFormData =
        typeof FormData !== 'undefined' && options.body instanceof FormData;
    if (options.body && !isFormData && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${config.baseUrl.replace(/\/+$/, '')}${path}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const detail = errorDetail(await response.text());
        throw new Error(
            detail
                ? `Request failed (${response.status}): ${detail}`
                : `Request failed with status ${response.status}.`,
        );
    }
    return response;
}

export async function requestJson(
    config: ApiConfig,
    path: string,
    options: RequestInit = {},
): Promise<unknown> {
    const response = await fetchResponse(config, path, options);
    const body = await response.text();
    if (!body) {
        throw new Error('The API returned an empty response; JSON data was expected.');
    }
    try {
        return JSON.parse(body) as unknown;
    } catch {
        throw new Error('The API returned a response that was not valid JSON.');
    }
}

export async function requestString(
    config: ApiConfig,
    path: string,
): Promise<string> {
    const response = await fetchResponse(config, path, { method: 'DELETE' });
    const body = await response.text();
    if (!body) {
        throw new Error('The API returned an empty delete response; a message was expected.');
    }
    let parsed: unknown;
    try {
        parsed = JSON.parse(body);
    } catch {
        return body;
    }
    if (typeof parsed === 'string') return parsed;
    throw new Error('The API returned a non-string delete response.');
}
