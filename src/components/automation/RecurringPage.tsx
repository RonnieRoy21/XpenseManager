import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import type { RecurringFrequency, RecurringRule, RecurringRuleType } from '../../models/recurringRule';
import {
    createRecurringRule,
    deleteRecurringRule,
    getRecurringRules,
} from '../../services/recurringRuleService';
import './automation.css';

type Props = { config: ApiConfig; userId: string };

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Something went wrong.';
}

function localDateTimeToIso(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        throw new Error('Enter a valid start date and time.');
    }
    return date.toISOString();
}

function displayDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function RecurringPage({ config, userId }: Props) {
    const [rules, setRules] = useState<RecurringRule[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const loadRules = useCallback(async () => {
        try {
            setRules(await getRecurringRules(config));
        } catch (loadError) {
            setError(errorMessage(loadError));
        } finally {
            setLoading(false);
        }
    }, [config]);

    function refreshRules() {
        setLoading(true);
        setError(null);
        void loadRules();
    }

    useEffect(() => {
        void Promise.resolve().then(loadRules);
    }, [loadRules]);

    async function handleCreate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        setSaving(true);
        setError(null);
        setNotice(null);
        try {
            const endValue = String(values.get('end_date') ?? '');
            const created = await createRecurringRule(config, userId, {
                category_id: Number(values.get('category_id')),
                rule_type: String(values.get('rule_type')) as RecurringRuleType,
                amount: Number(values.get('amount')),
                note: String(values.get('note') ?? '').trim(),
                frequency: String(values.get('frequency')) as RecurringFrequency,
                start_date: localDateTimeToIso(String(values.get('start_date') ?? '')),
                end_date: endValue ? localDateTimeToIso(endValue) : null,
                next_run_date: String(values.get('next_run_date') ?? ''),
                active: values.get('active') === 'on',
            });
            setRules((current) => [created, ...current]);
            form.reset();
            setNotice('Recurring rule created.');
        } catch (createError) {
            setError(errorMessage(createError));
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete(id: number) {
        setDeletingId(id);
        setError(null);
        setNotice(null);
        try {
            const message = await deleteRecurringRule(config, id);
            setRules((current) => current.filter((rule) => rule.id !== id));
            setNotice(message);
        } catch (deleteError) {
            setError(errorMessage(deleteError));
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <main className="automation-page">
            <header className="automation-header">
                <div>
                    <p className="automation-eyebrow">Automation</p>
                    <h1>Recurring rules</h1>
                    <p>Schedule repeat income and expenses.</p>
                </div>
                <button className="automation-button secondary" type="button" onClick={refreshRules} disabled={loading}>
                    {loading ? 'Refreshing…' : 'Refresh'}
                </button>
            </header>

            {error && <div className="automation-message error" role="alert">{error}</div>}
            {notice && <div className="automation-message success" role="status">{notice}</div>}

            <section className="automation-panel" aria-labelledby="recurring-create-heading">
                <h2 id="recurring-create-heading">Create a rule</h2>
                <form className="automation-form" onSubmit={(event) => void handleCreate(event)}>
                    <label>
                        Category ID
                        <input name="category_id" type="number" min="1" step="1" required />
                    </label>
                    <label>
                        Rule type
                        <select name="rule_type" defaultValue="expense">
                            <option value="expense">Expense</option>
                            <option value="income">Income</option>
                        </select>
                    </label>
                    <label>
                        Amount
                        <input name="amount" type="number" min="0.01" step="0.01" required />
                    </label>
                    <label>
                        Frequency
                        <select name="frequency" defaultValue="monthly">
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                        </select>
                    </label>
                    <label>
                        Note
                        <input name="note" type="text" maxLength={500} />
                    </label>
                    <label>
                        Start date and time
                        <input name="start_date" type="datetime-local" required />
                    </label>
                    <label>
                        End date and time <span className="automation-hint">(optional)</span>
                        <input name="end_date" type="datetime-local" />
                    </label>
                    <label>
                        Next run date
                        <input name="next_run_date" type="date" required />
                    </label>
                    <label className="automation-checkbox">
                        <input name="active" type="checkbox" defaultChecked />
                        Active
                    </label>
                    <div className="automation-form-actions">
                        <button className="automation-button" type="submit" disabled={saving}>
                            {saving ? 'Creating…' : 'Create rule'}
                        </button>
                    </div>
                </form>
            </section>

            <section className="automation-panel" aria-labelledby="recurring-list-heading">
                <div className="automation-section-heading">
                    <h2 id="recurring-list-heading">Your rules</h2>
                    <span className="automation-count">{rules.length}</span>
                </div>
                {loading ? (
                    <p className="automation-empty" role="status">Loading recurring rules…</p>
                ) : rules.length === 0 ? (
                    <p className="automation-empty">No recurring rules found.</p>
                ) : (
                    <ul className="automation-list">
                        {rules.map((rule) => (
                            <li className="automation-list-item" key={rule.id}>
                                <div className="automation-item-main">
                                    <div className="automation-item-title">
                                        <strong>{rule.rule_type === 'income' ? 'Income' : 'Expense'}</strong>
                                        <span className={`automation-badge ${rule.active ? 'active' : ''}`}>
                                            {rule.active ? 'Active' : 'Paused'}
                                        </span>
                                    </div>
                                    <p>
                                        {rule.amount} · Category {rule.category_id} · {rule.frequency}
                                        {rule.note ? ` · ${rule.note}` : ''}
                                    </p>
                                    <p className="automation-muted">
                                        Next run {rule.next_run_date} · Starts {displayDate(rule.start_date)}
                                        {rule.end_date ? ` · Ends ${displayDate(rule.end_date)}` : ''}
                                    </p>
                                </div>
                                <button
                                    className="automation-button danger"
                                    type="button"
                                    onClick={() => void handleDelete(rule.id)}
                                    disabled={deletingId !== null}
                                    aria-label={`Delete recurring rule ${rule.id}`}
                                >
                                    {deletingId === rule.id ? 'Deleting…' : 'Delete'}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}

export default RecurringPage;
