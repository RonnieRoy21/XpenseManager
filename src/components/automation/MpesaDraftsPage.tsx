import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import type { ManagementCategory } from '../../models/category';
import type { MpesaDirection, MpesaDraft } from '../../models/mpesaDraft';
import { parseMpesaMessage } from '../../models/mpesaMessage';
import { getManagementCategories } from '../../services/categoryService';
import type { Transaction } from '../../models/transaction';
import {
    confirmMpesaDraft,
    deleteMpesaDraft,
    getMpesaDrafts,
    submitMpesaDraft,
} from '../../services/mpesaDraftService';
import { getTransactions } from '../../services/transactionService';
import './automation.css';

type Props = { config: ApiConfig; userId: string };
type DraftFormState = {
    mpesa_code: string;
    amount: string;
    direction: MpesaDirection | '';
    counterparty: string;
    occurred_at: string;
    suggested_category_id: string;
};

const EMPTY_DRAFT_FORM: DraftFormState = {
    mpesa_code: '',
    amount: '',
    direction: '',
    counterparty: '',
    occurred_at: '',
    suggested_category_id: '',
};

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Something went wrong.';
}

function localDateTimeToIso(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        throw new Error('Enter a valid transaction date and time.');
    }
    return date.toISOString();
}

function displayDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function MpesaDraftsPage({ config, userId }: Props) {
    const [drafts, setDrafts] = useState<MpesaDraft[]>([]);
    const [categories, setCategories] = useState<ManagementCategory[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [draftForm, setDraftForm] = useState<DraftFormState>(EMPTY_DRAFT_FORM);
    const [pastedMessage, setPastedMessage] = useState('');
    const [parseFeedback, setParseFeedback] = useState<string | null>(null);
    const [parseError, setParseError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [transactionsLoading, setTransactionsLoading] = useState(true);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyDraftId, setBusyDraftId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [transactionsError, setTransactionsError] = useState<string | null>(null);
    const [categoryError, setCategoryError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const loadDrafts = useCallback(async () => {
        try {
            setDrafts(await getMpesaDrafts(config));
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
            setCategoryError(errorMessage(loadError));
        } finally {
            setCategoriesLoading(false);
        }
    }, [config]);

    const loadTransactions = useCallback(async () => {
        setTransactionsLoading(true);
        setTransactionsError(null);
        try {
            setTransactions(await getTransactions(config));
        } catch (loadError) {
            setTransactionsError(errorMessage(loadError));
        } finally {
            setTransactionsLoading(false);
        }
    }, [config]);

    function refreshDrafts() {
        setLoading(true);
        setError(null);
        void loadDrafts();
        void loadCategories();
        void loadTransactions();
    }

    useEffect(() => {
        void Promise.resolve().then(loadDrafts);
    }, [loadDrafts]);

    useEffect(() => {
        void Promise.resolve().then(loadCategories);
    }, [loadCategories]);

    useEffect(() => {
        void Promise.resolve().then(loadTransactions);
    }, [loadTransactions]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError(null);
        setNotice(null);
        try {
            const selectedCategory = categories.find(
                (category) => String(category.id) === draftForm.suggested_category_id,
            );
            const categoryId = Number(selectedCategory?.id);
            if (
                !selectedCategory ||
                !Number.isSafeInteger(categoryId) ||
                categoryId <= 0
            ) {
                throw new Error('Select a valid category.');
            }
            const amount = Number(draftForm.amount);
            if (!Number.isSafeInteger(amount) || amount <= 0) {
                throw new Error('Enter a positive whole-number amount.');
            }
            if (draftForm.direction !== 'sent' && draftForm.direction !== 'received') {
                throw new Error('Select whether the M-Pesa transaction was sent or received.');
            }
            const created = await submitMpesaDraft(config, userId, {
                mpesa_code: draftForm.mpesa_code.trim(),
                amount,
                direction: draftForm.direction,
                counterparty: draftForm.counterparty.trim(),
                occurred_at: localDateTimeToIso(draftForm.occurred_at),
                suggested_category_id: categoryId,
            });
            setDrafts((current) => [created, ...current]);
            setDraftForm(EMPTY_DRAFT_FORM);
            setPastedMessage('');
            setParseFeedback(null);
            setParseError(null);
            setNotice('M-Pesa draft submitted.');
        } catch (submitError) {
            setError(errorMessage(submitError));
        } finally {
            setSaving(false);
        }
    }

    function handleParseMessage() {
        setParseFeedback(null);
        setParseError(null);
        try {
            const parsed = parseMpesaMessage(pastedMessage);
            setDraftForm((current) => ({
                mpesa_code: parsed.mpesa_code ?? '',
                amount: parsed.amount === undefined ? '' : String(parsed.amount),
                direction: parsed.direction ?? '',
                counterparty: parsed.counterparty ?? '',
                occurred_at: parsed.occurred_at ?? '',
                suggested_category_id: current.suggested_category_id,
            }));
            const missingFields = [
                !parsed.mpesa_code && 'transaction code',
                parsed.amount === undefined && 'amount',
                !parsed.counterparty && 'counterparty',
                !parsed.occurred_at && 'date and time',
            ].filter(Boolean);
            setParseFeedback(
                `${missingFields.length
                    ? `Could not read ${missingFields.join(', ')}.`
                    : 'Message details filled in.'} ` +
                `${parsed.direction ? '' : 'Direction was not detected; select it manually. '}` +
                'Review the fields and select a category before submitting.',
            );
        } catch (messageError) {
            setParseError(errorMessage(messageError));
        }
    }

    async function handleConfirm(id: number) {
        setBusyDraftId(id);
        setError(null);
        setNotice(null);
        setTransactionsError(null);
        let verificationAttempted = false;
        try {
            const draft = drafts.find((item) => item.id === id);
            if (
                !draft ||
                draft.suggested_category_id === null ||
                !Number.isSafeInteger(draft.suggested_category_id) ||
                draft.suggested_category_id <= 0
            ) {
                throw new Error('This draft needs a valid category before it can be confirmed.');
            }
            const confirmed = await confirmMpesaDraft(
                config,
                id,
                draft.suggested_category_id,
                draft.counterparty,
            );
            setDrafts((current) => current.map((draft) => draft.id === id ? confirmed : draft));
            setTransactionsLoading(true);
            verificationAttempted = true;
            const refreshedTransactions = await getTransactions(config);
            setTransactions(refreshedTransactions);
            if (!refreshedTransactions.some((transaction) =>
                transaction.transaction_source === 'mpesa' &&
                transaction.transaction_mpesa_code === draft.mpesa_code
            )) {
                setError(
                    'The API confirmed this draft but no matching transaction exists. ' +
                    'Update or redeploy the backend, then retry transaction creation.',
                );
                return;
            }
            setNotice(`Draft ${id} was added as a transaction. Find it under Transactions.`);
        } catch (confirmError) {
            if (verificationAttempted) {
                setTransactionsError(errorMessage(confirmError));
            }
            setError(errorMessage(confirmError));
        } finally {
            setBusyDraftId(null);
            setTransactionsLoading(false);
        }
    }

    async function handleDelete(id: number) {
        setBusyDraftId(id);
        setError(null);
        setNotice(null);
        try {
            const message = await deleteMpesaDraft(config, id);
            setDrafts((current) => current.filter((draft) => draft.id !== id));
            setNotice(message);
        } catch (deleteError) {
            setError(errorMessage(deleteError));
        } finally {
            setBusyDraftId(null);
        }
    }

    return (
        <main className="automation-page">
            <header className="automation-header">
                <div>
                    <p className="automation-eyebrow">Transactions</p>
                    <h1>M-Pesa drafts</h1>
                    <p>Review the details and category, then confirm to add a transaction.</p>
                </div>
                <button className="automation-button secondary" type="button" onClick={refreshDrafts} disabled={loading || categoriesLoading || transactionsLoading}>
                    {loading || categoriesLoading || transactionsLoading ? 'Refreshing…' : 'Refresh'}
                </button>
            </header>

            {error && <div className="automation-message error" role="alert">{error}</div>}
            {transactionsError && <div className="automation-message error" role="alert">Could not verify transactions: {transactionsError}</div>}
            {notice && <div className="automation-message success" role="status">{notice}</div>}

            <section className="automation-panel" aria-labelledby="mpesa-create-heading">
                <h2 id="mpesa-create-heading">Add a draft</h2>
                <form className="automation-form" onSubmit={(event) => void handleSubmit(event)}>
                    <div className="automation-message-parser">
                        <label htmlFor="mpesa-message">Paste M-Pesa message</label>
                        <textarea
                            id="mpesa-message"
                            value={pastedMessage}
                            onChange={(event) => setPastedMessage(event.target.value)}
                            rows={4}
                            maxLength={3000}
                            placeholder="Paste the full M-Pesa SMS here"
                        />
                        <div className="automation-message-parser-actions">
                            <small>The message is parsed in your browser; review the extracted fields before saving.</small>
                            <button
                                className="automation-button secondary"
                                type="button"
                                onClick={handleParseMessage}
                                disabled={!pastedMessage.trim()}
                            >
                                Fill fields from message
                            </button>
                        </div>
                        {parseError && <div className="automation-hint" role="alert">{parseError}</div>}
                        {parseFeedback && <div className="automation-hint" role="status">{parseFeedback}</div>}
                    </div>
                    <label>
                        M-Pesa code
                        <input
                            name="mpesa_code"
                            type="text"
                            maxLength={100}
                            value={draftForm.mpesa_code}
                            onChange={(event) => setDraftForm((current) => ({ ...current, mpesa_code: event.target.value }))}
                            required
                        />
                    </label>
                    <label>
                        Amount
                        <input
                            name="amount"
                            type="number"
                            min="1"
                            step="1"
                            value={draftForm.amount}
                            onChange={(event) => setDraftForm((current) => ({ ...current, amount: event.target.value }))}
                            required
                        />
                    </label>
                    <label>
                        Direction
                        <select
                            name="direction"
                            value={draftForm.direction}
                            onChange={(event) => setDraftForm((current) => ({
                                ...current,
                                direction: event.target.value as DraftFormState['direction'],
                            }))}
                            required
                        >
                            <option value="" disabled>Select a direction</option>
                            <option value="sent">Sent</option>
                            <option value="received">Received</option>
                        </select>
                    </label>
                    <label>
                        Counterparty
                        <input
                            name="counterparty"
                            type="text"
                            maxLength={200}
                            value={draftForm.counterparty}
                            onChange={(event) => setDraftForm((current) => ({ ...current, counterparty: event.target.value }))}
                            required
                        />
                    </label>
                    <label>
                        Transaction date and time
                        <input
                            name="occurred_at"
                            type="datetime-local"
                            value={draftForm.occurred_at}
                            onChange={(event) => setDraftForm((current) => ({ ...current, occurred_at: event.target.value }))}
                            required
                        />
                    </label>
                    <div className="automation-category-field">
                        <label htmlFor="suggested-category-id">Suggested category</label>
                        <select
                            id="suggested-category-id"
                            name="suggested_category_id"
                            value={draftForm.suggested_category_id}
                            onChange={(event) => setDraftForm((current) => ({
                                ...current,
                                suggested_category_id: event.target.value,
                            }))}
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
                            <span className="automation-hint" role="alert">
                                No categories are available. Create one before adding a draft.
                            </span>
                        ) : null}
                    </div>
                    <div className="automation-form-actions">
                        <button
                            className="automation-button"
                            type="submit"
                            disabled={saving || categoriesLoading || categoryError !== null || categories.length === 0}
                        >
                            {saving ? 'Submitting…' : 'Submit draft'}
                        </button>
                    </div>
                </form>
            </section>

            <section className="automation-panel" aria-labelledby="mpesa-list-heading">
                <div className="automation-section-heading">
                    <h2 id="mpesa-list-heading">Drafts</h2>
                    <span className="automation-count">{drafts.length}</span>
                </div>
                {loading ? (
                    <p className="automation-empty" role="status">Loading M-Pesa drafts…</p>
                ) : drafts.length === 0 ? (
                    <p className="automation-empty">No M-Pesa drafts found.</p>
                ) : (
                    <ul className="automation-list">
                        {drafts.map((draft) => (
                            <li className="automation-list-item automation-draft" key={draft.id}>
                                <div className="automation-item-main">
                                    <div className="automation-item-title">
                                        <strong>{draft.mpesa_code}</strong>
                                        <span className="automation-badge">{draft.status}</span>
                                    </div>
                                    <p>
                                        {draft.direction === 'sent' ? 'Sent' : 'Received'} {draft.amount} · {draft.counterparty}
                                    </p>
                                    <p className="automation-muted">
                                        {displayDate(draft.occurred_at)}
                                        {draft.suggested_category_id !== null
                                            ? ` · ${categories.find((category) => Number(category.id) === draft.suggested_category_id)?.category_name
                                                ?? `Category ${draft.suggested_category_id}`}`
                                            : ''}
                                    </p>
                                </div>
                                <div className="automation-draft-actions">
                                    {draft.status === 'pending' ? (
                                        <button
                                            className="automation-button"
                                            type="button"
                                            onClick={() => void handleConfirm(draft.id)}
                                            disabled={busyDraftId !== null}
                                        >
                                            {busyDraftId === draft.id ? 'Creating transaction…' : 'Confirm & add transaction'}
                                        </button>
                                    ) : draft.status === 'confirmed' ? (
                                        transactionsLoading ? (
                                            <span className="automation-muted">Checking transaction…</span>
                                        ) : transactionsError ? (
                                            <span className="automation-muted">Transaction could not be verified</span>
                                        ) : transactions.some((transaction) =>
                                            transaction.transaction_source === 'mpesa' &&
                                            transaction.transaction_mpesa_code === draft.mpesa_code
                                        ) ? (
                                            <span className="automation-muted">Added to Transactions</span>
                                        ) : (
                                            <button
                                                className="automation-button"
                                                type="button"
                                                onClick={() => void handleConfirm(draft.id)}
                                                disabled={busyDraftId !== null}
                                            >
                                                {busyDraftId === draft.id ? 'Checking transaction…' : 'Retry transaction creation'}
                                            </button>
                                        )
                                    ) : null}
                                    {draft.status === 'pending' && (
                                        <button
                                            className="automation-button danger"
                                            type="button"
                                            onClick={() => void handleDelete(draft.id)}
                                            disabled={busyDraftId !== null}
                                            aria-label={`Delete M-Pesa draft ${draft.mpesa_code}`}
                                        >
                                            {busyDraftId === draft.id ? 'Working…' : 'Delete'}
                                        </button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </main>
    );
}

export default MpesaDraftsPage;
