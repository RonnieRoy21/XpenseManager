import type { ApiConfig } from '../models/budget';
import { requestJson, requestString } from './apiClient';

const HEALTH_PATHS = [
    { label: 'Core API', path: '/api/v1/health' },
    { label: 'Alerts', path: '/api/v1/alerts/health' },
    { label: 'Analytics', path: '/api/v1/analytics/health' },
    { label: 'Budgets', path: '/api/v1/budgets/health' },
    { label: 'Categories', path: '/api/v1/categories/health' },
    { label: 'Goals', path: '/api/v1/goals/health' },
    { label: 'Insights', path: '/api/v1/insights/health' },
    { label: 'M-Pesa drafts', path: '/api/v1/mpesa/drafts/health' },
    { label: 'Receipts', path: '/api/v1/receipts/health' },
    { label: 'Recurring rules', path: '/api/v1/recurring-rules/health' },
    { label: 'Transactions', path: '/api/v1/transactions/health' },
];

export type HealthResult = {
    label: string;
    path: string;
    ok: boolean;
    status?: number;
    message: string;
};

export async function checkApiHealth(config: ApiConfig): Promise<HealthResult[]> {
    return Promise.all(
        HEALTH_PATHS.map(async ({ label, path }) => {
            try {
                const response = await fetch(
                    `${config.baseUrl.replace(/\/+$/, '')}${path}`,
                    { headers: { Accept: 'application/json' } },
                );
                const body = await response.text();
                return {
                    label,
                    path,
                    ok: response.ok,
                    status: response.status,
                    message: response.ok
                        ? body || 'Healthy response received.'
                        : body || `HTTP ${response.status}`,
                };
            } catch (error) {
                return {
                    label,
                    path,
                    ok: false,
                    message:
                        error instanceof Error ? error.message : 'Network request failed.',
                };
            }
        }),
    );
}

export async function updateNotificationSettings(
    config: ApiConfig,
    budgetThresholds: number[],
    billRemindersEnabled: boolean,
): Promise<unknown> {
    const query = new URLSearchParams();
    budgetThresholds.forEach((value) => query.append('budget_thresholds', String(value)));
    query.set('bill_reminders_enabled', String(billRemindersEnabled));
    return requestJson(config, `/api/v1/alerts/settings?${query.toString()}`, {
        method: 'PUT',
    });
}

export async function registerCurrentDevice(config: ApiConfig): Promise<unknown> {
    return requestJson(config, '/api/v1/alerts/devices/register', {
        method: 'PUT',
    });
}

export async function unregisterDevice(
    config: ApiConfig,
    pushToken: string,
): Promise<string> {
    return requestString(
        config,
        `/api/v1/alerts/devices/delete/${encodeURIComponent(pushToken)}`,
    );
}
