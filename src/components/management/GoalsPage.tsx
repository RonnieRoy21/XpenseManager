import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import type { ManagementCategory } from '../../models/category';
import type { Goal } from '../../models/goal';
import { getManagementCategories } from '../../services/categoryService';
import {
    contributeToGoal,
    createGoal,
    deleteGoal,
    getGoals,
} from '../../services/goalService';
import './management.css';

type Props = { config: ApiConfig; userId: string };
type GoalFormState = { name: string; target_amount: string; deadline: string };
type ContributionFormState = { amount: string; date: string };

const EMPTY_GOAL: GoalFormState = { name: '', target_amount: '', deadline: '' };
const today = () => {
    const date = new Date();
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return localDate.toISOString().slice(0, 10);
};
const EMPTY_CONTRIBUTION: ContributionFormState = { amount: '', date: today() };

function errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

function formatAmount(amount: number): string {
    return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function GoalsPage({ config, userId }: Props) {
    const [goals, setGoals] = useState<Goal[]>([]);
    const [categories, setCategories] = useState<ManagementCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [categoryError, setCategoryError] = useState('');
    const [actionError, setActionError] = useState('');
    const [notice, setNotice] = useState('');
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState<GoalFormState>(EMPTY_GOAL);
    const [contributingId, setContributingId] = useState<Goal['id'] | null>(null);
    const [contribution, setContribution] = useState<ContributionFormState>(EMPTY_CONTRIBUTION);
    const [deleting, setDeleting] = useState<Goal | null>(null);

    const loadData = useCallback(async () => {
        if (!config.token.trim()) {
            setGoals([]);
            setLoadError('An API token is required to load goals.');
            setLoading(false);
            return;
        }
        setLoading(true);
        const goalsPromise = getGoals(config);
        const categoriesPromise = getManagementCategories(config);
        const [goalResult, categoryResult] = await Promise.allSettled([goalsPromise, categoriesPromise]);
        if (goalResult.status === 'fulfilled') {
            setGoals(goalResult.value);
            setLoadError('');
        } else {
            setLoadError(errorMessage(goalResult.reason, 'Unable to load goals.'));
        }
        if (categoryResult.status === 'fulfilled') {
            setCategories(categoryResult.value);
            setCategoryError('');
        } else {
            setCategories([]);
            setCategoryError(errorMessage(categoryResult.reason, 'Category context is unavailable.'));
        }
        setLoading(false);
    }, [config]);

    useEffect(() => {
        void Promise.resolve().then(loadData);
    }, [loadData]);

    async function saveGoal(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setActionError('');
        const targetAmount = Number(form.target_amount);
        if (!config.token.trim()) {
            setActionError('An API token is required to create a goal.');
            return;
        }
        if (!userId.trim()) {
            setActionError('A user ID is required to create a goal.');
            return;
        }
        if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
            setActionError('Enter a target amount greater than zero.');
            return;
        }
        if (!form.name.trim() || !form.deadline) {
            setActionError('Enter a goal name and deadline.');
            return;
        }
        setSaving(true);
        try {
            await createGoal(config, userId, {
                name: form.name.trim(),
                target_amount: targetAmount,
                deadline: form.deadline,
            });
            setCreating(false);
            setForm(EMPTY_GOAL);
            setNotice('Goal created.');
            await loadData();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to create this goal.'));
        } finally {
            setSaving(false);
        }
    }

    async function saveContribution(event: FormEvent<HTMLFormElement>, goal: Goal) {
        event.preventDefault();
        setActionError('');
        const amount = Number(contribution.amount);
        if (!config.token.trim()) {
            setActionError('An API token is required to add a contribution.');
            return;
        }
        if (!Number.isSafeInteger(amount) || amount <= 0) {
            setActionError('Enter a positive whole-number contribution amount.');
            return;
        }
        if (!contribution.date) {
            setActionError('Choose a contribution date.');
            return;
        }
        setSaving(true);
        try {
            await contributeToGoal(config, goal.id, amount, contribution.date);
            setContributingId(null);
            setContribution(EMPTY_CONTRIBUTION);
            setNotice(`Contribution added to ${goal.name}.`);
            await loadData();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to add this contribution.'));
        } finally {
            setSaving(false);
        }
    }

    async function removeGoal() {
        if (!deleting) return;
        setActionError('');
        setSaving(true);
        try {
            setNotice(await deleteGoal(config, deleting.id));
            setDeleting(null);
            await loadData();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to delete this goal.'));
        } finally {
            setSaving(false);
        }
    }

    const categoryNames = new Map(categories.map((category) => [String(category.id), category.category_name]));

    return (
        <main className="management-page">
            <header className="management-header">
                <div>
                    <p className="management-eyebrow">Plan for what matters</p>
                    <h1>Goals</h1>
                    <p className="management-description">
                        Set a target, track contributions, and keep an eye on your deadline.
                    </p>
                </div>
                <button
                    className="management-button management-button--primary"
                    type="button"
                    onClick={() => { setCreating(true); setActionError(''); setNotice(''); }}
                >
                    Create goal
                </button>
            </header>

            {loadError && (
                <div className="management-alert" role="alert">
                    <span>{loadError}</span>
                    <button className="management-button" type="button" onClick={() => void loadData()}>
                        Retry
                    </button>
                </div>
            )}
            {categoryError && !loadError && (
                <p className="management-muted" role="status">
                    Category context is unavailable. Goals can still be managed.
                </p>
            )}
            {actionError && <p className="management-alert" role="alert">{actionError}</p>}
            {notice && <p className="management-notice" role="status">{notice}</p>}

            {creating && (
                <section className="management-panel" aria-labelledby="goal-form-title">
                    <h2 id="goal-form-title">New goal</h2>
                    <form className="management-form" onSubmit={(event) => void saveGoal(event)}>
                        <label>
                            Goal name
                            <input
                                autoFocus
                                required
                                value={form.name}
                                onChange={(event) => setForm({ ...form, name: event.target.value })}
                            />
                        </label>
                        <label>
                            Target amount
                            <input
                                required
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={form.target_amount}
                                onChange={(event) => setForm({ ...form, target_amount: event.target.value })}
                            />
                        </label>
                        <label>
                            Deadline
                            <input
                                required
                                type="date"
                                value={form.deadline}
                                onChange={(event) => setForm({ ...form, deadline: event.target.value })}
                            />
                        </label>
                        <div className="management-form-actions">
                            <button className="management-button management-button--primary" type="submit" disabled={saving}>
                                {saving ? 'Saving…' : 'Create goal'}
                            </button>
                            <button className="management-button" type="button" onClick={() => { setCreating(false); setForm(EMPTY_GOAL); }} disabled={saving}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {loading ? (
                <p className="management-muted" role="status">Loading goals…</p>
            ) : goals.length === 0 && !loadError ? (
                <section className="management-empty">
                    <h2>No goals have been set yet</h2>
                    <p>Create a savings goal to start tracking progress.</p>
                </section>
            ) : (
                <ul className="management-card-grid management-card-grid--goals">
                    {goals.map((goal) => {
                        const categoryContext = goal.category_id == null
                            ? undefined
                            : categoryNames.get(String(goal.category_id));
                        const savedAmount = goal.current_amount ?? 0;
                        const progressValue = Math.min(
                            Math.max(savedAmount, 0),
                            goal.target_amount,
                        );
                        const progressPercent = goal.target_amount > 0
                            ? Math.round((progressValue / goal.target_amount) * 100)
                            : 0;
                        return (
                            <li className="management-card management-goal-card" key={String(goal.id)}>
                                <div className="management-card-copy">
                                    <h2>{goal.name}</h2>
                                    {categoryContext && <p>Category: {categoryContext}</p>}
                                    <div className="management-goal-progress">
                                        <div className="management-goal-progress-label">
                                            <span>
                                                {formatAmount(savedAmount)} of {formatAmount(goal.target_amount)} saved
                                            </span>
                                            <span>{progressPercent}%</span>
                                        </div>
                                        <progress
                                            max={goal.target_amount}
                                            value={progressValue}
                                            aria-label={`${goal.name} progress`}
                                        >
                                            {progressPercent}%
                                        </progress>
                                    </div>
                                    <p>Deadline: <time dateTime={goal.deadline}>{goal.deadline}</time></p>
                                </div>
                                <div className="management-card-actions">
                                    <button
                                        className="management-button management-button--primary"
                                        type="button"
                                        onClick={() => {
                                            setContributingId(goal.id);
                                            setContribution(EMPTY_CONTRIBUTION);
                                            setActionError('');
                                        }}
                                    >
                                        Add contribution
                                    </button>
                                    <button
                                        className="management-button management-button--danger"
                                        type="button"
                                        onClick={() => { setDeleting(goal); setActionError(''); }}
                                    >
                                        Delete
                                    </button>
                                </div>
                                {contributingId === goal.id && (
                                    <form className="management-inline-form" onSubmit={(event) => void saveContribution(event, goal)}>
                                        <label>
                                            Contribution amount
                                            <input
                                                required
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={contribution.amount}
                                                onChange={(event) => setContribution({ ...contribution, amount: event.target.value })}
                                            />
                                        </label>
                                        <label>
                                            Contribution date
                                            <input
                                                required
                                                type="date"
                                                value={contribution.date}
                                                onChange={(event) => setContribution({ ...contribution, date: event.target.value })}
                                            />
                                        </label>
                                        <div className="management-form-actions">
                                            <button className="management-button management-button--primary" type="submit" disabled={saving}>
                                                {saving ? 'Adding…' : 'Save contribution'}
                                            </button>
                                            <button className="management-button" type="button" onClick={() => setContributingId(null)} disabled={saving}>
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                )}
                                {deleting?.id === goal.id && (
                                    <div className="management-confirm" role="group" aria-label={`Confirm deleting ${goal.name}`}>
                                        <span>Delete this goal?</span>
                                        <button className="management-button management-button--danger" type="button" onClick={() => void removeGoal()} disabled={saving}>
                                            {saving ? 'Deleting…' : 'Confirm delete'}
                                        </button>
                                        <button className="management-button" type="button" onClick={() => setDeleting(null)} disabled={saving}>
                                            Keep
                                        </button>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </main>
    );
}

export default GoalsPage;
