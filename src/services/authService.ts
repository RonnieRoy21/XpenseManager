import { parseLoginResult, parseProfile, type LoginResult, type Profile, type SignUpInput } from '../models/auth';
import type { ApiConfig } from '../models/budget';
import { API_ENDPOINTS } from '../config/api';
import { requestJson } from './apiClient';

export async function signIn(
    baseUrl: string,
    email: string,
    password: string,
): Promise<LoginResult> {
    const response = await requestJson({ baseUrl, token: '' }, API_ENDPOINTS.auth.login, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
    });
    return parseLoginResult(response);
}

export async function signUp(
    baseUrl: string,
    input: SignUpInput,
): Promise<Profile> {
    const response = await requestJson({ baseUrl, token: '' }, API_ENDPOINTS.auth.signUp, {
        method: 'POST',
        body: JSON.stringify({
            profile: {
                user_id: null,
                name: input.name,
                email: input.email,
                currency: input.currency,
                timezone: input.timezone,
            },
            password: input.password,
        }),
    });
    return parseProfile(response);
}

export async function getProfile(config: ApiConfig): Promise<Profile> {
    const response = await requestJson(config, API_ENDPOINTS.auth.profile);
    return parseProfile(response);
}
