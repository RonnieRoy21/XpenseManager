import type { ApiConfig } from '../models/budget';
import { API_ENDPOINTS } from '../config/api';
import {
    parseManagementCategories,
    parseManagementCategory,
    type ManagementCategory,
} from '../models/category';
import { requestJson, requestString } from './apiClient';

export type NewCategoryInput = {
    category_name: string;
    category_color: string;
    category_icon: string;
};

export type EditCategoryInput = NewCategoryInput & {
    category_type: string;
};

export async function getManagementCategories(
    config: ApiConfig,
): Promise<ManagementCategory[]> {
    const response = await requestJson(config, API_ENDPOINTS.categories.all);
    return parseManagementCategories(response);
}

export async function createCategory(
    config: ApiConfig,
    userId: string,
    input: NewCategoryInput,
): Promise<ManagementCategory> {
    const response = await requestJson(config, API_ENDPOINTS.categories.create, {
        method: 'POST',
        body: JSON.stringify({ id: null, user_id: userId, ...input }),
    });
    return parseManagementCategory(response);
}

export async function updateCategory(
    config: ApiConfig,
    id: ManagementCategory['id'],
    input: EditCategoryInput,
): Promise<ManagementCategory> {
    const query = new URLSearchParams({
        categoryName: input.category_name,
        categoryType: input.category_type,
        categoryIcon: input.category_icon,
        categoryColor: input.category_color,
    });
    const response = await requestJson(
        config,
        `${API_ENDPOINTS.categories.update(id)}?${query.toString()}`,
        { method: 'PATCH' },
    );
    return parseManagementCategory(response);
}

export async function deleteCategory(
    config: ApiConfig,
    id: ManagementCategory['id'],
): Promise<string> {
    return requestString(
        config,
        API_ENDPOINTS.categories.delete(id),
    );
}
