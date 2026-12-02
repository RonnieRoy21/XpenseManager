import type { RecurringRule } from '../models/recurringRule';
import type { OverviewData } from './overviewService';

const DAY_MS = 24 * 60 * 60 * 1000;

export type ForecastMonth = {
    month: string;
    label: string;
    recurringIncome: number;
    recurringExpenses: number;
};

export type BudgetProgress = {
    id: number;
    categoryName: string;
    limit: number;
    spent: number;
    remaining: number;
    percent: number;
};

export type PendingBill = {
    ruleId: number;
    description: string;
    categoryName: string;
    frequency: string;
    amount: number;
    nextDueDate: string;
    occurrences: number;
    total: number;
};

export type GoalOutlook = {
    id: number;
    name: string;
    target: number;
    saved: number;
    remaining: number;
    progressPercent: number;
    deadline: string;
    daysRemaining: number;
    recentPacePerMonth: number;
    recentPeriodDays: number;
    requiredPerMonth: number;
    status: 'complete' | 'overdue' | 'urgent' | 'approaching' | 'behind' | 'on-track';
};

export type FinancialOutlook = {
    month: string;
    monthLabel: string;
    budgetCycleEnds: string;
    recordedIncome: number;
    currentSpending: number;
    expectedRecurringIncome: number;
    futureRecurringIncome: number;
    pendingBills: PendingBill[];
    pendingBillsTotal: number;
    projectedRemaining: number;
    budgetLimit: number;
    budgetRemaining: number;
    budgetOverLimit: number;
    budgetProgress: BudgetProgress[];
    goals: GoalOutlook[];
    forecast: ForecastMonth[];
};

function dayTimestamp(value: string, label: string): number {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) throw new Error(`The API returned an invalid ${label} date.`);
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const timestamp = Date.UTC(year, month - 1, day);
    const parsed = new Date(timestamp);
    if (
        parsed.getUTCFullYear() !== year ||
        parsed.getUTCMonth() !== month - 1 ||
        parsed.getUTCDate() !== day
    ) {
        throw new Error(`The API returned an invalid ${label} date.`);
    }
    return timestamp;
}

function monthRange(month: string): { start: number; end: number } {
    const match = /^(\d{4})-(\d{2})$/.exec(month);
    if (!match) throw new Error('Select a valid month.');
    const year = Number(match[1]);
    const monthNumber = Number(match[2]);
    if (monthNumber < 1 || monthNumber > 12) throw new Error('Select a valid month.');
    return {
        start: Date.UTC(year, monthNumber - 1, 1),
        end: Date.UTC(year, monthNumber, 0),
    };
}

function monthKey(timestamp: number): string {
    const date = new Date(timestamp);
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function dateKey(timestamp: number): string {
    const date = new Date(timestamp);
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function monthOffset(month: string, offset: number): string {
    const { start } = monthRange(month);
    return monthKey(new Date(start).setUTCMonth(new Date(start).getUTCMonth() + offset));
}

function monthLabel(month: string): string {
    const { start } = monthRange(month);
    return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(start);
}

function monthEndDate(month: string): string {
    return dateKey(monthRange(month).end);
}

function monthDay(timestamp: number, anchorDay: number): number {
    const date = new Date(timestamp);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), Math.min(anchorDay, lastDay));
}

function nextMonthDay(timestamp: number, anchorDay: number): number {
    const date = new Date(timestamp);
    return monthDay(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1), anchorDay);
}

