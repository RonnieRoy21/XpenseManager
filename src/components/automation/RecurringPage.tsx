import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import type { ManagementCategory } from '../../models/category';
import type { RecurringFrequency, RecurringRule, RecurringRuleType } from '../../models/recurringRule';
import { getManagementCategories } from '../../services/categoryService';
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

function displayDate(value: string): string {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    if (!year || !month || !day) return value;
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(year, month - 1, day),
    );
}

export function RecurringPage({ config, userId }: Props) {
    const [rules, setRules] = useState<RecurringRule[]>([]);
    const [categories, setCategories] = useState<ManagementCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [categoryError, setCategoryError] = useState<string | null>(null);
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

    const loadCategories = useCallback(async () => {
        setCategoriesLoading(true);
        setCategoryError(null);
        try {
            setCategories(await getManagementCategories(config));
        } catch (loadError) {
            setCategories([]);
            setCategoryError(errorMessage(loadError));
        } finally {
            setCategoriesLoading(false);
        }
    }, [config]);

    function refreshRules() {
        setLoading(true);
        setError(null);
        void loadRules();
        void loadCategories();
    }

    useEffect(() => {
        void Promise.resolve().then(loadRules);
    }, [loadRules]);

    useEffect(() => {
        void Promise.resolve().then(loadCategories);
    }, [loadCategories]);

    async function handleCreate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        setSaving(true);
        setError(null);
        setNotice(null);
        try {
            const endValue = String(values.get('end_date') ?? '');
            const categoryValue = String(values.get('category_id') ?? '');
            const selectedCategory = categories.find(
                (category) => String(category.id) === categoryValue,
            );
            const categoryId = Number(selectedCategory?.id);
            if (
                !selectedCategory ||
                !Number.isSafeInteger(categoryId) ||
                categoryId <= 0
            ) {
                throw new Error('Select one of your available categories.');
            }
            const amount = Number(values.get('amount'));
            if (!Number.isSafeInteger(amount) || amount <= 0) {
                throw new Error('Enter a positive whole-number amount.');
            }
            const created = await createRecurringRule(config, userId, {
                category_id: categoryId,
                type: String(values.get('type')) as RecurringRuleType,
                amount,
                note: String(values.get('note') ?? '').trim(),
                frequency: String(values.get('frequency')) as RecurringFrequency,
                start_date: String(values.get('start_date') ?? ''),
                end_date: endValue || null,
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

    const categoryNames = new Map(
        categories.map((category) => [String(category.id), category.category_name]),
    );

    return (
        <main className="automation-page">
            <header className="automation-header">
                <div>
                    <p className="automation-eyebrow">Automation</p>
                    <h1>Recurring rules</h1>
                    <p>Schedule repeat income and expenses.</p>
                </div>
                <button className="automation-button secondary" type="button" onClick={refreshRules} disabled={loading || categoriesLoading}>
                    {loading || categoriesLoading ? 'Refreshing…' : 'Refresh'}
                </button>
            </header>

            {error && <div className="automation-message error" role="alert">{error}</div>}
            {notice && <div className="automation-message success" role="status">{notice}</div>}

            <section className="automation-panel" aria-labelledby="recurring-create-heading">
                <h2 id="recurring-create-heading">Create a rule</h2>
                <form className="automation-form" onSubmit={(event) => void handleCreate(event)}>
                    <div className="automation-category-field">
                        <label htmlFor="recurring-category-id">Category</label>
                        <select
                            id="recurring-category-id"
                            name="category_id"
                            defaultValue=""
                            required
                            disabled={categoriesLoading || categoryError !== null || categories.length === 0}
                        >
                            <option value="" disabled>
                                {categoriesLoading ? 'Loading categories…' : 'Select a category'}
                            </option>
                            {categories.map((category) => (
                                <option key={String(category.id)} value={String(category.id)}>
                                    {category.category_name}
                                </option>
                            ))}
                        </select>
                        {categoryError ? (
                            <div className="automation-hint" role="alert">
                                Could not load categories.{' '}
                                <button
                                    className="automation-button secondary"
                                    type="button"
                                    onClick={() => void loadCategories()}
                                    disabled={categoriesLoading}
                                >
                                    Retry
                                </button>
                            </div>
                        ) : categories.length === 0 && !categoriesLoading ? (
                            <span className="automation-hint" role="status">
                                No categories are available. Create one before adding a recurring rule.
                            </span>
                        ) : null}
                    </div>
                    <label>
                        Type
                        <select name="type" defaultValue="expenses">
                            <option value="expenses">Expense</option>
                            <option value="income">Income</option>
                        </select>
                    </label>
                    <label>
                        Amount
                        <input name="amount" type="number" min="1" step="1" required />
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
                        Start date
                        <input name="start_date" type="date" required />
                    </label>
                    <label>
                        End date <span className="automation-hint">(optional)</span>
                        <input name="end_date" type="date" />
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
                        <button
                            className="automation-button"
                            type="submit"
                            disabled={saving || categoriesLoading || categoryError !== null || categories.length === 0}
                        >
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
                                        <strong>{rule.type === 'income' ? 'Income' : 'Expense'}</strong>
                                        <span className={`automation-badge ${rule.active ? 'active' : ''}`}>
                                            {rule.active ? 'Active' : 'Paused'}
                                        </span>
                                    </div>
                                    <p>
                                        {rule.amount} · Category {categoryNames.get(String(rule.category_id)) ?? rule.category_id} · {rule.frequency}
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
