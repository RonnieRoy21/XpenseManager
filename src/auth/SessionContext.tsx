import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { type Profile, type SignUpInput } from '../models/auth';
import { getProfile, signIn, signUp } from '../services/authService';
import type { ApiConfig } from '../models/budget';

export const DEFAULT_API_URL =
    'https://xpensemanager-qkyn.onrender.com';

const API_BASE_URL = import.meta.env.DEV ? '' : DEFAULT_API_URL;

const TOKEN_STORAGE_KEY = 'xpensemanager_access_token';
const USER_STORAGE_KEY = 'xpensemanager_user_id';

type SessionValue = {
    config: ApiConfig;
    token: string;
    profile: Profile | null;
    loadingProfile: boolean;
    authError: string;
    login: (email: string, password: string) => Promise<void>;
    register: (input: SignUpInput) => Promise<Profile>;
    logout: () => void;
    clearAuthError: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
    useEffect(() => {
        localStorage.removeItem('xpensemanager_api_url');
    }, []);

    const [token, setToken] = useState(
        () => sessionStorage.getItem(TOKEN_STORAGE_KEY) ?? '',
    );
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loadingProfile, setLoadingProfile] = useState(
        () => Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY)),
    );
    const [authError, setAuthError] = useState('');
    const config = useMemo<ApiConfig>(
        () => ({ baseUrl: API_BASE_URL, token }),
        [token],
    );

    const refreshProfile = useCallback(async () => {
        if (!token) return;
        try {
            const nextProfile = await getProfile(config);
            setProfile(nextProfile);
            setAuthError('');
        } catch (error) {
            setAuthError(
                error instanceof Error ? error.message : 'Unable to load your profile.',
            );
        } finally {
            setLoadingProfile(false);
        }
    }, [config, token]);

    useEffect(() => {
        void Promise.resolve().then(refreshProfile);
    }, [refreshProfile]);

    const login = useCallback(
        async (email: string, password: string) => {
            setAuthError('');
            const result = await signIn(API_BASE_URL, email, password);
            sessionStorage.setItem(TOKEN_STORAGE_KEY, result.token);
            if (result.user.user_id) {
                localStorage.setItem(USER_STORAGE_KEY, result.user.user_id);
            }
            setProfile(result.user);
            setLoadingProfile(false);
            setToken(result.token);
        },
        [],
    );

    const register = useCallback(
        async (input: SignUpInput) => {
            setAuthError('');
            return signUp(API_BASE_URL, input);
        },
        [],
    );

    const logout = useCallback(() => {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        setToken('');
        setProfile(null);
        setAuthError('');
        setLoadingProfile(false);
    }, []);

    const value = useMemo<SessionValue>(
        () => ({
            config,
            token,
            profile,
            loadingProfile,
            authError,
            login,
            register,
            logout,
            clearAuthError: () => setAuthError(''),
        }),
        [
            config,
            token,
            profile,
            loadingProfile,
            authError,
            login,
            register,
            logout,
        ],
    );

    return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
    const value = useContext(SessionContext);
    if (!value) {
        throw new Error('useSession must be used within a SessionProvider.');
    }
    return value;
}
