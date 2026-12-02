import type { ApiConfig } from '../models/budget';
import { API_ENDPOINTS } from '../config/api';
import { requestJson, requestString } from './apiClient';

const HEALTH_PATHS = [
    { label: 'Core API', path: API_ENDPOINTS.health.core },
    { label: 'Alerts', path: API_ENDPOINTS.health.alerts },
    { label: 'Analytics', path: API_ENDPOINTS.health.analytics },
    { label: 'Budgets', path: API_ENDPOINTS.health.budgets },
    { label: 'Categories', path: API_ENDPOINTS.health.categories },
    { label: 'Goals', path: API_ENDPOINTS.health.goals },
    { label: 'Insights', path: API_ENDPOINTS.health.insights },
    { label: 'M-Pesa drafts', path: API_ENDPOINTS.health.mpesaDrafts },
    { label: 'Receipts', path: API_ENDPOINTS.health.receipts },
    { label: 'Recurring rules', path: API_ENDPOINTS.health.recurringRules },
    { label: 'Transactions', path: API_ENDPOINTS.health.transactions },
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
    return requestJson(config, `${API_ENDPOINTS.alerts.settings}?${query.toString()}`, {
        method: 'PUT',
    });
}

export async function registerCurrentDevice(config: ApiConfig): Promise<unknown> {
    return requestJson(config, API_ENDPOINTS.alerts.registerDevice, {
        method: 'PUT',
    });
}

export async function unregisterDevice(
    config: ApiConfig,
    pushToken: string,
): Promise<string> {
    return requestString(
        config,
        API_ENDPOINTS.alerts.deleteDevice(pushToken),
    );
}
