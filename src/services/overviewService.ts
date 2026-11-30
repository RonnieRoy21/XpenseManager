import type { ApiConfig } from '../models/budget';
import { parseTransactions, type Transaction } from '../models/transaction';
import { getBudgets, getCategories } from './budgetService';
import { requestJson } from './apiClient';

export type OverviewTransaction = Pick<
    Transaction,
    'id' | 'transaction_date' | 'transaction_amount' | 'transaction_type' | 'transaction_note' | 'category_id'
>;

export type OverviewGoal = {
    id: number;
    name: string;
    target_amount: number;
    deadline: string;
};

export type OverviewData = {
    budgets: Awaited<ReturnType<typeof getBudgets>>;
    categories: Awaited<ReturnType<typeof getCategories>>;
    transactions: OverviewTransaction[];
    goals: OverviewGoal[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asList(value: unknown, label: string): unknown[] {
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
        const collection = value[label] ?? value.data ?? value.items;
        if (Array.isArray(collection)) return collection;
    }
    throw new Error(`The API returned an unexpected ${label} list.`);
}

function parseGoals(value: unknown): OverviewGoal[] {
    return asList(value, 'goals').map((item) => {
        if (
            !isRecord(item) ||
            typeof item.name !== 'string' ||
            typeof item.deadline !== 'string'
        ) {
            throw new Error('The API returned a goal in an unexpected format.');
        }
        const id = Number(item.id);
        const targetAmount = Number(item.target_amount);
        if (!Number.isInteger(id) || !Number.isFinite(targetAmount)) {
            throw new Error('The API returned invalid goal values.');
        }
        return {
            id,
            name: item.name,
            target_amount: targetAmount,
            deadline: item.deadline,
        };
    });
}

export async function getOverviewData(config: ApiConfig): Promise<OverviewData> {
    const [budgets, categories, transactionResponse, goalResponse] = await Promise.all([
        getBudgets(config),
        getCategories(config),
        requestJson(config, '/api/v1/transactions/all'),
        requestJson(config, '/api/v1/goals/all'),
    ]);
    return {
        budgets,
        categories,
        transactions: parseTransactions(transactionResponse),
        goals: parseGoals(goalResponse),
    };
}
