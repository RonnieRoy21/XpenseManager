import type { ApiConfig } from '../models/budget';
import { requestJson } from './apiClient';

export async function getInsights(config: ApiConfig, month: number): Promise<unknown> {
    const query = new URLSearchParams({ month: String(month) });
    return requestJson(config, `/api/v1/insights/?${query.toString()}`);
}

export async function generateAndEmailReport(
    config: ApiConfig,
    email: string,
): Promise<unknown> {
    return requestJson(
        config,
        `/api/v1/analytics/generate-report/${encodeURIComponent(email)}`,
    );
}

