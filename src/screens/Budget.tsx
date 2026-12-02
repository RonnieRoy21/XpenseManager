import { useCallback, useEffect, useState } from 'react';
import { BudgetView } from '../components/budget/BudgetView';
import {
    createBudget,
    deleteBudget,
    getBudgets,
    getCategories,
    updateBudget,
} from '../services/budgetService';
import type {
    ApiConfig,
    Budget,
    BudgetInput,
    Category,
} from '../models/budget';

function currentMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function Budget({
    config,
    userId,
    currency,
}: {
    config: ApiConfig;
    userId: string;
    currency: string;
}) {
    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedMonth, setSelectedMonth] = useState(currentMonth);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [actionError, setActionError] = useState('');
    const [notice, setNotice] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Budget | null>(null);
    const [deleting, setDeleting] = useState<Budget | null>(null);

    const loadData = useCallback(async () => {
        const [budgetsResult, categoriesResult] = await Promise.allSettled([
            getBudgets(config),
            getCategories(config),
        ]);
        const errors: string[] = [];
        if (budgetsResult.status === 'fulfilled') {
            setBudgets(budgetsResult.value);
        } else {
            errors.push(
                budgetsResult.reason instanceof Error
                    ? budgetsResult.reason.message
                    : 'Unable to load budgets.',
            );
        }
        if (categoriesResult.status === 'fulfilled') {
            setCategories(
                categoriesResult.value.filter(
                    (category) => category.user_id === null || category.user_id === userId,
                ),
            );
        } else {
            setCategories([]);
            errors.push(
                categoriesResult.reason instanceof Error
                    ? categoriesResult.reason.message
                    : 'Unable to load categories.',
            );
        }
        setLoadError(errors.join(' '));
        setLoading(false);
    }, [config, userId]);

    useEffect(() => {
        void Promise.resolve().then(loadData);
    }, [loadData]);

    const refreshData = useCallback(() => {
        setLoading(true);
        void loadData();
    }, [loadData]);

    function openCreateForm() {
        setActionError('');
        setEditing(null);
        setFormOpen(true);
    }

    function openEditForm(budget: Budget) {
        setActionError('');
        setEditing(budget);
        setFormOpen(true);
    }

    async function saveBudget(input: BudgetInput) {
        setActionError('');
        if (!userId && !editing) {
            setActionError(
                'Your profile has no user ID; budget creation is unavailable.'
            );
            return;
        }

        setSaving(true);
        try {
            if (editing) {
                await updateBudget(config, editing.id, input);
            } else {
                await createBudget(config, userId, input);
            }
            setFormOpen(false);
            setEditing(null);
            setNotice(editing ? 'Budget updated.' : 'Budget created.');
            setLoading(true);
            await loadData();
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : 'Unable to save this budget.'
            );
        } finally {
            setSaving(false);
        }
    }

    async function removeBudget() {
        if (!deleting) return;
        setActionError('');
        setSaving(true);
        try {
            const message = await deleteBudget(config, deleting.id);
            setDeleting(null);
            setNotice(message);
            setLoading(true);
            await loadData();
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : 'Unable to delete this budget.'
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <BudgetView
            budgets={budgets}
            categories={categories}
            currency={currency}
            selectedMonth={selectedMonth}
            search={search}
            loading={loading}
            saving={saving}
            formOpen={formOpen}
            editing={editing}
            deleting={deleting}
            loadError={loadError}
            actionError={actionError}
            notice={notice}
            onSelectedMonthChange={setSelectedMonth}
            onSearchChange={setSearch}
            onRefresh={refreshData}
            onCreate={openCreateForm}
            onEdit={openEditForm}
            onCloseForm={() => {
                setFormOpen(false);
                setEditing(null);
                setActionError('');
            }}
            onSaveBudget={(input) => {
                void saveBudget(input);
            }}
            onRequestDelete={(budget) => {
                setActionError('');
                setDeleting(budget);
            }}
            onCloseDelete={() => {
                setDeleting(null);
                setActionError('');
            }}
            onDelete={() => {
                void removeBudget();
            }}
            onDismissNotice={() => setNotice('')}
        />
    );
}

export default Budget;
