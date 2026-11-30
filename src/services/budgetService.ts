import {
    parseBudget,
    parseBudgets,
    parseCategories,
    type ApiConfig,
    type Budget,
    type BudgetInput,
    type Category,
} from '../models/budget';
import { requestJson, requestString } from './apiClient';

export async function getBudgets(config: ApiConfig): Promise<Budget[]> {
    const response = await requestJson(config, '/api/v1/budgets/all');
    return parseBudgets(response);
}

export async function getCategories(config: ApiConfig): Promise<Category[]> {
    const response = await requestJson(config, '/api/v1/categories/all');
    return parseCategories(response);
}

export async function createBudget(
    config: ApiConfig,
    userId: string,
    input: BudgetInput,
): Promise<Budget> {
    const response = await requestJson(config, '/api/v1/budgets/new', {
        method: 'POST',
        body: JSON.stringify({
            id: null,
            user_id: userId,
            category_id: input.categoryId,
            limit_amount: input.amount,
            budget_month: `${input.month}-01`,
        }),
    });
    return parseBudget(response);
}

export async function updateBudget(
    config: ApiConfig,
    id: number,
    input: BudgetInput,
): Promise<Budget> {
    const query = new URLSearchParams({
        limit_amount: String(input.amount),
        category_id: String(input.categoryId),
    });
    const response = await requestJson(
        config,
        `/api/v1/budgets/new/${id}?${query.toString()}`,
        { method: 'PUT' },
    );
    return parseBudget(response);
}

export async function deleteBudget(
    config: ApiConfig,
    id: number,
): Promise<string> {
    return requestString(config, `/api/v1/budgets/delete/${id}`);
}
