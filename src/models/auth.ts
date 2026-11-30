export type Profile = {
    user_id: string | null;
    name: string;
    currency: string;
    timezone: string;
    email: string;
};

export type LoginResult = {
    token: string;
    user: Profile;
};

export type SignUpInput = {
    name: string;
    email: string;
    password: string;
    currency: string;
    timezone: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseProfile(value: unknown): Profile {
    if (!isRecord(value)) {
        throw new Error('The API returned a profile in an unexpected format.');
    }
    if (
        typeof value.name !== 'string' ||
        typeof value.email !== 'string' ||
        typeof value.currency !== 'string' ||
        typeof value.timezone !== 'string' ||
        (value.user_id !== null && typeof value.user_id !== 'string')
    ) {
        throw new Error('The API returned a profile with missing fields.');
    }
    return {
        user_id: value.user_id,
        name: value.name,
        email: value.email,
        currency: value.currency,
        timezone: value.timezone,
    };
}

export function parseLoginResult(value: unknown): LoginResult {
    if (!isRecord(value) || typeof value.token !== 'string' || !value.token) {
        throw new Error('The API did not return an access token.');
    }
    return { token: value.token, user: parseProfile(value.user) };
}
