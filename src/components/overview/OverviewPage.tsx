import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Profile } from '../../models/auth';
import type { ApiConfig } from '../../models/budget';
import {
    getOverviewData,
    type OverviewData,
    type OverviewTransaction,
} from '../../services/overviewService';
import { calculateFinancialOutlook } from '../../services/financialOutlook';
import type { AppSection } from '../layout/AppLayout';
import { Icon } from '../budget/icons';

function monthKey(date: string): string {
    return date.slice(0, 7);
}

function amount(value: number, currency: string): string {
    return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)} ${currency}`;
}

export default function OverviewPage({
    config,
    profile,
    onNavigate,
}: {
    config: ApiConfig;
    profile: Profile;
    onNavigate: (section: AppSection) => void;
}) {
    const [data, setData] = useState<OverviewData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [currentMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    });

    const load = useCallback(async () => {
        try {
            setData(await getOverviewData(config));
            setError('');
        } catch (loadError) {
            setError(
                loadError instanceof Error ? loadError.message : 'Unable to load your overview.',
            );
        } finally {
            setLoading(false);
        }
    }, [config]);

    useEffect(() => {
        void Promise.resolve().then(load);
    }, [load]);

    const monthlyTransactions = useMemo(
        () => data?.transactions.filter((transaction) => monthKey(transaction.transaction_date) === currentMonth) ?? [],
        [currentMonth, data],
    );
    const monthlyBudgets = useMemo(
        () => data?.budgets.filter((budget) => monthKey(budget.budget_month) === currentMonth) ?? [],
        [currentMonth, data],
    );
    const outlookResult = useMemo(() => {
        if (!data) return { outlook: null, error: '' };
        try {
            return { outlook: calculateFinancialOutlook(data, currentMonth), error: '' };
        } catch (outlookError) {
            return {
                outlook: null,
                error: outlookError instanceof Error
                    ? outlookError.message
                    : 'Unable to calculate your financial outlook.',
            };
        }
    }, [currentMonth, data]);
    const outlook = outlookResult.outlook;
    const urgentGoalCount = outlook?.goals.filter(
        (goal) => goal.status === 'urgent' || goal.status === 'overdue',
    ).length ?? 0;
    const behindGoalCount = outlook?.goals.filter((goal) => goal.status === 'behind').length ?? 0;
    const monthlyExpenses = monthlyTransactions.filter(
        (transaction) => transaction.transaction_type === 'expense',
    );
    const income = monthlyTransactions
        .filter((transaction) => transaction.transaction_type === 'income')
        .reduce((sum, transaction) => sum + transaction.transaction_amount, 0);
    const expenses = monthlyExpenses
        .reduce((sum, transaction) => sum + transaction.transaction_amount, 0);
    const planned = monthlyBudgets.reduce((sum, budget) => sum + budget.limit_amount, 0);
    const categoryNames = new Map(data?.categories.map((category) => [category.id, category.name]) ?? []);
    const recentTransactions = [...(data?.transactions ?? [])]
        .sort((left, right) => right.transaction_date.localeCompare(left.transaction_date))
        .slice(0, 5);

    function renderTransaction(transaction: OverviewTransaction) {
        const categoryName = categoryNames.get(transaction.category_id) ?? `Category ${transaction.category_id}`;
        return (
            <div className="overview-transaction" key={transaction.id}>
                <span className={`transaction-type-mark ${transaction.transaction_type}`}>
                    {transaction.transaction_type === 'income' ? '+' : '−'}
                </span>
                <span className="overview-transaction-info">
                    <strong>{transaction.transaction_note || categoryName}</strong>
                    <small>{categoryName} · {new Date(transaction.transaction_date).toLocaleDateString()}</small>
                </span>
                <strong className={`overview-transaction-amount ${transaction.transaction_type}`}>
                    {transaction.transaction_type === 'expense' ? '−' : '+'}{amount(transaction.transaction_amount, profile.currency)}
                </strong>
            </div>
        );
    }

    return (
        <div className="page-content app-screen overview-page">
            <section className="page-heading">
                <div>
                    <div className="eyebrow">YOUR FINANCIAL SNAPSHOT</div>
                    <h1>Good to see you, {profile.name.split(' ')[0]}.</h1>
                    <p>A clear view of your money, all in one place.</p>
                </div>
                <button className="primary-button" type="button" onClick={() => onNavigate('transactions')}>
                    <Icon name="plus" size={18} />
                    Add transaction
                </button>
            </section>

            {error && (
                <div className="alert alert-error" role="alert">
                    <span>{error}</span>
                    <button className="text-button" type="button" onClick={() => { setLoading(true); void load(); }}>
                        Try again
                    </button>
                </div>
            )}
            {outlookResult.error && (
                <div className="alert alert-error" role="alert">
                    <span>{outlookResult.error}</span>
                </div>
            )}

            <section className="summary-grid overview-summary" aria-label="Monthly overview">
                <article className="summary-card summary-primary">
                    <div className="summary-topline">
                        <span className="summary-icon"><Icon name="wallet" /></span>
                        <span className="summary-caption">PLANNED THIS MONTH</span>
                    </div>
                    <div className="summary-value">{loading || !data ? '—' : amount(planned, profile.currency)}</div>
                    <div className="summary-foot">{data ? `${monthlyBudgets.length} budget limits` : 'Budget totals'}</div>
                    <div className="summary-decoration" aria-hidden="true" />
                </article>
                <article className="summary-card">
                    <div className="summary-topline">
                        <span className="summary-icon summary-icon-lime">↘</span>
                        <span className="summary-caption">INCOME THIS MONTH</span>
                    </div>
                    <div className="summary-value">{loading || !data ? '—' : amount(income, profile.currency)}</div>
                    <div className="summary-foot">From recorded transactions</div>
                </article>
                <article className="summary-card">
                    <div className="summary-topline">
                        <span className="summary-icon summary-icon-peach">↗</span>
                        <span className="summary-caption">OUTGOING THIS MONTH</span>
                    </div>
                    <div className="summary-value">{loading || !data ? '—' : amount(expenses, profile.currency)}</div>
                    <div className="summary-foot">{data ? `From ${monthlyExpenses.length} outgoing transactions` : 'Transaction totals'}</div>
                </article>
            </section>

            <section className="overview-grid">
                <article className="budget-panel overview-list-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Recent transactions</h2>
                            <p>Your latest recorded activity</p>
                        </div>
                        <button className="text-button" type="button" onClick={() => onNavigate('transactions')}>View all</button>
                    </div>
                    {loading ? (
                        <div className="overview-empty"><span className="loading-spinner" /> Loading activity…</div>
                    ) : recentTransactions.length ? (
                        <div className="overview-transactions">{recentTransactions.map(renderTransaction)}</div>
                    ) : (
                        <div className="overview-empty">
                            {data
                                ? 'No transactions returned yet. Add one to start your history.'
                                : 'Recent activity is unavailable until the overview loads.'}
                        </div>
                    )}
                </article>

                <div className="overview-side-stack">
                    <article className="budget-panel overview-quick-card">
                        <div className="panel-heading">
                            <div>
                                <h2>Quick access</h2>
                                <p>Jump into your workspace</p>
                            </div>
                        </div>
                        <div className="quick-links">
                            <button type="button" onClick={() => onNavigate('budgets')}><span>▤</span> Manage budgets <b>→</b></button>
                            <button type="button" onClick={() => onNavigate('goals')}><span>◎</span> Savings goals <b>→</b></button>
                            <button type="button" onClick={() => onNavigate('drafts')}><span>▣</span> Review M-Pesa drafts <b>→</b></button>
                        </div>
                    </article>
                    <article className="budget-panel overview-outlook-card">
                        <div className="panel-heading">
                            <div>
                                <h2>Monthly outlook</h2>
                                <p>Scheduled cash flow and goals</p>
                            </div>
                            <button className="text-button" type="button" onClick={() => onNavigate('insights')}>
                                Insights
                            </button>
                        </div>
                        {loading || !outlook ? (
                            <div className="overview-outlook-loading">
                                {loading ? 'Loading outlook…' : 'Outlook unavailable'}
                            </div>
                        ) : (
                            <div className="overview-outlook-body">
                                <span className="overview-outlook-label">ESTIMATED REMAINING THIS MONTH</span>
                                <strong className={outlook.projectedRemaining < 0 ? 'overview-outlook-negative' : ''}>
                                    {amount(outlook.projectedRemaining, profile.currency)}
                                </strong>
                                <div className="overview-outlook-lines">
                                    <p>
                                        <span>Future recurring income</span>
                                        <b>{amount(outlook.futureRecurringIncome, profile.currency)}</b>
                                    </p>
                                    <p>
                                        <span>Scheduled bills</span>
                                        <b>{amount(outlook.pendingBillsTotal, profile.currency)}</b>
                                    </p>
                                    <p>
                                        <span>Budget room</span>
                                        <b>{amount(outlook.budgetRemaining, profile.currency)}</b>
                                    </p>
                                </div>
                                <p className="overview-goal-status">
                                    {urgentGoalCount > 0
                                        ? `${urgentGoalCount} goal${urgentGoalCount === 1 ? '' : 's'} need urgent attention.`
                                        : behindGoalCount > 0
                                            ? 'Some goals are behind their required contribution pace.'
                                            : outlook.goals.length
                                                ? 'Your goals are on pace for their deadlines.'
                                                : 'No savings goals set yet.'}
                                </p>
                            </div>
                        )}
                    </article>
                    <article className="goal-highlight">
                        <div className="goal-highlight-top">
                            <span className="goal-highlight-icon">◎</span>
                            <span>YOUR SAVINGS GOALS</span>
                        </div>
                        <strong>{loading || !data ? '—' : String(data.goals.length)}</strong>
                        <p>Goals you’re working toward</p>
                        <button type="button" onClick={() => onNavigate('goals')}>View goals <span>→</span></button>
                    </article>
                </div>
            </section>

            <p className="page-footnote">
                The monthly outlook is an estimate based on recorded transactions, recurring schedules, budget limits, and recent goal contributions.
            </p>
        </div>
    );
}
