import type { ApiConfig } from '../models/budget';
import { API_ENDPOINTS } from '../config/api';
import { parseTransactions, type Transaction } from '../models/transaction';
import { getBudgets, getCategories } from './budgetService';
import { getRecurringRules } from './recurringRuleService';
import { requestJson } from './apiClient';

export type OverviewTransaction = Pick<
    Transaction,
    | 'id'
    | 'transaction_date'
    | 'transaction_amount'
    | 'transaction_type'
    | 'transaction_note'
    | 'category_id'
    | 'transaction_source'
    | 'recurring_rule_id'
>;

export type OverviewGoal = {
    id: number;
    name: string;
    target_amount: number;
    deadline: string;
    current_amount: number;
    recent_contribution_amount: number;
    recent_contribution_period_days: number;
};

export type OverviewData = {
    budgets: Awaited<ReturnType<typeof getBudgets>>;
    categories: Awaited<ReturnType<typeof getCategories>>;
    transactions: OverviewTransaction[];
    goals: OverviewGoal[];
    recurringRules: Awaited<ReturnType<typeof getRecurringRules>>;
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
    if (value === null || value === undefined) return [];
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
        const currentAmount = Number(item.current_amount ?? 0);
        const recentContributionAmount = Number(item.recent_contribution_amount ?? 0);
        const recentContributionPeriodDays = Number(item.recent_contribution_period_days ?? 30);
        if (
            !Number.isInteger(id) ||
            !Number.isFinite(targetAmount) ||
            targetAmount <= 0 ||
            !Number.isFinite(currentAmount) ||
            currentAmount < 0 ||
            !Number.isFinite(recentContributionAmount) ||
            recentContributionAmount < 0 ||
            !Number.isInteger(recentContributionPeriodDays) ||
            recentContributionPeriodDays < 1 ||
            recentContributionPeriodDays > 30
        ) {
            throw new Error('The API returned invalid goal values.');
        }
        return {
            id,
            name: item.name,
            target_amount: targetAmount,
            deadline: item.deadline,
            current_amount: currentAmount,
            recent_contribution_amount: recentContributionAmount,
            recent_contribution_period_days: recentContributionPeriodDays,
        };
    });
}

export async function getOverviewData(config: ApiConfig): Promise<OverviewData> {
    const [budgets, categories, transactionResponse, goalResponse, recurringRules] = await Promise.all([
        getBudgets(config),
        getCategories(config),
        requestJson(config, API_ENDPOINTS.transactions.all),
        requestJson(config, API_ENDPOINTS.goals.all),
        getRecurringRules(config),
    ]);
    return {
        budgets,
        categories,
        transactions: parseTransactions(transactionResponse),
        goals: parseGoals(goalResponse),
        recurringRules,
    };
}
