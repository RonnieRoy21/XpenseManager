import { useState, type FormEvent } from 'react';
import type { Profile } from '../../models/auth';
import type { ApiConfig } from '../../models/budget';
import {
    checkApiHealth,
    registerCurrentDevice,
    unregisterDevice,
    updateNotificationSettings,
    type HealthResult,
} from '../../services/accountService';
import { Icon } from '../budget/icons';

function describeResult(value: unknown): string {
    if (typeof value === 'string') return value;
    if (value === null) return 'The endpoint returned no data.';
    return JSON.stringify(value);
}

export default function AccountSettingsPage({
    config,
    profile,
    onLogout,
}: {
    config: ApiConfig;
    profile: Profile;
    onLogout: () => void;
}) {
    const [thresholdText, setThresholdText] = useState('');
    const [billRemindersEnabled, setBillRemindersEnabled] = useState(false);
    const [pushToken, setPushToken] = useState('');
    const [health, setHealth] = useState<HealthResult[]>([]);
    const [checking, setChecking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    async function checkHealth() {
        setError('');
        setChecking(true);
        try {
            setHealth(await checkApiHealth({ ...config, token: '' }));
        } catch (healthError) {
            setError(
                healthError instanceof Error
                    ? healthError.message
                    : 'Unable to check API health.',
            );
        } finally {
            setChecking(false);
        }
    }

    async function saveAlerts(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setNotice('');
        const thresholds = thresholdText
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
            .map(Number);
        if (
            thresholds.length === 0 ||
            thresholds.some((value) => !Number.isInteger(value) || value < 0 || value > 100)
        ) {
            setError('Enter one or more whole-number thresholds between 0 and 100.');
            return;
        }

        setBusy(true);
        try {
            const result = await updateNotificationSettings(
                config,
                thresholds,
                billRemindersEnabled,
            );
            setNotice(describeResult(result));
        } catch (alertError) {
            setError(
                alertError instanceof Error
                    ? alertError.message
                    : 'Unable to update notification settings.',
            );
        } finally {
            setBusy(false);
        }
    }

    async function registerDevice() {
        setError('');
        setNotice('');
        setBusy(true);
        try {
            setNotice(describeResult(await registerCurrentDevice(config)));
        } catch (deviceError) {
            setError(
                deviceError instanceof Error
                    ? deviceError.message
                    : 'Unable to register this device.',
            );
        } finally {
            setBusy(false);
        }
    }

    async function removeDevice(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setNotice('');
        if (!pushToken.trim()) {
            setError('Enter the push token to unregister.');
            return;
        }
        setBusy(true);
        try {
            setNotice(await unregisterDevice(config, pushToken.trim()));
        } catch (deviceError) {
            setError(
                deviceError instanceof Error
                    ? deviceError.message
                    : 'Unable to unregister this device.',
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="page-content app-screen">
            <section className="page-heading">
                <div>
                    <div className="eyebrow">YOUR ACCOUNT</div>
                    <h1>Settings & health</h1>
                    <p>Manage your profile connection and check the API services.</p>
                </div>
                <button className="secondary-button" type="button" onClick={onLogout}>Sign out</button>
            </section>

            {(error || notice) && (
                <div className={`alert ${error ? 'alert-error' : 'alert-success'}`} role={error ? 'alert' : 'status'}>
                    <span>{error || notice}</span>
                    <button className="alert-dismiss" type="button" onClick={() => { setError(''); setNotice(''); }} aria-label="Dismiss message">
                        <Icon name="close" size={16} />
                    </button>
                </div>
            )}

            <section className="settings-grid">
                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Profile</h2>
                            <p>Details returned by your authenticated API session.</p>
                        </div>
                    </div>
                    <div className="settings-card-body">
                        <dl className="profile-details">
                            <div><dt>Name</dt><dd>{profile.name}</dd></div>
                            <div><dt>Email</dt><dd>{profile.email}</dd></div>
                            <div><dt>Currency</dt><dd>{profile.currency}</dd></div>
                            <div><dt>Timezone</dt><dd>{profile.timezone}</dd></div>
                            <div><dt>User ID</dt><dd className="settings-user-id">{profile.user_id ?? 'Not returned by API'}</dd></div>
                        </dl>
                    </div>
                </article>

                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Notification schedule</h2>
                            <p>Set budget alert thresholds and bill reminders.</p>
                        </div>
                    </div>
                    <form className="settings-card-body settings-form" onSubmit={(event) => void saveAlerts(event)}>
                        <label className="form-field">
                            <span>Budget thresholds (%)</span>
                            <input
                                type="text"
                                value={thresholdText}
                                onChange={(event) => setThresholdText(event.target.value)}
                                placeholder="50, 80, 100"
                            />
                            <small>Comma-separated whole numbers from 0 to 100.</small>
                        </label>
                        <label className="settings-checkbox">
                            <input
                                type="checkbox"
                                checked={billRemindersEnabled}
                                onChange={(event) => setBillRemindersEnabled(event.target.checked)}
                            />
                            <span>Enable bill reminders</span>
                        </label>
                        <button className="primary-button" type="submit" disabled={busy}>Save notifications</button>
                    </form>
                </article>

                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Device notifications</h2>
                            <p>Use the backend's device registration endpoints.</p>
                        </div>
                    </div>
                    <div className="settings-card-body settings-form">
                        <button className="secondary-button" type="button" onClick={() => void registerDevice()} disabled={busy}>
                            Register this device
                        </button>
                        <form className="device-unregister-form" onSubmit={(event) => void removeDevice(event)}>
                            <label className="form-field">
                                <span>Push token to unregister</span>
                                <input
                                    type="text"
                                    value={pushToken}
                                    onChange={(event) => setPushToken(event.target.value)}
                                    autoComplete="off"
                                />
                            </label>
                            <button className="secondary-button" type="submit" disabled={busy}>Unregister device</button>
                        </form>
                    </div>
                </article>

                <article className="budget-panel settings-card settings-health-card">
                    <div className="panel-heading">
                        <div>
                            <h2>API health checks</h2>
                            <p>Public health routes for all documented service groups.</p>
                        </div>
                        <button className="primary-button" type="button" onClick={() => void checkHealth()} disabled={checking}>
                            {checking ? 'Checking…' : 'Run checks'}
                        </button>
                    </div>
                    {!health.length ? (
                        <div className="health-empty">Run checks to verify the app's API connection.</div>
                    ) : (
                        <div className="health-list">
                            {health.map((item) => (
                                <div className="health-row" key={item.path}>
                                    <span className={`health-indicator ${item.ok ? 'health-ok' : 'health-failed'}`} />
                                    <strong>{item.label}</strong>
                                    <code>{item.path}</code>
                                    <span className="health-result" title={item.message}>
                                        {item.ok ? 'Healthy' : item.status ? `HTTP ${item.status}` : 'Unavailable'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </article>
            </section>
        </div>
    );
}
