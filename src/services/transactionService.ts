import type { ApiConfig } from '../models/budget';
import {
    parseTransaction,
    parseTransactions,
    type Transaction,
    type TransactionInput,
} from '../models/transaction';
import { requestJson, requestString } from './apiClient';

export async function getTransactions(config: ApiConfig): Promise<Transaction[]> {
    return parseTransactions(await requestJson(config, '/api/v1/transactions/all'));
}

export async function getTransaction(config: ApiConfig, id: number): Promise<Transaction> {
    return parseTransaction(await requestJson(config, `/api/v1/transactions/one/${id}`));
}

export async function createTransaction(
    config: ApiConfig,
    userId: string,
    input: TransactionInput,
): Promise<Transaction> {
    const response = await requestJson(config, '/api/v1/transactions/new', {
        method: 'POST',
        body: JSON.stringify({
            id: null,
            user_id: userId,
            ...input,
            transaction_receipt_url: '',
            transaction_source: 'manual',
            transaction_mpesa_code: '',
        }),
    });
    return parseTransaction(response);
}

export async function updateTransaction(
    config: ApiConfig,
    id: number,
    input: TransactionInput,
): Promise<Transaction> {
    const query = new URLSearchParams({
        category_id: String(input.category_id),
        amount: String(input.transaction_amount),
        type: input.transaction_type,
        date: input.transaction_date,
        note: input.transaction_note,
    });
    const response = await requestJson(
        config,
        `/api/v1/transactions/edit/${id}?${query.toString()}`,
        { method: 'PATCH' },
    );
    return parseTransaction(response);
}

export async function deleteTransaction(config: ApiConfig, id: number): Promise<string> {
    return requestString(config, `/api/v1/transactions/delete/${id}`);
}

export async function uploadReceipt(
    config: ApiConfig,
    transactionId: number,
    image: File,
): Promise<unknown> {
    const form = new FormData();
    form.append('image', image);
    const query = new URLSearchParams({ transaction_id: String(transactionId) });
    return requestJson(config, `/api/v1/receipts/upload?${query.toString()}`, {
        method: 'POST',
        body: form,
    });
}

export async function getReceiptUrl(
    config: ApiConfig,
    transactionId: number,
): Promise<unknown> {
    return requestJson(config, `/api/v1/receipts/view/${transactionId}`);
}
