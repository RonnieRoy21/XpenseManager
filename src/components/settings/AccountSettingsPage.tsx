import { useEffect, useState, type FormEvent } from 'react';
import type { Profile } from '../../models/auth';
import type { ApiConfig } from '../../models/budget';
import {
    checkApiHealth,
    getNotificationSettings,
    getRegisteredDevices,
    registerCurrentDevice,
    unregisterDevice,
    updateNotificationSettings,
    type HealthResult,
    type RegisteredDevice,
} from '../../services/accountService';
import { Icon } from '../budget/icons';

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
    const [devicePlatform, setDevicePlatform] =
        useState<RegisteredDevice['platform']>('android');
    const [devices, setDevices] = useState<RegisteredDevice[]>([]);
    const [health, setHealth] = useState<HealthResult[]>([]);
    const [loadedConfigKey, setLoadedConfigKey] = useState('');
    const [checking, setChecking] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const apiBaseUrl = config.baseUrl;
    const apiToken = config.token;
    const configKey = JSON.stringify([apiBaseUrl, apiToken]);
    const loadingNotifications = loadedConfigKey !== configKey;

    useEffect(() => {
        let current = true;
        const requestConfig = { baseUrl: apiBaseUrl, token: apiToken };
        Promise.all([
            getNotificationSettings(requestConfig),
            getRegisteredDevices(requestConfig),
        ])
            .then(([settings, registeredDevices]) => {
                if (!current) return;
                setError('');
                setThresholdText(settings.budget_thresholds.join(', '));
                setBillRemindersEnabled(settings.bill_reminders_enabled);
                setDevices(registeredDevices);
            })
            .catch((settingsError: unknown) => {
                if (!current) return;
                setError(
                    settingsError instanceof Error
                        ? settingsError.message
                        : 'Unable to load notification settings.',
                );
            })
            .finally(() => {
                if (current) setLoadedConfigKey(configKey);
            });
        return () => {
            current = false;
        };
    }, [apiBaseUrl, apiToken, configKey]);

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
            const settings = await updateNotificationSettings(
                config,
                thresholds,
                billRemindersEnabled,
            );
            setThresholdText(settings.budget_thresholds.join(', '));
            setBillRemindersEnabled(settings.bill_reminders_enabled);
            setNotice('Notification settings saved.');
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

    async function registerDevice(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        setNotice('');
        const token = pushToken.trim();
        if (!token) {
            setError('Enter the push token to register this device.');
            return;
        }
        setBusy(true);
        try {
            const registeredDevice = await registerCurrentDevice(
                config,
                token,
                devicePlatform,
            );
            setDevices((currentDevices) => [
                registeredDevice,
                ...currentDevices.filter(
                    (device) => device.push_token !== registeredDevice.push_token,
                ),
            ]);
            setPushToken('');
            setNotice('Device registered.');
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

    async function removeDevice(token: string) {
        setError('');
        setNotice('');
        setBusy(true);
        try {
            setNotice(await unregisterDevice(config, token));
            setDevices((currentDevices) =>
                currentDevices.filter((device) => device.push_token !== token),
            );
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
                                disabled={loadingNotifications}
                            />
                            <small>Comma-separated whole numbers from 0 to 100.</small>
                        </label>
                        <label className="settings-checkbox">
                            <input
                                type="checkbox"
                                checked={billRemindersEnabled}
                                onChange={(event) => setBillRemindersEnabled(event.target.checked)}
                                disabled={loadingNotifications}
                            />
                            <span>Enable bill reminders</span>
                        </label>
                        <button className="primary-button" type="submit" disabled={busy || loadingNotifications}>
                            {loadingNotifications ? 'Loading…' : 'Save notifications'}
                        </button>
                    </form>
                </article>

                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Device notifications</h2>
                            <p>Register and remove push-provider tokens for your devices.</p>
                        </div>
                    </div>
                    <div className="settings-card-body settings-form">
                        <form className="settings-form" onSubmit={(event) => void registerDevice(event)}>
                            <label className="form-field">
                                <span>Push token</span>
                                <input
                                    type="password"
                                    value={pushToken}
                                    onChange={(event) => setPushToken(event.target.value)}
                                    autoComplete="off"
                                    disabled={busy}
                                />
                            </label>
                            <label className="form-field">
                                <span>Platform</span>
                                <select
                                    value={devicePlatform}
                                    onChange={(event) => {
                                        const platform = event.target.value;
                                        if (
                                            platform === 'android' ||
                                            platform === 'ios'
                                        ) {
                                            setDevicePlatform(platform);
                                        }
                                    }}
                                    disabled={busy}
                                >
                                    <option value="android">Android</option>
                                    <option value="ios">iOS</option>
                                </select>
                            </label>
                            <small className="settings-small">
                                This API accepts Android/iOS provider tokens. Installing the PWA alone does not create one.
                            </small>
                            <button className="secondary-button" type="submit" disabled={busy}>
                                Register device
                            </button>
                        </form>
                        {devices.length === 0 ? (
                            <div className="health-empty">No devices registered.</div>
                        ) : (
                            <div className="registered-device-list">
                                {devices.map((device) => (
                                    <div className="registered-device-row" key={device.push_token}>
                                        <div>
                                            <strong>{device.platform.toUpperCase()}</strong>
                                            <span>Last active {new Date(device.last_seen_at).toLocaleString()}</span>
                                        </div>
                                        <button
                                            className="secondary-button"
                                            type="button"
                                            onClick={() => void removeDevice(device.push_token)}
                                            disabled={busy}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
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