function forEachOccurrence(
    rule: RecurringRule,
    from: number,
    through: number,
    visit: (occurrence: number) => void,
): void {
    if (!rule.active || from > through) return;
    const nextRun = dayTimestamp(rule.next_run_date, 'recurring rule next-run');
    const startDate = dayTimestamp(rule.start_date, 'recurring rule start');
    const endDate = rule.end_date
        ? dayTimestamp(rule.end_date, 'recurring rule end')
        : Number.POSITIVE_INFINITY;
    const lower = Math.max(from, nextRun, startDate);
    const upper = Math.min(through, endDate);
    if (lower > upper) return;

    if (rule.frequency === 'daily' || rule.frequency === 'weekly') {
        const step = rule.frequency === 'daily' ? DAY_MS : 7 * DAY_MS;
        const offset = Math.max(0, Math.ceil((lower - nextRun) / step));
        for (let occurrence = nextRun + offset * step; occurrence <= upper; occurrence += step) {
            visit(occurrence);
        }
        return;
    }

    const anchorDay = new Date(nextRun).getUTCDate();
    const lowerMonth = Date.UTC(
        new Date(lower).getUTCFullYear(),
        new Date(lower).getUTCMonth(),
        1,
    );
    let occurrence = monthDay(lowerMonth, anchorDay);
    if (occurrence < lower) occurrence = nextMonthDay(lowerMonth, anchorDay);
    while (occurrence <= upper) {
        visit(occurrence);
        occurrence = nextMonthDay(occurrence, anchorDay);
    }
}

function sumOccurrences(
    rules: RecurringRule[],
    type: 'income' | 'expenses',
    from: number,
    through: number,
): number {
    let total = 0;
    for (const rule of rules) {
        if (rule.type !== type) continue;
        forEachOccurrence(rule, from, through, () => {
            total += rule.amount;
        });
    }
    return total;
}

