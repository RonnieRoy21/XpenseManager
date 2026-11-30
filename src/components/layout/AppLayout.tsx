import type { ReactNode } from 'react';
import type { Profile } from '../../models/auth';
import { Icon } from '../budget/icons';
import '../../screens/Budget.css';
import '../../styles/AppPages.css';

export type AppSection =
    | 'overview'
    | 'transactions'
    | 'budgets'
    | 'categories'
    | 'goals'
    | 'recurring'
    | 'drafts'
    | 'insights'
    | 'settings';

const navigation: { id: AppSection; label: string; glyph: string }[] = [
    { id: 'overview', label: 'Overview', glyph: '◫' },
    { id: 'transactions', label: 'Transactions', glyph: '↔' },
    { id: 'budgets', label: 'Budgets', glyph: '▤' },
    { id: 'categories', label: 'Categories', glyph: '◈' },
    { id: 'goals', label: 'Savings goals', glyph: '◎' },
    { id: 'recurring', label: 'Recurring', glyph: '⟳' },
    { id: 'drafts', label: 'M-Pesa drafts', glyph: '▣' },
    { id: 'insights', label: 'Insights & reports', glyph: '⌁' },
    { id: 'settings', label: 'Settings', glyph: '⚙' },
];

export function AppLayout({
    active,
    profile,
    children,
    onNavigate,
    onLogout,
}: {
    active: AppSection;
    profile: Profile;
    children: ReactNode;
    onNavigate: (section: AppSection) => void;
    onLogout: () => void;
}) {
    const activeLabel =
        navigation.find((item) => item.id === active)?.label ?? 'Settings';
    const initials = profile.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return (
        <div className="budget-app">
            <aside className="budget-sidebar">
                <div className="brand">
                    <span className="brand-mark"><Icon name="wallet" size={22} /></span>
                    <span>xpense<span className="brand-light">manager</span></span>
                </div>
                <div className="sidebar-label">WORKSPACE</div>
                <nav className="workspace-nav" aria-label="Main navigation">
                    {navigation.map((item) => (
                        <button
                            key={item.id}
                            className={`nav-item ${active === item.id ? 'nav-item-active' : ''}`}
                            type="button"
                            aria-current={active === item.id ? 'page' : undefined}
                            onClick={() => onNavigate(item.id)}
                        >
                            <span className="nav-glyph" aria-hidden="true">{item.glyph}</span>
                            <span>{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <div className="connection-card is-connected">
                        <span className="connection-dot" />
                        <div>
                            <strong>API connected</strong>
                            <span>Signed in as {profile.email}</span>
                        </div>
                    </div>
                    <button
                        className={`sidebar-settings ${active === 'settings' ? 'sidebar-settings-active' : ''}`}
                        type="button"
                        onClick={() => onNavigate('settings')}
                    >
                        <Icon name="settings" size={18} />
                        Settings & health
                    </button>
                    <button className="sidebar-logout" type="button" onClick={onLogout}>
                        Sign out
                    </button>
                    <div className="sidebar-footnote">Plan with clarity. Spend with confidence.</div>
                </div>
            </aside>

            <main className="budget-main">
                <header className="topbar">
                    <div className="breadcrumb">Workspace <span>/</span> {activeLabel}</div>
                    <div className="topbar-actions">
                        <span className="status-pill status-online">
                            <span className="connection-dot" />
                            Connected
                        </span>
                        <button
                            className="icon-button"
                            type="button"
                            onClick={() => onNavigate('settings')}
                            aria-label="Open settings"
                            title="Settings"
                        >
                            <Icon name="settings" />
                        </button>
                        <button
                            className="avatar"
                            type="button"
                            onClick={() => onNavigate('settings')}
                            aria-label={`Account settings for ${profile.name}`}
                        >
                            {initials || 'XM'}
                        </button>
                    </div>
                </header>
                {children}
            </main>
        </div>
    );
}
