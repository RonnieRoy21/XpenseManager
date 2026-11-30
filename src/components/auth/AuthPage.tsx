import { useState, type FormEvent } from 'react';
import type { Profile, SignUpInput } from '../../models/auth';
import { Icon } from '../budget/icons';
import './AuthPage.css';

type AuthPageProps = {
    error: string;
    busy: boolean;
    onLogin: (email: string, password: string) => Promise<void>;
    onRegister: (input: SignUpInput) => Promise<Profile>;
};

function AuthPage({ error, busy, onLogin, onRegister }: AuthPageProps) {
    const [mode, setMode] = useState<'login' | 'register'>('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [currency, setCurrency] = useState('KES');
    const [timezone, setTimezone] = useState('Africa/Nairobi');
    const [formError, setFormError] = useState('');
    const [notice, setNotice] = useState('');

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError('');
        setNotice('');

        try {
            if (mode === 'login') {
                await onLogin(email.trim(), password);
            } else {
                await onRegister(
                    {
                        name: name.trim(),
                        email: email.trim(),
                        password,
                        currency: currency.trim().toUpperCase(),
                        timezone: timezone.trim(),
                    },
                );
                setMode('login');
                setPassword('');
                setNotice('Account created. Sign in with your new credentials.');
            }
        } catch (submitError) {
            setFormError(
                submitError instanceof Error
                    ? submitError.message
                    : 'Unable to complete the request.',
            );
        }
    }

    return (
        <main className="auth-page">
            <section className="auth-story">
                <div className="auth-brand">
                    <span className="brand-mark"><Icon name="wallet" size={22} /></span>
                    <span>xpense<span className="brand-light">manager</span></span>
                </div>
                <div className="story-copy">
                    <span className="auth-kicker">A CLEARER VIEW OF YOUR MONEY</span>
                    <h1>Make room for what matters.</h1>
                    <p>One calm place to understand your spending, shape a plan, and make progress toward your goals.</p>
                    <div className="story-points">
                        <div><span className="story-check">✓</span> Track everyday spending</div>
                        <div><span className="story-check">✓</span> Plan budgets that fit your life</div>
                        <div><span className="story-check">✓</span> Keep your goals in sight</div>
                    </div>
                </div>
                <div className="story-decoration story-decoration-one" />
                <div className="story-decoration story-decoration-two" />
                <div className="story-footer">Your finances, organized around you.</div>
            </section>

            <section className="auth-panel">
                <div className="auth-form-wrap">
                    <div className="auth-form-heading">
                        <span className="auth-kicker">{mode === 'login' ? 'WELCOME BACK' : 'GET STARTED'}</span>
                        <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
                        <p>{mode === 'login' ? 'Pick up right where you left off.' : 'Your next step toward a more intentional money life.'}</p>
                    </div>

                    <div className="auth-tabs" role="tablist" aria-label="Account access">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'login'}
                            className={mode === 'login' ? 'auth-tab auth-tab-active' : 'auth-tab'}
                            onClick={() => { setMode('login'); setShowPassword(false); setFormError(''); setNotice(''); }}
                        >
                            Sign in
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={mode === 'register'}
                            className={mode === 'register' ? 'auth-tab auth-tab-active' : 'auth-tab'}
                            onClick={() => { setMode('register'); setShowPassword(false); setFormError(''); setNotice(''); }}
                        >
                            Create account
                        </button>
                    </div>

                    <form className="auth-form" onSubmit={(event) => void submit(event)}>
                        {mode === 'register' && (
                            <>
                                <label className="auth-field">
                                    <span>Your name</span>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        autoComplete="name"
                                        required
                                    />
                                </label>
                                <div className="auth-two-fields">
                                    <label className="auth-field">
                                        <span>Currency</span>
                                        <input
                                            type="text"
                                            maxLength={3}
                                            value={currency}
                                            onChange={(event) => setCurrency(event.target.value)}
                                            required
                                        />
                                    </label>
                                    <label className="auth-field">
                                        <span>Timezone</span>
                                        <input
                                            type="text"
                                            value={timezone}
                                            onChange={(event) => setTimezone(event.target.value)}
                                            required
                                        />
                                    </label>
                                </div>
                            </>
                        )}
                        <label className="auth-field">
                            <span>Email address</span>
                            <input
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                autoComplete="email"
                                required
                            />
                        </label>
                        <div className="auth-field">
                            <label className="auth-field-label" htmlFor="auth-password">Password</label>
                            <div className="auth-password-control">
                                <input
                                    id="auth-password"
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                    minLength={6}
                                    required
                                />
                                <button
                                    className="auth-password-toggle"
                                    type="button"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    aria-pressed={showPassword}
                                    onClick={() => setShowPassword((visible) => !visible)}
                                >
                                    <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
                                </button>
                            </div>
                        </div>

                        {(formError || error) && (
                            <div className="auth-message auth-message-error" role="alert">
                                {formError || error}
                            </div>
                        )}
                        {notice && <div className="auth-message auth-message-success" role="status">{notice}</div>}

                        <button className="auth-submit" type="submit" disabled={busy}>
                            {busy
                                ? 'Please wait…'
                                : mode === 'login'
                                  ? 'Sign in'
                                  : 'Create account'}
                        </button>
                    </form>

                    <p className="auth-privacy">
                        Your password is used only to authenticate with XpenseManager.
                    </p>
                </div>
                <div className="auth-mobile-brand">
                    <span className="brand-mark"><Icon name="wallet" size={20} /></span>
                    xpense<span className="brand-light">manager</span>
                </div>
            </section>
        </main>
    );
}

export default AuthPage;
