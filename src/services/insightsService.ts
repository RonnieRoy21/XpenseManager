import type { ApiConfig } from '../models/budget';
import { API_ENDPOINTS } from '../config/api';
import { requestJson } from './apiClient';

export async function getInsights(config: ApiConfig, month: number): Promise<unknown> {
    const query = new URLSearchParams({ month: String(month) });
    return requestJson(config, `${API_ENDPOINTS.insights.monthly}?${query.toString()}`);
}

export async function generateAndEmailReport(
    config: ApiConfig,
    email: string,
): Promise<unknown> {
    return requestJson(
        config,
        API_ENDPOINTS.analytics.generateReport(email),
    );
}

