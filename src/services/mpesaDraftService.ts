import type { ApiConfig } from '../models/budget';
import {
    parseMpesaDraft,
    parseMpesaDrafts,
    type MpesaDraft,
    type MpesaDraftInput,
} from '../models/mpesaDraft';
import { API_ENDPOINTS } from '../config/api';
import { requestJson, requestString } from './apiClient';

export async function getMpesaDrafts(config: ApiConfig): Promise<MpesaDraft[]> {
    return parseMpesaDrafts(
        await requestJson(config, API_ENDPOINTS.mpesaDrafts.all)
    );
}

export async function submitMpesaDraft(
    config: ApiConfig,
    userId: string,
    input: MpesaDraftInput
): Promise<MpesaDraft> {
    const response = await requestJson(config, API_ENDPOINTS.mpesaDrafts.submit, {
        method: 'POST',
        body: JSON.stringify({
            id: null,
            user_id: userId,
            ...input,
            // The schema requires a value until confirmation creates the transaction.
            transaction_id: 0,
            status: 'pending',
        }),
    });
    return parseMpesaDraft(response);
}

export async function confirmMpesaDraft(
    config: ApiConfig,
    id: number,
    categoryId: number,
    note: string
): Promise<MpesaDraft> {
    const query = new URLSearchParams({
        category_id: String(categoryId),
        note,
    });
    const response = await requestJson(
        config,
        `${API_ENDPOINTS.mpesaDrafts.confirm(id)}?${query.toString()}`,
        { method: 'POST' }
    );
    return parseMpesaDraft(response);
}

export async function deleteMpesaDraft(
    config: ApiConfig,
    id: number
): Promise<string> {
    return requestString(config, API_ENDPOINTS.mpesaDrafts.delete(id));
}
