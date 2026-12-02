const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
    configuredApiBaseUrl || 'https://xpensemanager-qkyn.onrender.com/api/v1'
).replace(/\/+$/, '');

export const API_ENDPOINTS = {
    health: {
        core: '/health',
        alerts: '/alerts/health',
        analytics: '/analytics/health',
        budgets: '/budgets/health',
        categories: '/categories/health',
        goals: '/goals/health',
        insights: '/insights/health',
        mpesaDrafts: '/mpesa/drafts/health',
        receipts: '/receipts/health',
        recurringRules: '/recurring-rules/health',
        transactions: '/transactions/health',
    },
    auth: {
        login: '/me/login',
        signUp: '/me/signUp',
        profile: '/me/profile',
    },
    alerts: {
        settings: '/alerts/settings',
        devices: '/alerts/devices',
        registerDevice: '/alerts/devices/register',
        deleteDevice: (pushToken: string) =>
            `/alerts/devices/delete/${encodeURIComponent(pushToken)}`,
    },
    analytics: {
        generateReport: (email: string) =>
            `/analytics/generate-report/${encodeURIComponent(email)}`,
    },
    budgets: {
        all: '/budgets/all',
        create: '/budgets/new',
        update: (id: number) => `/budgets/new/${id}`,
        delete: (id: number) => `/budgets/delete/${id}`,
    },
    categories: {
        all: '/categories/all',
        create: '/categories/new',
        update: (id: number | string) =>
            `/categories/edit/${encodeURIComponent(String(id))}`,
        delete: (id: number | string) =>
            `/categories/delete/${encodeURIComponent(String(id))}`,
    },
    goals: {
        all: '/goals/all',
        create: '/goals/',
        contribute: (id: number | string) =>
            `/goals/contributions/${encodeURIComponent(String(id))}`,
        delete: (id: number | string) =>
            `/goals/delete/${encodeURIComponent(String(id))}`,
    },
    insights: {
        monthly: '/insights/',
    },
    mpesaDrafts: {
        all: '/mpesa/drafts/all',
        submit: '/mpesa/drafts/submit',
        confirm: (id: number) => `/mpesa/drafts/confirm/${id}`,
        delete: (id: number) => `/mpesa/drafts/delete/${id}`,
    },
    receipts: {
        upload: '/receipts/upload',
        view: (transactionId: number) => `/receipts/view/${transactionId}`,
    },
    recurringRules: {
        all: '/recurring-rules/all',
        create: '/recurring-rules/new',
        delete: (id: number) => `/recurring-rules/delete/${id}`,
    },
    transactions: {
        all: '/transactions/all',
        one: (id: number) => `/transactions/one/${id}`,
        create: '/transactions/new',
        update: (id: number) => `/transactions/edit/${id}`,
        delete: (id: number) => `/transactions/delete/${id}`,
    },
} as const;
