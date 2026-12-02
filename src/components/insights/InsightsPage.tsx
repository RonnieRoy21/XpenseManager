import { useMemo, useState, type FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import { calculateFinancialOutlook } from '../../services/financialOutlook';
import { getOverviewData, type OverviewData } from '../../services/overviewService';
import { generateAndEmailReport } from '../../services/insightsService';
import { Icon } from '../budget/icons';

function currentMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function amount(value: number, currency: string): string {
    return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)} ${currency}`;
}

function displayDate(value: string): string {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

function statusLabel(status: string, daysRemaining: number): string {
    if (status === 'complete') return 'Target reached';
    if (status === 'overdue') return `Overdue by ${Math.abs(daysRemaining)} days`;
    if (daysRemaining === 0) return 'Due today';
    if (status === 'urgent') return `Urgent · ${daysRemaining} days left`;
    if (status === 'approaching') return `Approaching · ${daysRemaining} days left`;
    if (status === 'behind') return 'Behind pace';
    return 'On track';
}

function goalAdvice(
    status: string,
    requiredPerMonth: number,
    remaining: number,
    currency: string,
): string {
    if (status === 'complete') return 'You have reached this savings target.';
    if (status === 'overdue') {
        return 'The deadline has passed. Review the target or deadline, then decide whether to continue contributing.';
    }
    if (status === 'urgent') {
        return `Urgent: to meet the deadline, aim to contribute about ${amount(requiredPerMonth, currency)} per month.`;
    }
    if (status === 'approaching') {
        return `The deadline is close. About ${amount(requiredPerMonth, currency)} per month is needed for the remaining ${amount(remaining, currency)}.`;
    }
    if (status === 'behind') {
        return `Your recent pace is below the rate needed. Aim for about ${amount(requiredPerMonth, currency)} per month to meet the deadline.`;
    }
    return 'Your recent contribution pace is sufficient for the current deadline.';
}

function errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

export default function InsightsPage({
    config,
    profileEmail,
    currency,
}: {
    config: ApiConfig;
    profileEmail: string;
    currency: string;
}) {
    const [month, setMonth] = useState(currentMonth);
    const [reportEmail, setReportEmail] = useState(profileEmail);
    const [data, setData] = useState<OverviewData | null>(null);
    const [reportResult, setReportResult] = useState<unknown>();
    const [busy, setBusy] = useState<'insights' | 'report' | null>(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const outlookResult = useMemo(() => {
        if (!data) return { outlook: null, error: '' };
        try {
            return { outlook: calculateFinancialOutlook(data, month), error: '' };
        } catch (calculationError) {
            return {
                outlook: null,
                error: errorMessage(calculationError, 'Unable to calculate this outlook.'),
            };
        }
    }, [data, month]);

    async function loadInsights() {
        setBusy('insights');
        setError('');
        setNotice('');
        try {
            if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
                throw new Error('Select a valid month.');
            }
            setData(await getOverviewData(config));
        } catch (requestError) {
            setError(errorMessage(requestError, 'Unable to load your financial outlook.'));
        } finally {
            setBusy(null);
        }
    }

    async function sendReport(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setBusy('report');
        setError('');
        setNotice('');
        try {
            const response = await generateAndEmailReport(config, reportEmail.trim());
            setReportResult(response);
            if (response === null) {
                setNotice('The report endpoint returned no data.');
            }
        } catch (requestError) {
            setError(errorMessage(requestError, 'Unable to request the report.'));
        } finally {
            setBusy(null);
        }
    }

    const outlook = outlookResult.outlook;
    const maximumForecast = outlook
        ? Math.max(
            1,
            ...outlook.forecast.flatMap((item) => [
                item.recurringIncome,
                item.recurringExpenses,
            ]),
        )
        : 1;

    return (
        <div className="page-content app-screen insights-page">
            <section className="page-heading">
                <div>
                    <div className="eyebrow">SEE THE BIGGER PICTURE</div>
                    <h1>Insights & reports</h1>
                    <p>Understand your scheduled cash flow, budget limits, upcoming bills, and savings goals.</p>
                </div>
            </section>

            {(error || outlookResult.error || notice) && (
                <div
                    className={`alert ${error || outlookResult.error ? 'alert-error' : 'alert-success'}`}
                    role={error || outlookResult.error ? 'alert' : 'status'}
                >
                    <span>{error || outlookResult.error || notice}</span>
                    <button
                        className="alert-dismiss"
                        type="button"
                        onClick={() => { setError(''); setNotice(''); }}
                        aria-label="Dismiss message"
                    >
                        <Icon name="close" size={16} />
                    </button>
                </div>
            )}

            <section className="settings-grid insights-grid">
                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Financial outlook</h2>
                            <p>Calculated from your transactions, budgets, goals, and recurring rules.</p>
                        </div>
                    </div>
                    <div className="settings-card-body insights-controls">
                        <label className="form-field">
                            <span>Month</span>
                            <input
                                type="month"
                                value={month}
                                onChange={(event) => setMonth(event.target.value)}
                            />
                        </label>
                        <button
                            className="primary-button"
                            type="button"
                            onClick={() => void loadInsights()}
                            disabled={busy !== null}
                        >
                            {busy === 'insights' ? 'Loading…' : 'Load outlook'}
                        </button>
                    </div>
                </article>

                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Email a report</h2>
                            <p>Ask the backend to generate and send a report.</p>
                        </div>
                    </div>
                    <form
                        className="settings-card-body settings-form"
                        onSubmit={(event) => void sendReport(event)}
                    >
                        <label className="form-field">
                            <span>Recipient email</span>
                            <input
                                type="email"
                                value={reportEmail}
                                onChange={(event) => setReportEmail(event.target.value)}
                                required
                            />
                        </label>
                        <button className="primary-button" type="submit" disabled={busy !== null}>
                            {busy === 'report' ? 'Requesting…' : 'Generate & send report'}
                        </button>
                    </form>
                    {reportResult !== undefined && (
                        <pre className="response-preview" aria-label="Report response">
                            {typeof reportResult === 'string'
                                ? reportResult
                                : JSON.stringify(reportResult, null, 2)}
                        </pre>
                    )}
                </article>
            </section>

            {outlook && (
                <div className="outlook-content">
                    <section className="budget-panel outlook-summary">
                        <div className="panel-heading">
                            <div>
                                <h2>{outlook.monthLabel} at a glance</h2>
                                <p>Recorded activity and recurring items still scheduled this month.</p>
                            </div>
                        </div>
                        <div className="outlook-metrics">
                            <article>
                                <span>RECORDED INCOME</span>
                                <strong>{amount(outlook.recordedIncome, currency)}</strong>
                            </article>
                            <article>
                                <span>SPENDING SO FAR</span>
                                <strong>{amount(outlook.currentSpending, currency)}</strong>
                            </article>
                            <article>
                                <span>RECURRING INCOME THIS MONTH</span>
                                <strong>{amount(outlook.expectedRecurringIncome, currency)}</strong>
                            </article>
                            <article className={outlook.projectedRemaining < 0 ? 'metric-negative' : ''}>
                                <span>PROJECTED REMAINING</span>
                                <strong>{amount(outlook.projectedRemaining, currency)}</strong>
                            </article>
                        </div>
                        <p className="outlook-formula">
                            Estimate = recorded income + future scheduled recurring income − recorded spending − future scheduled recurring bills.
                            It excludes unrecorded one-off income and expenses; budget limits are shown separately.
                        </p>
                    </section>

                    <section className="budget-panel forecast-panel">
                        <div className="panel-heading">
                            <div>
                                <h2>Recurring cash flow</h2>
                                <p>Scheduled income and expenses for the next six months.</p>
                            </div>
                        </div>
                        {outlook.forecast.some((item) => item.recurringIncome || item.recurringExpenses) ? (
                            <div className="forecast-chart">
                                {outlook.forecast.map((item) => (
                                    <div className="forecast-column" key={item.month}>
                                        <div className="forecast-bars">
                                            <span
                                                className="forecast-bar forecast-income"
                                                title={`Income: ${amount(item.recurringIncome, currency)}`}
                                                style={{ height: `${(item.recurringIncome / maximumForecast) * 100}%` }}
                                            />
                                            <span
                                                className="forecast-bar forecast-expense"
                                                title={`Expenses: ${amount(item.recurringExpenses, currency)}`}
                                                style={{ height: `${(item.recurringExpenses / maximumForecast) * 100}%` }}
                                            />
                                        </div>
                                        <strong>{item.label}</strong>
                                        <small>
                                            <span className="forecast-income-text">+{amount(item.recurringIncome, currency)}</span>
                                            <span className="forecast-expense-text">−{amount(item.recurringExpenses, currency)}</span>
                                        </small>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="outlook-empty">No active recurring income or expenses are scheduled in this six-month period.</div>
                        )}
                        <div className="forecast-legend">
                            <span><i className="forecast-income-dot" /> Recurring income</span>
                            <span><i className="forecast-expense-dot" /> Recurring expenses</span>
                        </div>
                    </section>

                    <div className="outlook-detail-grid">
                        <section className="budget-panel">
                            <div className="panel-heading">
                                <div>
                                    <h2>Budget limits & spending</h2>
                                    <p>
                                        {amount(outlook.budgetRemaining, currency)} remains within limits
                                        {outlook.budgetOverLimit > 0
                                            ? ` · ${amount(outlook.budgetOverLimit, currency)} over budget`
                                            : ''}
                                    </p>
                                </div>
                            </div>
                            {outlook.budgetProgress.length ? (
                                <div className="outlook-list">
                                    {outlook.budgetProgress.map((budget) => (
                                        <article className="budget-progress-row" key={budget.id}>
                                            <div className="outlook-row-heading">
                                                <strong>{budget.categoryName}</strong>
                                                <span>{amount(budget.spent, currency)} / {amount(budget.limit, currency)}</span>
                                            </div>
                                            <div
                                                className="outlook-progress-track"
                                                role="progressbar"
                                                aria-label={`${budget.categoryName} budget used`}
                                                aria-valuenow={budget.percent}
                                                aria-valuemin={0}
                                                aria-valuemax={100}
                                            >
                                                <span
                                                    className={budget.remaining < 0 ? 'progress-over' : ''}
                                                    style={{ width: `${budget.percent}%` }}
                                                />
                                            </div>
                                            <small className={budget.remaining < 0 ? 'outlook-over-budget' : ''}>
                                                {budget.remaining < 0
                                                    ? `${amount(Math.abs(budget.remaining), currency)} over limit`
                                                    : `${amount(budget.remaining, currency)} remaining`}
                                            </small>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div className="outlook-empty">No budget limits are set for {outlook.monthLabel}.</div>
                            )}
                        </section>

                        <section className="budget-panel">
                            <div className="panel-heading">
                                <div>
                                    <h2>Upcoming recurring bills</h2>
                                    <p>{amount(outlook.pendingBillsTotal, currency)} scheduled for the rest of the month</p>
                                </div>
                            </div>
                            {outlook.pendingBills.length ? (
                                <div className="outlook-list">
                                    {outlook.pendingBills.map((bill) => (
                                        <article className="bill-row" key={bill.ruleId}>
                                            <span className="bill-date">{displayDate(bill.nextDueDate)}</span>
                                            <span className="bill-details">
                                                <strong>{bill.description}</strong>
                                                <small>
                                                    {bill.categoryName} · {bill.occurrences} occurrence{bill.occurrences === 1 ? '' : 's'}
                                                </small>
                                            </span>
                                            <strong>{amount(bill.total, currency)}</strong>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div className="outlook-empty">No recurring expenses are scheduled for the rest of this month.</div>
                            )}
                            <p className="outlook-disclaimer">
                                These are schedule-based estimates, not confirmation that a bill is unpaid.
                            </p>
                        </section>
                    </div>

                    <section className="budget-panel goal-outlook-panel">
                        <div className="panel-heading">
                            <div>
                                <h2>Savings goal pace</h2>
                                <p>Progress and recent contribution speed compared with each deadline.</p>
                            </div>
                        </div>
                        {outlook.goals.length ? (
                            <div className="goal-outlook-list">
                                {outlook.goals.map((goal) => (
                                    <article className={`goal-outlook-card goal-status-${goal.status}`} key={goal.id}>
                                        <div className="goal-outlook-header">
                                            <div>
                                                <h3>{goal.name}</h3>
                                                <p>Deadline: {displayDate(goal.deadline)}</p>
                                            </div>
                                            <span className={`goal-status-badge goal-status-${goal.status}`}>
                                                {statusLabel(goal.status, goal.daysRemaining)}
                                            </span>
                                        </div>
                                        <div className="outlook-progress-track goal-progress-track">
                                            <span style={{ width: `${goal.progressPercent}%` }} />
                                        </div>
                                        <div className="goal-progress-labels">
                                            <span>{amount(goal.saved, currency)} saved ({goal.progressPercent}%)</span>
                                            <span>{amount(goal.remaining, currency)} to go of {amount(goal.target, currency)}</span>
                                        </div>
                                        <div className="goal-pace-grid">
                                            <div>
                                                <span>RECENT PACE · LAST {goal.recentPeriodDays} DAYS</span>
                                                <strong>{amount(goal.recentPacePerMonth, currency)} / month</strong>
                                            </div>
                                            {goal.status !== 'complete' && goal.status !== 'overdue' && (
                                                <div>
                                                    <span>ESTIMATED PACE NEEDED</span>
                                                    <strong>{amount(goal.requiredPerMonth, currency)} / month</strong>
                                                </div>
                                            )}
                                        </div>
                                        <p className={`goal-advice ${goal.status === 'urgent' || goal.status === 'overdue' ? 'goal-advice-urgent' : ''}`}>
                                            {goalAdvice(
                                                goal.status,
                                                goal.requiredPerMonth,
                                                goal.remaining,
                                                currency,
                                            )}
                                        </p>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className="outlook-empty">No savings goals have been set yet.</div>
                        )}
                        <p className="outlook-disclaimer">
                            Goal pace uses contributions recorded in the last 30 days. Suggested amounts are estimates; contribute only what fits your finances.
                        </p>
                    </section>
                </div>
            )}
        </div>
    );
}
