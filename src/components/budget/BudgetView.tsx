import { useMemo } from 'react';
import type { Budget, BudgetInput, Category } from '../../models/budget';
import {
    BudgetFormDialog,
    DeleteBudgetDialog,
} from './BudgetDialogs';
import { Icon } from './icons';

function formatAmount(amount: number, currency: string): string {
    return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(amount)} ${currency}`;
}

function monthLabel(month: string): string {
    const [year, value] = month.split('-').map(Number);
    if (!year || !value) return month;
    return new Date(year, value - 1).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
    });
}

export type BudgetViewProps = {
    budgets: Budget[];
    categories: Category[];
    currency: string;
    selectedMonth: string;
    search: string;
    loading: boolean;
    saving: boolean;
    formOpen: boolean;
    editing: Budget | null;
    deleting: Budget | null;
    loadError: string;
    actionError: string;
    notice: string;
    onSelectedMonthChange: (month: string) => void;
    onSearchChange: (search: string) => void;
    onRefresh: () => void;
    onCreate: () => void;
    onEdit: (budget: Budget) => void;
    onCloseForm: () => void;
    onSaveBudget: (input: BudgetInput) => void;
    onRequestDelete: (budget: Budget) => void;
    onCloseDelete: () => void;
    onDelete: () => void;
    onDismissNotice: () => void;
}

export function BudgetView(props: BudgetViewProps) {
    const {
        budgets,
        categories,
        currency,
        selectedMonth,
        search,
        loading,
        saving,
        formOpen,
        editing,
        deleting,
        loadError,
        actionError,
        notice,
    } = props;

    const monthBudgets = useMemo(
        () => budgets.filter((budget) => budget.budget_month.startsWith(selectedMonth)),
        [budgets, selectedMonth],
    );
    const categoryNames = useMemo(
        () => new Map(categories.map((category) => [category.id, category.name])),
        [categories],
    );
    const visibleBudgets = useMemo(() => {
        const query = search.trim().toLowerCase();
        return monthBudgets
            .filter((budget) => {
                const name = categoryNames.get(budget.category_id) ?? '';
                return !query || name.toLowerCase().includes(query);
            })
            .sort((left, right) => left.category_id - right.category_id);
    }, [categoryNames, monthBudgets, search]);
    const totalLimit = monthBudgets.reduce(
        (total, budget) => total + budget.limit_amount,
        0,
    );
    return (
        <>
            <div className="page-content">
                    <section className="page-heading">
                        <div>
                            <div className="eyebrow">YOUR MONEY, IN FOCUS</div>
                            <h1>Budgets</h1>
                            <p>Set thoughtful limits for the things you spend on.</p>
                        </div>
                        <div className="heading-actions">
                            <label className="month-picker">
                                <span className="sr-only">Select budget month</span>
                                <input
                                    type="month"
                                    value={selectedMonth}
                                    onChange={(event) => props.onSelectedMonthChange(event.target.value)}
                                />
                            </label>
                            <button className="primary-button" type="button" onClick={props.onCreate}>
                                <Icon name="plus" size={18} />
                                New budget
                            </button>
                        </div>
                    </section>

                    <section className="summary-grid" aria-label="Budget summary">
                        <article className="summary-card summary-primary">
                            <div className="summary-topline">
                                <span className="summary-icon"><Icon name="wallet" /></span>
                                <span className="summary-caption">TOTAL PLANNED</span>
                            </div>
                            <div className="summary-value">{formatAmount(totalLimit, currency)}</div>
                            <div className="summary-foot">{monthLabel(selectedMonth)} allocation</div>
                            <div className="summary-decoration" aria-hidden="true" />
                        </article>
                        <article className="summary-card">
                            <div className="summary-topline">
                                <span className="summary-icon summary-icon-lime">#</span>
                                <span className="summary-caption">ACTIVE CATEGORIES</span>
                            </div>
                            <div className="summary-value">{monthBudgets.length}</div>
                            <div className="summary-foot">Budget limits this month</div>
                        </article>
                        <article className="summary-card">
                            <div className="summary-topline">
                                <span className="summary-icon summary-icon-peach">↗</span>
                                <span className="summary-caption">AVERAGE LIMIT</span>
                            </div>
                            <div className="summary-value">
                                {formatAmount(monthBudgets.length ? totalLimit / monthBudgets.length : 0, currency)}
                            </div>
                            <div className="summary-foot">Per budget category</div>
                        </article>
                    </section>

                    {(loadError || actionError) && (
                        <div className="alert alert-error" role="alert">
                            <span>{loadError || actionError}</span>
                            {loadError && (
                                <button className="text-button" type="button" onClick={props.onRefresh}>
                                    Try again
                                </button>
                            )}
                        </div>
                    )}
                    {notice && !actionError && (
                        <div className="alert alert-success" role="status">
                            <span>{notice}</span>
                            <button
                                className="alert-dismiss"
                                type="button"
                                onClick={props.onDismissNotice}
                                aria-label="Dismiss notification"
                            >
                                <Icon name="close" size={16} />
                            </button>
                        </div>
                    )}

                    <section className="budget-panel">
                        <div className="panel-heading">
                            <div>
                                <h2>Monthly limits</h2>
                                <p>
                                    {monthLabel(selectedMonth)}
                                    <span className="panel-separator">·</span>
                                    {monthBudgets.length} {monthBudgets.length === 1 ? 'category' : 'categories'}
                                </p>
                            </div>
                            <div className="panel-tools">
                                <label className="search-field">
                                    <span className="search-glyph" aria-hidden="true">⌕</span>
                                    <input
                                        type="search"
                                        value={search}
                                        onChange={(event) => props.onSearchChange(event.target.value)}
                                        placeholder="Find a category"
                                        aria-label="Find a category"
                                    />
                                </label>
                                <button
                                    className="icon-button refresh-button"
                                    type="button"
                                    onClick={props.onRefresh}
                                    disabled={loading}
                                    aria-label="Refresh budgets"
                                    title="Refresh"
                                >
                                    <Icon name="refresh" size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="budget-table-wrap">
                            <table className="budget-table">
                                <thead>
                                    <tr>
                                        <th scope="col">CATEGORY</th>
                                        <th scope="col">MONTH</th>
                                        <th scope="col" className="amount-heading">BUDGET LIMIT</th>
                                        <th scope="col" className="actions-heading">
                                            <span className="sr-only">Actions</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td className="table-message" colSpan={4}>
                                                <span className="loading-spinner" /> Loading your budgets…
                                            </td>
                                        </tr>
                                    ) : visibleBudgets.length === 0 ? (
                                        <tr>
                                            <td className="table-message" colSpan={4}>
                                                <div className="empty-state">
                                                    <span className="empty-icon"><Icon name="wallet" size={24} /></span>
                                                    <strong>Nothing planned for this month yet</strong>
                                                    <span>
                                                        {search
                                                            ? 'No categories match your search.'
                                                            : 'Create your first category limit to start planning.'}
                                                    </span>
                                                    {!search && (
                                                        <button className="text-button" type="button" onClick={props.onCreate}>
                                                            Add a budget
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        visibleBudgets.map((budget, index) => {
                                            const name = categoryNames.get(budget.category_id) ?? `Category ${budget.category_id}`;
                                            return (
                                                <tr key={budget.id}>
                                                    <td>
                                                        <div className="category-cell">
                                                            <span className={`category-avatar category-color-${index % 5}`}>
                                                                {name.slice(0, 1).toUpperCase()}
                                                            </span>
                                                            <span>
                                                                <strong>{name}</strong>
                                                                <small>Category #{budget.category_id}</small>
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className="month-tag">{monthLabel(budget.budget_month.slice(0, 7))}</span>
                                                    </td>
                                                    <td className="amount-cell">{formatAmount(budget.limit_amount, currency)}</td>
                                                    <td>
                                                        <div className="row-actions">
                                                            <button
                                                                className="row-action"
                                                                type="button"
                                                                onClick={() => props.onEdit(budget)}
                                                                aria-label={`Edit ${name} budget`}
                                                                title="Edit budget"
                                                            >
                                                                <Icon name="edit" size={17} />
                                                            </button>
                                                            <button
                                                                className="row-action row-action-delete"
                                                                type="button"
                                                                onClick={() => props.onRequestDelete(budget)}
                                                                aria-label={`Delete ${name} budget`}
                                                                title="Delete budget"
                                                            >
                                                                <Icon name="trash" size={17} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <footer className="panel-footer">
                            <span>
                                Showing {visibleBudgets.length} of {monthBudgets.length} budget{monthBudgets.length === 1 ? '' : 's'}
                            </span>
                            <span className="secure-note">
                                <span className="secure-dot" /> Secured with bearer authentication
                            </span>
                        </footer>
                    </section>

                    <p className="page-footnote">Your limits are yours to adjust. A plan is a guide, not a rule.</p>
            </div>
            {formOpen && (
                <BudgetFormDialog
                    open
                    editing={editing}
                    categories={categories}
                    categoriesLoading={loading}
                    month={selectedMonth}
                    saving={saving}
                    error={actionError}
                    onClose={props.onCloseForm}
                    onSave={props.onSaveBudget}
                />
            )}
            <DeleteBudgetDialog
                budget={deleting}
                categoryName={
                    deleting
                        ? categoryNames.get(deleting.category_id) ?? `Category ${deleting.category_id}`
                        : ''
                }
                saving={saving}
                error={actionError}
                onClose={props.onCloseDelete}
                onConfirm={props.onDelete}
            />
        </>
    );
}
