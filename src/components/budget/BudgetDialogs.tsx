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
    month,
    saving,
    error,
    onClose,
    onSave,
}: {
    open: boolean;
    editing: Budget | null;
    categories: Category[];
    month: string;
    saving: boolean;
    error: string;
    onClose: () => void;
    onSave: (input: BudgetInput) => void;
}) {
    const [categoryId, setCategoryId] = useState(() =>
        editing
            ? String(editing.category_id)
            : categories[0]
              ? String(categories[0].id)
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
        const parsedCategoryId = Number(categoryId);
        const parsedAmount = Number(amount);
        if (!Number.isInteger(parsedCategoryId) || parsedCategoryId < 0) {
            setValidationError('Enter a valid category ID.');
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
            categoryId: parsedCategoryId,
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
                    {categories.length ? (
                        <select
                            value={categoryId}
                            onChange={(event) => setCategoryId(event.target.value)}
                            required
                        >
                            <option value="" disabled>Select a category</option>
                            {editing && !categories.some((category) => category.id === editing.category_id) && (
                                <option value={editing.category_id}>Category {editing.category_id}</option>
                            )}
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>{category.name}</option>
                            ))}
                        </select>
                    ) : (
                        <input
                            type="number"
                            min="0"
                            step="1"
                            value={categoryId}
                            onChange={(event) => setCategoryId(event.target.value)}
                            placeholder="Enter category ID"
                            required
                        />
                    )}
                    {!categories.length && <small>Category names are unavailable; enter the category ID from your API.</small>}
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
                    <button className="primary-button" type="submit" disabled={saving}>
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

