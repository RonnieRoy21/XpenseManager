import type { ApiConfig } from '../models/budget';
import { API_ENDPOINTS } from '../config/api';
import {
    parseRecurringRule,
    parseRecurringRules,
    type RecurringRule,
    type RecurringRuleInput,
} from '../models/recurringRule';
import { requestJson, requestString } from './apiClient';

export async function getRecurringRules(config: ApiConfig): Promise<RecurringRule[]> {
    return parseRecurringRules(
        await requestJson(config, API_ENDPOINTS.recurringRules.all),
    );
}

export async function createRecurringRule(
    config: ApiConfig,
    userId: string,
    input: RecurringRuleInput,
): Promise<RecurringRule> {
    const response = await requestJson(config, API_ENDPOINTS.recurringRules.create, {
        method: 'POST',
        body: JSON.stringify({ id: null, user_id: userId, ...input }),
    });
    return parseRecurringRule(response);
}

export async function deleteRecurringRule(
    config: ApiConfig,
    id: number,
): Promise<string> {
    return requestString(config, API_ENDPOINTS.recurringRules.delete(id));
}
