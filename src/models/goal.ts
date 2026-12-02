export type Goal = {
    id: number | string;
    user_id?: number | string;
    name: string;
    target_amount: number;
    deadline: string;
    deleted_at?: string | null;
    category_id?: number | string | null;
    current_amount?: number;
};

export type GoalContribution = {
    id?: number | string;
    goal_id?: number | string;
    amount?: number;
    date?: string;
    [key: string]: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapItem(value: unknown, key: string): unknown {
    if (!isRecord(value)) return value;
    return value[key] ?? value.data ?? value.item ?? value;
}

function parseId(value: unknown, field: string): number | string {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) return value;
    throw new Error(`The API returned a goal without a valid ${field}.`);
}

function parseAmount(value: unknown, field: string): number {
    const amount = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(amount)) {
        throw new Error(`The API returned a goal with an invalid ${field}.`);
    }
    return amount;
}

export function parseGoal(value: unknown): Goal {
    const item = unwrapItem(value, 'goal');
    if (!isRecord(item)) {
        throw new Error('The API returned a goal in an unexpected format.');
    }
    if (typeof item.name !== 'string' || typeof item.deadline !== 'string') {
        throw new Error('The API returned a goal with incomplete details.');
    }

    const categoryId = item.category_id;
    const currentAmount = item.current_amount ?? item.saved_amount ?? item.amount_contributed;
    return {
        id: parseId(item.id ?? item.goal_id, 'id'),
        ...(typeof item.user_id === 'number' || typeof item.user_id === 'string'
            ? { user_id: item.user_id }
            : {}),
        name: item.name,
        target_amount: parseAmount(item.target_amount, 'target amount'),
        deadline: item.deadline,
        ...(item.deleted_at === null || typeof item.deleted_at === 'string'
            ? { deleted_at: item.deleted_at }
            : {}),
        ...(typeof categoryId === 'number' || typeof categoryId === 'string'
            ? { category_id: categoryId }
            : {}),
        ...(typeof currentAmount === 'number' || typeof currentAmount === 'string'
            ? { current_amount: parseAmount(currentAmount, 'current amount') }
            : {}),
    };
}

export function parseGoals(value: unknown): Goal[] {
    if (value === null) return [];

    let items: unknown = value;
    if (isRecord(value)) {
        const collection = value.goals ?? value.data ?? value.items;
        if (
            (collection === null || collection === undefined) &&
            ('goals' in value || 'data' in value || 'items' in value)
        ) {
            return [];
        }
        items = collection;
    }
    if (!Array.isArray(items)) {
        throw new Error('The API returned an unexpected goals list.');
    }
    return items.map(parseGoal);
}

export function parseGoalContribution(value: unknown): GoalContribution {
    const item = unwrapItem(value, 'contribution');
    if (!isRecord(item)) {
        throw new Error('The API returned a contribution in an unexpected format.');
    }
    return item as GoalContribution;
}
