import { useState, type ReactNode } from 'react';
import { SessionProvider, useSession } from '../auth/SessionContext';
import AuthPage from '../components/auth/AuthPage';
import { AppLayout, type AppSection } from '../components/layout/AppLayout';
import AccountSettingsPage from '../components/settings/AccountSettingsPage';
import InsightsPage from '../components/insights/InsightsPage';
import TransactionsPage from '../components/transactions/TransactionsPage';
import CategoriesPage from '../components/management/CategoriesPage';
import GoalsPage from '../components/management/GoalsPage';
import RecurringPage from '../components/automation/RecurringPage';
import MpesaDraftsPage from '../components/automation/MpesaDraftsPage';
import OverviewPage from '../components/overview/OverviewPage';
import Budget from './Budget';

function AppContent() {
    const session = useSession();
    const [active, setActive] = useState<AppSection>('overview');
    const [authBusy, setAuthBusy] = useState(false);

    async function login(email: string, password: string) {
        setAuthBusy(true);
        try {
            await session.login(email, password);
        } finally {
            setAuthBusy(false);
        }
    }

    async function register(input: Parameters<typeof session.register>[0]) {
        setAuthBusy(true);
        try {
            return await session.register(input);
        } finally {
            setAuthBusy(false);
        }
    }

    if (!session.token || !session.profile) {
        if (session.loadingProfile) {
            return (
                <main className="auth-loading">
                    <span className="loading-spinner" />
                    <p>Connecting to your account…</p>
                </main>
            );
        }
        return (
            <AuthPage
                error={session.authError}
                busy={authBusy}
                onLogin={login}
                onRegister={register}
            />
        );
    }

    const { config, profile } = session;
    const userId = profile.user_id ?? '';
    let screen: ReactNode;

    switch (active) {
        case 'transactions':
            screen = <TransactionsPage config={config} userId={userId} />;
            break;
        case 'budgets':
            screen = (
                <Budget
                    config={config}
                    userId={userId}
                    currency={profile.currency}
                />
            );
            break;
        case 'categories':
            screen = <CategoriesPage config={config} userId={userId} />;
            break;
        case 'goals':
            screen = <GoalsPage config={config} userId={userId} />;
            break;
        case 'recurring':
            screen = <RecurringPage config={config} userId={userId} />;
            break;
        case 'drafts':
            screen = <MpesaDraftsPage config={config} userId={userId} />;
            break;
        case 'insights':
            screen = (
                <InsightsPage
                    config={config}
                    profileEmail={profile.email}
                    currency={profile.currency}
                />
            );
            break;
        case 'settings':
            screen = (
                <AccountSettingsPage
                    config={config}
                    profile={profile}
                    onLogout={session.logout}
                />
            );
            break;
        case 'overview':
        default:
            screen = (
                <OverviewPage
                    config={config}
                    profile={profile}
                    onNavigate={setActive}
                />
            );
    }

    return (
        <AppLayout
            active={active}
            profile={profile}
            onNavigate={setActive}
            onLogout={() => {
                session.logout();
                setActive('overview');
            }}
        >
            {screen}
        </AppLayout>
    );
}

function App() {
    return (
        <SessionProvider>
            <AppContent />
        </SessionProvider>
    );
}

export default App;
