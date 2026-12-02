export type Budget = {
    id: number;
    category_id: number;
    limit_amount: number;
    budget_month: string;
};

export type Category = {
    id: number;
    name: string;
    user_id: string | null;
};

export type BudgetInput = {
    categoryId: number;
    amount: number;
    month: string;
};

export type ApiConfig = {
    baseUrl: string;
    token: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberField(value: unknown, field: string): number {
    const parsed = typeof value === 'number' ? value : Number(value);
    if (!Number.isInteger(parsed)) {
        throw new Error(`The API returned an invalid "${field}" value.`);
    }
    return parsed;
}

function listFromResponse(value: unknown, key: string): unknown[] {
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
        const collection = value[key] ?? value.data ?? value.items;
        if (Array.isArray(collection)) return collection;
    }
    throw new Error(`The API returned an unexpected ${key} list.`);
}

export function parseBudget(value: unknown): Budget {
    if (!isRecord(value)) {
        throw new Error('The API returned a budget in an unexpected format.');
    }
    if (typeof value.budget_month !== 'string') {
        throw new Error('The API returned a budget without a valid month.');
    }
    return {
        id: numberField(value.id, 'id'),
        category_id: numberField(value.category_id, 'category_id'),
        limit_amount: numberField(value.limit_amount, 'limit_amount'),
        budget_month: value.budget_month,
    };
}

export function parseBudgets(value: unknown): Budget[] {
    if (value === null || value === undefined) return [];
    return listFromResponse(value, 'budgets').map(parseBudget);
}

export function parseCategories(value: unknown): Category[] {
    return listFromResponse(value, 'categories').map((item) => {
        if (!isRecord(item)) {
            throw new Error('The API returned a category in an unexpected format.');
        }
        const id = item.id ?? item.category_id;
        const name = item.name ?? item.category_name ?? item.title;
        const userId = item.user_id;
        if (typeof name !== 'string' || name.trim() === '') {
            throw new Error('The API returned a category without a name.');
        }
        if (userId !== undefined && userId !== null && typeof userId !== 'string') {
            throw new Error('The API returned a category with an invalid user ID.');
        }
        return {
            id: numberField(id, 'category id'),
            name: name.trim(),
            user_id: typeof userId === 'string' ? userId : null,
        };
    });
}
