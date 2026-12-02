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

export type NotificationSettings = {
    user_id: string;
    budget_thresholds: number[];
    bill_reminders_enabled: boolean;
    updated_at: string;
};

export type RegisteredDevice = {
    id: number | null;
    push_token: string;
    platform: 'android' | 'ios';
    created_at: string;
    last_seen_at: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseNotificationSettings(value: unknown): NotificationSettings {
    if (
        !isRecord(value) ||
        typeof value.user_id !== 'string' ||
        !Array.isArray(value.budget_thresholds) ||
        !value.budget_thresholds.every(
            (threshold) => typeof threshold === 'number' && Number.isInteger(threshold),
        ) ||
        typeof value.bill_reminders_enabled !== 'boolean' ||
        typeof value.updated_at !== 'string'
    ) {
        throw new Error('The API returned notification settings in an unexpected format.');
    }

    return {
        user_id: value.user_id,
        budget_thresholds: value.budget_thresholds,
        bill_reminders_enabled: value.bill_reminders_enabled,
        updated_at: value.updated_at,
    };
}

function parseRegisteredDevice(value: unknown): RegisteredDevice {
    if (
        !isRecord(value) ||
        (value.id !== null && (typeof value.id !== 'number' || !Number.isInteger(value.id))) ||
        typeof value.push_token !== 'string' ||
        (value.platform !== 'android' && value.platform !== 'ios') ||
        typeof value.created_at !== 'string' ||
        typeof value.last_seen_at !== 'string'
    ) {
        throw new Error('The API returned a registered device in an unexpected format.');
    }

    return {
        id: value.id,
        push_token: value.push_token,
        platform: value.platform,
        created_at: value.created_at,
        last_seen_at: value.last_seen_at,
    };
}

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

export async function getNotificationSettings(
    config: ApiConfig,
): Promise<NotificationSettings> {
    return parseNotificationSettings(
        await requestJson(config, API_ENDPOINTS.alerts.settings),
    );
}

export async function updateNotificationSettings(
    config: ApiConfig,
    budgetThresholds: number[],
    billRemindersEnabled: boolean,
): Promise<NotificationSettings> {
    return parseNotificationSettings(
        await requestJson(config, API_ENDPOINTS.alerts.settings, {
            method: 'PUT',
            body: JSON.stringify({
                budget_thresholds: budgetThresholds,
                bill_reminders_enabled: billRemindersEnabled,
            }),
        }),
    );
}

export async function getRegisteredDevices(
    config: ApiConfig,
): Promise<RegisteredDevice[]> {
    const response = await requestJson(config, API_ENDPOINTS.alerts.devices);
    if (!Array.isArray(response)) {
        throw new Error('The API returned registered devices in an unexpected format.');
    }
    return response.map(parseRegisteredDevice);
}

export async function registerCurrentDevice(
    config: ApiConfig,
    pushToken: string,
    platform: RegisteredDevice['platform'],
): Promise<RegisteredDevice> {
    return parseRegisteredDevice(
        await requestJson(config, API_ENDPOINTS.alerts.registerDevice, {
            method: 'PUT',
            body: JSON.stringify({ push_token: pushToken, platform }),
        }),
    );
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
