import { useState, type FormEvent, type ReactNode } from 'react';
import type { Budget, BudgetInput, Category } from '../../models/budget';
import { Icon } from './icons';

function ModalFrame({
    titleId,
    children,
    onClose,
    className = '',
}: {
    titleId: string;
    children: ReactNode;
    onClose: () => void;
    className?: string;
}) {
    return (
        <div
            className="modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                className={`modal-card ${className}`.trim()}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
            >
                {children}
            </section>
        </div>
    );
}

export function BudgetFormDialog({
    open,
    editing,
    categories,
    categoriesLoading,
    month,
    saving,
    error,
    onClose,
    onSave,
}: {
    open: boolean;
    editing: Budget | null;
    categories: Category[];
    categoriesLoading: boolean;
    month: string;
    saving: boolean;
    error: string;
    onClose: () => void;
    onSave: (input: BudgetInput) => void;
}) {
    const [categoryId, setCategoryId] = useState(() =>
        editing && categories.some((category) => category.id === editing.category_id)
            ? String(editing.category_id)
            : '',
    );
    const [amount, setAmount] = useState(() => editing ? String(editing.limit_amount) : '');
    const [budgetMonth, setBudgetMonth] = useState(() =>
        editing ? editing.budget_month.slice(0, 7) : month,
    );
    const [validationError, setValidationError] = useState('');

    if (!open) return null;

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setValidationError('');
        const selectedCategory = categories.find(
            (category) => String(category.id) === categoryId,
        );
        const parsedAmount = Number(amount);
        if (!selectedCategory) {
            setValidationError('Select one of your available categories.');
            return;
        }
        if (!Number.isInteger(parsedAmount) || parsedAmount <= 0) {
            setValidationError('Budget amount must be a whole number greater than zero.');
            return;
        }
        if (!editing && !/^\d{4}-\d{2}$/.test(budgetMonth)) {
            setValidationError('Select a valid budget month.');
            return;
        }
        onSave({
            categoryId: selectedCategory.id,
            amount: parsedAmount,
            month: budgetMonth,
        });
    }

    return (
        <ModalFrame titleId="budget-form-title" onClose={onClose}>
            <div className="modal-heading">
                <div>
                    <span className="modal-kicker">{editing ? 'UPDATE YOUR PLAN' : 'MAKE A PLAN'}</span>
                    <h2 id="budget-form-title">{editing ? 'Edit budget' : 'New budget'}</h2>
                    <p>{editing ? 'Adjust the category or monthly limit.' : 'Choose a category and set its monthly limit.'}</p>
                </div>
                <button className="icon-button" type="button" onClick={onClose} aria-label="Close budget form">
                    <Icon name="close" />
                </button>
            </div>
            <form className="modal-form" onSubmit={submit}>
                <label className="form-field">
                    <span>Category</span>
                    <select
                        value={categoryId}
                        onChange={(event) => setCategoryId(event.target.value)}
                        disabled={categoriesLoading || categories.length === 0}
                        required
                    >
                        <option value="" disabled>
                            {categoriesLoading ? 'Loading categories…' : 'Select a category'}
                        </option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>{category.name}</option>
                        ))}
                    </select>
                    {categories.length === 0 && (
                        <small>
                            {categoriesLoading
                                ? 'Loading available categories…'
                                : 'No categories are available. Create a category or refresh the page.'}
                        </small>
                    )}
                </label>
                <label className="form-field">
                    <span>Monthly limit</span>
                    <input
                        type="number"
                        min="1"
                        step="1"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder="e.g. 500"
                        required
                    />
                    <small>Enter a whole number. Currency formatting follows your locale.</small>
                </label>
                {!editing && (
                    <label className="form-field">
                        <span>Budget month</span>
                        <input
                            type="month"
                            value={budgetMonth}
                            onChange={(event) => setBudgetMonth(event.target.value)}
                            required
                        />
                    </label>
                )}
                {(validationError || error) && (
                    <div className="form-error" role="alert">{validationError || error}</div>
                )}
                <div className="modal-actions">
                    <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
                    <button
                        className="primary-button"
                        type="submit"
                        disabled={saving || categoriesLoading || categories.length === 0}
                    >
                        {saving ? 'Saving…' : editing ? 'Save changes' : 'Create budget'}
                    </button>
                </div>
            </form>
        </ModalFrame>
    );
}

export function DeleteBudgetDialog({
    budget,
    categoryName,
    saving,
    error,
    onClose,
    onConfirm,
}: {
    budget: Budget | null;
    categoryName: string;
    saving: boolean;
    error: string;
    onClose: () => void;
    onConfirm: () => void;
}) {
    if (!budget) return null;
    return (
        <ModalFrame
            titleId="delete-title"
            className="delete-modal"
            onClose={() => {
                if (!saving) onClose();
            }}
        >
            <div className="delete-icon"><Icon name="trash" size={23} /></div>
            <h2 id="delete-title">Delete this budget?</h2>
            <p>This will remove the limit for {categoryName} from your plan. This action cannot be undone.</p>
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="modal-actions">
                <button className="secondary-button" type="button" onClick={onClose} disabled={saving}>Keep budget</button>
                <button className="danger-button" type="button" onClick={onConfirm} disabled={saving}>
                    {saving ? 'Deleting…' : 'Delete budget'}
                </button>
            </div>
        </ModalFrame>
    );
}

