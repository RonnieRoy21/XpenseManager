import type { ApiConfig } from '../models/budget';
import { API_ENDPOINTS } from '../config/api';
import {
    parseGoal,
    parseGoalContribution,
    parseGoals,
    type Goal,
    type GoalContribution,
} from '../models/goal';
import { requestJson, requestString } from './apiClient';

export type NewGoalInput = {
    name: string;
    target_amount: number;
    deadline: string;
};

export async function getGoals(config: ApiConfig): Promise<Goal[]> {
    const response = await requestJson(config, API_ENDPOINTS.goals.all);
    return parseGoals(response);
}

export async function createGoal(
    config: ApiConfig,
    userId: string,
    input: NewGoalInput,
): Promise<Goal> {
    const response = await requestJson(config, API_ENDPOINTS.goals.create, {
        method: 'POST',
        body: JSON.stringify({
            id: null,
            user_id: userId,
            ...input,
            deleted_at: null,
        }),
    });
    return parseGoal(response);
}

export async function contributeToGoal(
    config: ApiConfig,
    id: Goal['id'],
    amount: number,
    date: string,
): Promise<GoalContribution> {
    const query = new URLSearchParams({ amount: String(amount), date });
    const response = await requestJson(
        config,
        `${API_ENDPOINTS.goals.contribute(id)}?${query.toString()}`,
        { method: 'POST' },
    );
    return parseGoalContribution(response);
}

export async function deleteGoal(
    config: ApiConfig,
    id: Goal['id'],
): Promise<string> {
    return requestString(
        config,
        API_ENDPOINTS.goals.delete(id),
    );
}