export function calculateFinancialOutlook(
    data: OverviewData,
    month: string,
    now = new Date(),
): FinancialOutlook {
    const { start: monthStart, end: monthEnd } = monthRange(month);
    const todayStart = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const todayMonth = monthKey(todayStart);
    const remainingStart = month < todayMonth
        ? monthEnd + DAY_MS
        : Math.max(monthStart, todayStart);
    const monthTransactions = data.transactions.filter(
        (transaction) => transaction.transaction_date.slice(0, 7) === month,
    );
    const recordedIncome = monthTransactions
        .filter((transaction) => transaction.transaction_type === 'income')
        .reduce((sum, transaction) => sum + transaction.transaction_amount, 0);
    const currentSpending = monthTransactions
        .filter((transaction) => transaction.transaction_type === 'expense')
        .reduce((sum, transaction) => sum + transaction.transaction_amount, 0);

    const spendingByCategory = new Map<number, number>();
    for (const transaction of monthTransactions) {
        if (transaction.transaction_type !== 'expense') continue;
        spendingByCategory.set(
            transaction.category_id,
            (spendingByCategory.get(transaction.category_id) ?? 0) +
                transaction.transaction_amount,
        );
    }

    const categoryNames = new Map(
        data.categories.map((category) => [category.id, category.name]),
    );
    const budgetProgress = data.budgets
        .filter((budget) => budget.budget_month.slice(0, 7) === month)
        .map((budget) => {
            const spent = spendingByCategory.get(budget.category_id) ?? 0;
            const remaining = budget.limit_amount - spent;
            return {
                id: budget.id,
                categoryName: categoryNames.get(budget.category_id) ?? `Category ${budget.category_id}`,
                limit: budget.limit_amount,
                spent,
                remaining,
                percent: budget.limit_amount > 0
                    ? Math.min(100, Math.round((spent / budget.limit_amount) * 100))
                    : 0,
            };
        });
    const budgetLimit = budgetProgress.reduce((sum, budget) => sum + budget.limit, 0);
    const budgetRemaining = budgetProgress.reduce(
        (sum, budget) => sum + Math.max(0, budget.remaining),
        0,
    );
    const budgetOverLimit = budgetProgress.reduce(
        (sum, budget) => sum + Math.max(0, -budget.remaining),
        0,
    );

    const goals = data.goals.map((goal) => {
        const deadline = dayTimestamp(goal.deadline, 'goal deadline');
        const daysRemaining = Math.floor((deadline - todayStart) / DAY_MS);
        const saved = Math.max(0, goal.current_amount);
        const remaining = Math.max(0, goal.target_amount - saved);
        const recentPeriodDays = Math.min(
            30,
            Math.max(1, goal.recent_contribution_period_days),
        );
        const recentPacePerMonth = Math.max(
            0,
            (goal.recent_contribution_amount / recentPeriodDays) * 30,
        );
        const requiredPerMonth = daysRemaining > 0
            ? (remaining / daysRemaining) * 30
            : 0;
        const behind = remaining > 0 &&
            (daysRemaining <= 0 ||
                recentPacePerMonth < requiredPerMonth);
        let status: GoalOutlook['status'];
        if (remaining === 0) {
            status = 'complete';
        } else if (daysRemaining < 0) {
            status = 'overdue';
        } else if (daysRemaining <= 30 && behind) {
            status = 'urgent';
        } else if (daysRemaining <= 30) {
            status = 'approaching';
        } else if (behind) {
            status = 'behind';
        } else {
            status = 'on-track';
        }

        return {
            id: goal.id,
            name: goal.name,
            target: goal.target_amount,
            saved,
            remaining,
            progressPercent: Math.min(
                100,
                Math.round((saved / goal.target_amount) * 100),
            ),
            deadline: goal.deadline,
            daysRemaining,
            recentPacePerMonth,
            recentPeriodDays,
            requiredPerMonth,
            status,
        };
    });

    const forecast = Array.from({ length: 6 }, (_, index) => {
        const forecastMonth = monthOffset(month, index);
        const { start, end } = monthRange(forecastMonth);
        return {
            month: forecastMonth,
            label: monthLabel(forecastMonth),
            recurringIncome: sumOccurrences(data.recurringRules, 'income', start, end),
            recurringExpenses: sumOccurrences(data.recurringRules, 'expenses', start, end),
        };
    });

    const linkedTransactions = new Set<number>();
    const pendingByRule = new Map<number, PendingBill>();
    let futureRecurringIncome = 0;
    let pendingBillsTotal = 0;
    for (const rule of data.recurringRules) {
        if (!rule.active || remainingStart > monthEnd) continue;
        forEachOccurrence(rule, remainingStart, monthEnd, (occurrence) => {
            const occurrenceDate = dateKey(occurrence);
            const transaction = monthTransactions.find((item) =>
                !linkedTransactions.has(item.id) &&
                item.transaction_date === occurrenceDate &&
                item.transaction_type === (rule.type === 'income' ? 'income' : 'expense') &&
                item.transaction_amount === rule.amount &&
                item.category_id === rule.category_id &&
                (item.recurring_rule_id === null || item.recurring_rule_id === rule.id),
            );
            if (transaction) {
                linkedTransactions.add(transaction.id);
                return;
            }
            if (rule.type === 'income') {
                futureRecurringIncome += rule.amount;
                return;
            }
            const bill = pendingByRule.get(rule.id);
            if (bill) {
                bill.occurrences += 1;
                bill.total += rule.amount;
                if (occurrenceDate < bill.nextDueDate) bill.nextDueDate = occurrenceDate;
            } else {
                pendingByRule.set(rule.id, {
                    ruleId: rule.id,
                    description: rule.note || categoryNames.get(rule.category_id) || `Category ${rule.category_id}`,
                    categoryName: categoryNames.get(rule.category_id) ?? `Category ${rule.category_id}`,
                    frequency: rule.frequency,
                    amount: rule.amount,
                    nextDueDate: occurrenceDate,
                    occurrences: 1,
                    total: rule.amount,
                });
            }
            pendingBillsTotal += rule.amount;
        });
    }

    const pendingBills = [...pendingByRule.values()].sort(
        (left, right) => left.nextDueDate.localeCompare(right.nextDueDate),
    );
    const forecastMonth = forecast[0];
    return {
        month,
        monthLabel: monthLabel(month),
        budgetCycleEnds: monthEndDate(month),
        recordedIncome,
        currentSpending,
        expectedRecurringIncome: forecastMonth?.recurringIncome ?? 0,
        futureRecurringIncome,
        pendingBills,
        pendingBillsTotal,
        projectedRemaining:
            recordedIncome + futureRecurringIncome - currentSpending - pendingBillsTotal,
        budgetLimit,
        budgetRemaining,
        budgetOverLimit,
        budgetProgress,
        goals,
        forecast,
    };
}
