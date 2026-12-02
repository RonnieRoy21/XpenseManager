const API_V1 = '/api/v1';

export const API_BASE_URL = 'https://xpensemanager-qkyn.onrender.com';

export const API_ENDPOINTS = {
    health: {
        core: `${API_V1}/health`,
        alerts: `${API_V1}/alerts/health`,
        analytics: `${API_V1}/analytics/health`,
        budgets: `${API_V1}/budgets/health`,
        categories: `${API_V1}/categories/health`,
        goals: `${API_V1}/goals/health`,
        insights: `${API_V1}/insights/health`,
        mpesaDrafts: `${API_V1}/mpesa/drafts/health`,
        receipts: `${API_V1}/receipts/health`,
        recurringRules: `${API_V1}/recurring-rules/health`,
        transactions: `${API_V1}/transactions/health`,
    },
    auth: {
        login: `${API_V1}/me/login`,
        signUp: `${API_V1}/me/signUp`,
        profile: `${API_V1}/me/profile`,
    },
    alerts: {
        settings: `${API_V1}/alerts/settings`,
        registerDevice: `${API_V1}/alerts/devices/register`,
        deleteDevice: (pushToken: string) =>
            `${API_V1}/alerts/devices/delete/${encodeURIComponent(pushToken)}`,
    },
    analytics: {
        generateReport: (email: string) =>
            `${API_V1}/analytics/generate-report/${encodeURIComponent(email)}`,
    },
    budgets: {
        all: `${API_V1}/budgets/all`,
        create: `${API_V1}/budgets/new`,
        update: (id: number) => `${API_V1}/budgets/new/${id}`,
        delete: (id: number) => `${API_V1}/budgets/delete/${id}`,
    },
    categories: {
        all: `${API_V1}/categories/all`,
        create: `${API_V1}/categories/new`,
        update: (id: number | string) =>
            `${API_V1}/categories/edit/${encodeURIComponent(String(id))}`,
        delete: (id: number | string) =>
            `${API_V1}/categories/delete/${encodeURIComponent(String(id))}`,
    },
    goals: {
        all: `${API_V1}/goals/all`,
        create: `${API_V1}/goals/`,
        contribute: (id: number | string) =>
            `${API_V1}/goals/contributions/${encodeURIComponent(String(id))}`,
        delete: (id: number | string) =>
            `${API_V1}/goals/delete/${encodeURIComponent(String(id))}`,
    },
    insights: {
        monthly: `${API_V1}/insights/`,
    },
    mpesaDrafts: {
        all: `${API_V1}/mpesa/drafts/all`,
        submit: `${API_V1}/mpesa/drafts/submit`,
        confirm: (id: number) => `${API_V1}/mpesa/drafts/confirm/${id}`,
        delete: (id: number) => `${API_V1}/mpesa/drafts/delete/${id}`,
    },
    receipts: {
        upload: `${API_V1}/receipts/upload`,
        view: (transactionId: number) =>
            `${API_V1}/receipts/view/${transactionId}`,
    },
    recurringRules: {
        all: `${API_V1}/recurring-rules/all`,
        create: `${API_V1}/recurring-rules/new`,
        delete: (id: number) => `${API_V1}/recurring-rules/delete/${id}`,
    },
    transactions: {
        all: `${API_V1}/transactions/all`,
        one: (id: number) => `${API_V1}/transactions/one/${id}`,
        create: `${API_V1}/transactions/new`,
        update: (id: number) => `${API_V1}/transactions/edit/${id}`,
        delete: (id: number) => `${API_V1}/transactions/delete/${id}`,
    },
} as const;
