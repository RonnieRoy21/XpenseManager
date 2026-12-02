export type Transaction = {
    id: number;
    transaction_date: string;
    transaction_amount: number;
    category_id: number;
    transaction_type: 'income' | 'expense';
    transaction_note: string;
    transaction_receipt_url: string;
    transaction_source: string;
    transaction_mpesa_code: string;
    recurring_rule_id: number | null;
};

export type TransactionInput = {
    transaction_date: string;
    transaction_amount: number;
    category_id: number;
    transaction_type: 'income' | 'expense';
    transaction_note: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numericField(value: unknown, field: string): number {
    const parsed = Number(value);
    if (!Number.isInteger(parsed)) {
        throw new Error(`The API returned an invalid transaction ${field}.`);
    }
    return parsed;
}

export function parseTransaction(value: unknown): Transaction {
    const item = isRecord(value)
        ? value.transaction ?? value.data ?? value.item ?? value
        : value;
    if (
        !isRecord(item) ||
        typeof item.transaction_date !== 'string' ||
        (item.transaction_type !== 'income' && item.transaction_type !== 'expense')
    ) {
        throw new Error('The API returned a transaction in an unexpected format.');
    }
    const note = item.transaction_note ?? '';
    const receiptUrl = item.transaction_receipt_url ?? '';
    const source = item.transaction_source ?? 'manual';
    const mpesaCode = item.transaction_mpesa_code ?? '';
    const recurringRuleId = item.recurring_rule_id;
    if (
        typeof note !== 'string' ||
        typeof receiptUrl !== 'string' ||
        typeof source !== 'string' ||
        typeof mpesaCode !== 'string'
    ) {
        throw new Error('The API returned incomplete transaction details.');
    }
    return {
        id: numericField(item.id, 'id'),
        transaction_date: item.transaction_date.slice(0, 10),
        transaction_amount: numericField(item.transaction_amount, 'amount'),
        category_id: numericField(item.category_id, 'category id'),
        transaction_type: item.transaction_type,
        transaction_note: note,
        transaction_receipt_url: receiptUrl,
        transaction_source: source,
        transaction_mpesa_code: mpesaCode,
        recurring_rule_id: recurringRuleId === null || recurringRuleId === undefined
            ? null
            : numericField(recurringRuleId, 'recurring rule id'),
    };
}

export function parseTransactions(value: unknown): Transaction[] {
    if (value === null || value === undefined) return [];
    let items: unknown = value;
    if (isRecord(value)) {
        items = value.transactions ?? value.data ?? value.items;
    }
    if (!Array.isArray(items)) {
        throw new Error('The API returned an unexpected transactions list.');
    }
    return items.map(parseTransaction);
}
