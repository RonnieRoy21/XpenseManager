export type ManagementCategory = {
    id: number | string;
    user_id: string | null;
    category_name: string;
    category_color: string;
    category_icon: string;
    category_type?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapItem(value: unknown, key: string): unknown {
    if (!isRecord(value)) return value;
    return value[key] ?? value.data ?? value.item ?? value;
}

function parseId(value: unknown): number | string {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim()) return value;
    throw new Error('The API returned a category without a valid id.');
}

export function parseManagementCategory(value: unknown): ManagementCategory {
    const item = unwrapItem(value, 'category');
    if (!isRecord(item)) {
        throw new Error('The API returned a category in an unexpected format.');
    }

    const name = item.category_name ?? item.name;
    const color = item.category_color ?? item.color;
    const icon = item.category_icon ?? item.icon;
    const type = item.category_type ?? item.categoryType ?? item.type;
    const userId = item.user_id;
    if (typeof name !== 'string' || typeof color !== 'string' || typeof icon !== 'string') {
        throw new Error('The API returned a category with incomplete details.');
    }
    if (userId !== undefined && userId !== null && typeof userId !== 'string') {
        throw new Error('The API returned a category with an invalid user ID.');
    }
    return {
        id: parseId(item.id ?? item.category_id),
        user_id: typeof userId === 'string' ? userId : null,
        category_name: name,
        category_color: color,
        category_icon: icon,
        ...(typeof type === 'string' ? { category_type: type } : {}),
    };
}

export function parseManagementCategories(value: unknown): ManagementCategory[] {
    let items = value;
    if (isRecord(value)) {
        items = value.categories ?? value.data ?? value.items;
    }
    if (!Array.isArray(items)) {
        throw new Error('The API returned an unexpected categories list.');
    }
    return items.map(parseManagementCategory);
}
