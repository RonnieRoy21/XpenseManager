export type MpesaDirection = 'sent' | 'received';

export type MpesaDraft = {
    id: number;
    user_id: string;
    mpesa_code: string;
    amount: number;
    direction: MpesaDirection;
    counterparty: string;
    occurred_at: string;
    transaction_id: number;
    status: string;
    suggested_category_id: number | null;
};

export type MpesaDraftInput = Omit<
    MpesaDraft,
    'id' | 'user_id' | 'transaction_id' | 'status' | 'suggested_category_id'
> & {
    suggested_category_id: number;
};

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
        const collection = value.drafts ?? value.data ?? value.items;
        if (Array.isArray(collection)) return collection;
    }
    throw new Error('The API returned an unexpected M-Pesa drafts list.');
}

export function parseMpesaDraft(value: unknown): MpesaDraft {
    if (!isRecord(value)) {
        throw new Error('The API returned an M-Pesa draft in an unexpected format.');
    }
    if (
        typeof value.user_id !== 'string' ||
        typeof value.mpesa_code !== 'string' ||
        typeof value.counterparty !== 'string' ||
        typeof value.occurred_at !== 'string' ||
        typeof value.status !== 'string' ||
        (value.direction !== 'sent' && value.direction !== 'received') ||
        !(typeof value.transaction_id === 'number' || typeof value.transaction_id === 'string') ||
        !(typeof value.suggested_category_id === 'number' ||
            value.suggested_category_id === null)
    ) {
        throw new Error('The API returned an M-Pesa draft with invalid fields.');
    }
    return {
        id: numberField(value.id, 'id'),
        user_id: value.user_id,
        mpesa_code: value.mpesa_code,
        amount: numberField(value.amount, 'amount'),
        direction: value.direction,
        counterparty: value.counterparty,
        occurred_at: value.occurred_at,
        transaction_id: numberField(value.transaction_id, 'transaction_id'),
        status: value.status,
        suggested_category_id:
            value.suggested_category_id === null
                ? null
                : numberField(value.suggested_category_id, 'suggested_category_id'),
    };
}

export function parseMpesaDrafts(value: unknown): MpesaDraft[] {
    return listFromResponse(value).map(parseMpesaDraft);
}
