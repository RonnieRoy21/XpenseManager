export type RecurringRuleType = 'income' | 'expenses';
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly';

export type RecurringRule = {
    id: number;
    user_id: string;
    category_id: number;
    type: RecurringRuleType;
    amount: number;
    note: string;
    frequency: RecurringFrequency;
    start_date: string;
    end_date: string | null;
    next_run_date: string;
    active: boolean;
};

export type RecurringRuleInput = Omit<RecurringRule, 'id' | 'user_id'>;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberField(value: unknown, field: string, integer = true): number {
    const parsed = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(parsed) || (integer && !Number.isInteger(parsed))) {
        throw new Error(`The API returned an invalid "${field}" value.`);
    }
    return parsed;
}

function listFromResponse(value: unknown): unknown[] {
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
        const collection = value.recurring_rules ?? value.data ?? value.items;
        if (Array.isArray(collection)) return collection;
    }
    throw new Error('The API returned an unexpected recurring rules list.');
}

export function parseRecurringRule(value: unknown): RecurringRule {
    if (!isRecord(value)) {
        throw new Error('The API returned a recurring rule in an unexpected format.');
    }
    if (
        typeof value.user_id !== 'string' ||
        typeof value.note !== 'string' ||
        typeof value.start_date !== 'string' ||
        !(typeof value.end_date === 'string' || value.end_date === null) ||
        typeof value.next_run_date !== 'string' ||
        typeof value.active !== 'boolean' ||
        (value.type !== 'income' && value.type !== 'expenses') ||
        (value.frequency !== 'daily' &&
            value.frequency !== 'weekly' &&
            value.frequency !== 'monthly')
    ) {
        throw new Error('The API returned a recurring rule with invalid fields.');
    }
    return {
        id: numberField(value.id, 'id'),
        user_id: value.user_id,
        category_id: numberField(value.category_id, 'category_id'),
        type: value.type,
        amount: numberField(value.amount, 'amount', false),
        note: value.note,
        frequency: value.frequency,
        start_date: value.start_date,
        end_date: value.end_date,
        next_run_date: value.next_run_date,
        active: value.active,
    };
}

export function parseRecurringRules(value: unknown): RecurringRule[] {
    if (value === null || value === undefined) return [];
    return listFromResponse(value).map(parseRecurringRule);
}
