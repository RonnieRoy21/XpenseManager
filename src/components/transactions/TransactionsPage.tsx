import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import type { ManagementCategory } from '../../models/category';
import type { Transaction, TransactionInput } from '../../models/transaction';
import {
    createTransaction,
    deleteTransaction,
    getTransaction,
    getReceiptUrl,
    getTransactions,
    uploadReceipt,
    updateTransaction,
} from '../../services/transactionService';
import { getManagementCategories } from '../../services/categoryService';
import './transactions.css';

type Props = { config: ApiConfig; userId: string };
type FormState = {
    transaction_date: string;
    transaction_amount: string;
    category_id: string;
    transaction_type: 'income' | 'expense';
    transaction_note: string;
};

function localDate(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function emptyForm(): FormState {
    return {
        transaction_date: localDate(),
        transaction_amount: '',
        category_id: '',
        transaction_type: 'expense',
        transaction_note: '',
    };
}

function errorMessage(error: unknown, fallback: string): string {
    return error instanceof Error ? error.message : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseReceiptUrl(value: unknown): string {
    let candidate: unknown = value;
    if (typeof candidate === 'string') {
        const raw = candidate;
        try {
            candidate = JSON.parse(raw) as unknown;
        } catch {
            throw new Error(raw || 'The API did not return a receipt link.');
        }
    }
    if (isRecord(candidate)) {
        const record = candidate;
        candidate = record.signedURL ?? record.signedUrl ?? record.signed_url ?? record.url;
    }
    if (typeof candidate !== 'string') {
        throw new Error('The API returned an unexpected receipt link.');
    }
    try {
        const url = new URL(candidate);
        if (url.protocol !== 'https:' && url.protocol !== 'http:') {
            throw new Error();
        }
        return url.toString();
    } catch {
        throw new Error(candidate || 'The API returned an invalid receipt link.');
    }
}

function categoryName(categories: ManagementCategory[], id: number): string {
    return categories.find((category) => Number(category.id) === id)?.category_name ?? `Category ${id}`;
}

export function TransactionsPage({ config, userId }: Props) {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [categories, setCategories] = useState<ManagementCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [actionError, setActionError] = useState('');
    const [notice, setNotice] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Transaction | null>(null);
    const [details, setDetails] = useState<Transaction | null>(null);
    const [detailsBusy, setDetailsBusy] = useState<number | null>(null);
    const [deleting, setDeleting] = useState<Transaction | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm);
    const [search, setSearch] = useState('');
    const [receiptTarget, setReceiptTarget] = useState<number | null>(null);
    const [receiptLinks, setReceiptLinks] = useState<Record<number, string>>({});
    const [receiptBusy, setReceiptBusy] = useState<number | null>(null);
    const receiptInput = useRef<HTMLInputElement>(null);

    const loadTransactions = useCallback(async () => {
        if (!config.token.trim()) {
            setTransactions([]);
            setLoadError('Sign in to load your transactions.');
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const [nextTransactions, nextCategories] = await Promise.all([
                getTransactions(config),
                getManagementCategories(config),
            ]);
            setTransactions(nextTransactions);
            setCategories(nextCategories);
            setLoadError('');
        } catch (error) {
            setLoadError(errorMessage(error, 'Unable to load transactions.'));
        } finally {
            setLoading(false);
        }
    }, [config]);

    useEffect(() => {
        void Promise.resolve().then(loadTransactions);
    }, [loadTransactions]);

    const visibleTransactions = useMemo(() => {
        const query = search.trim().toLowerCase();
        return [...transactions]
            .filter((transaction) => {
                if (!query) return true;
                return [
                    transaction.transaction_note,
                    categoryName(categories, transaction.category_id),
                    transaction.transaction_type,
                    transaction.transaction_source,
                    transaction.transaction_mpesa_code,
                ].some((value) => value.toLowerCase().includes(query));
            })
            .sort((left, right) => right.transaction_date.localeCompare(left.transaction_date));
    }, [categories, search, transactions]);

    function openCreate() {
        setEditing(null);
        setForm(emptyForm());
        setFormOpen(true);
        setActionError('');
        setNotice('');
    }

    function openEdit(transaction: Transaction) {
        setEditing(transaction);
        setForm({
            transaction_date: transaction.transaction_date,
            transaction_amount: String(transaction.transaction_amount),
            category_id: String(transaction.category_id),
            transaction_type: transaction.transaction_type,
            transaction_note: transaction.transaction_note,
        });
        setFormOpen(true);
        setActionError('');
        setNotice('');
    }

    async function saveTransaction(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setActionError('');
        const amount = Number(form.transaction_amount);
        const categoryId = Number(form.category_id);
        if (!Number.isInteger(amount) || amount <= 0) {
            setActionError('Enter an amount as a positive whole number.');
            return;
        }
        if (!Number.isInteger(categoryId)) {
            setActionError('Choose a transaction category.');
            return;
        }
        if (!editing && !userId.trim()) {
            setActionError('A user ID is required to create a transaction.');
            return;
        }
        const input: TransactionInput = {
            transaction_date: form.transaction_date,
            transaction_amount: amount,
            category_id: categoryId,
            transaction_type: form.transaction_type,
            transaction_note: form.transaction_note.trim(),
        };
        setSaving(true);
        try {
            if (editing) {
                await updateTransaction(config, editing.id, input);
            } else {
                await createTransaction(config, userId, input);
            }
            setFormOpen(false);
            setEditing(null);
            setForm(emptyForm());
            setNotice(editing ? 'Transaction updated.' : 'Transaction created.');
            await loadTransactions();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to save this transaction.'));
        } finally {
            setSaving(false);
        }
    }

    async function removeTransaction() {
        if (!deleting) return;
        setActionError('');
        setSaving(true);
        try {
            setNotice(await deleteTransaction(config, deleting.id));
            setDeleting(null);
            await loadTransactions();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to delete this transaction.'));
        } finally {
            setSaving(false);
        }
    }

    async function showDetails(id: number) {
        setActionError('');
        setDetailsBusy(id);
        try {
            setDetails(await getTransaction(config, id));
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to load transaction details.'));
        } finally {
            setDetailsBusy(null);
        }
    }

    async function handleReceiptFile(event: React.ChangeEvent<HTMLInputElement>) {
        const image = event.target.files?.[0];
        const transactionId = receiptTarget;
        event.target.value = '';
        if (!image || transactionId === null) return;
        if (!image.type.startsWith('image/')) {
            setActionError('Choose an image file for the receipt.');
            return;
        }
        setActionError('');
        setReceiptBusy(transactionId);
        try {
            const result = await uploadReceipt(config, transactionId, image);
            if (typeof result === 'string' && /could not|not updated/i.test(result)) {
                throw new Error(result);
            }
            setNotice(typeof result === 'string' ? result : 'Receipt uploaded.');
            setReceiptLinks((current) => {
                const next = { ...current };
                delete next[transactionId];
                return next;
            });
            await loadTransactions();
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to upload this receipt.'));
        } finally {
            setReceiptBusy(null);
            setReceiptTarget(null);
        }
    }

    async function viewReceipt(transactionId: number) {
        setActionError('');
        setReceiptBusy(transactionId);
        try {
            const response = await getReceiptUrl(config, transactionId);
            const url = parseReceiptUrl(response);
            setReceiptLinks((current) => ({ ...current, [transactionId]: url }));
        } catch (error) {
            setActionError(errorMessage(error, 'Unable to load the receipt link.'));
        } finally {
            setReceiptBusy(null);
        }
    }

    return (
        <main className="transactions-page">
            <header className="transactions-header">
                <div>
                    <p className="transactions-eyebrow">Track the details</p>
                    <h1>Transactions</h1>
                    <p className="transactions-description">Record income and spending, and attach receipts to transactions.</p>
                </div>
                <button className="transaction-button transaction-button--primary" type="button" onClick={openCreate}>
                    <span aria-hidden="true">＋</span> Add transaction
                </button>
            </header>

            {loadError && (
                <div className="transactions-alert" role="alert">
                    <span>{loadError}</span>
                    <button className="transaction-button" type="button" onClick={() => void loadTransactions()}>Retry</button>
                </div>
            )}
            {actionError && <p className="transactions-alert" role="alert">{actionError}</p>}
            {notice && <p className="transactions-notice" role="status">{notice}</p>}

            {formOpen && (
                <section className="transactions-panel" aria-labelledby="transaction-form-heading">
                    <h2 id="transaction-form-heading">{editing ? 'Edit transaction' : 'New transaction'}</h2>
                    <form className="transaction-form" onSubmit={(event) => void saveTransaction(event)}>
                        <label>
                            Type
                            <select
                                value={form.transaction_type}
                                onChange={(event) => setForm({ ...form, transaction_type: event.target.value as 'income' | 'expense' })}
                            >
                                <option value="expense">Expense</option>
                                <option value="income">Income</option>
                            </select>
                        </label>
                        <label>
                            Amount
                            <input
                                required
                                type="number"
                                min="1"
                                step="1"
                                inputMode="numeric"
                                value={form.transaction_amount}
                                onChange={(event) => setForm({ ...form, transaction_amount: event.target.value })}
                            />
                        </label>
                        <label>
                            Category
                            <select
                                required
                                value={form.category_id}
                                onChange={(event) => setForm({ ...form, category_id: event.target.value })}
                            >
                                <option value="">Choose category</option>
                                {categories.map((category) => (
                                    <option key={String(category.id)} value={String(category.id)}>
                                        {category.category_name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>
                            Date
                            <input
                                required
                                type="date"
                                value={form.transaction_date}
                                onChange={(event) => setForm({ ...form, transaction_date: event.target.value })}
                            />
                        </label>
                        <label className="transaction-form-note">
                            Note
                            <input
                                value={form.transaction_note}
                                onChange={(event) => setForm({ ...form, transaction_note: event.target.value })}
                                placeholder="Optional details"
                            />
                        </label>
                        <div className="transaction-form-actions">
                            <button className="transaction-button transaction-button--primary" type="submit" disabled={saving}>
                                {saving ? 'Saving…' : editing ? 'Save changes' : 'Create transaction'}
                            </button>
                            <button className="transaction-button" type="button" onClick={() => { setFormOpen(false); setEditing(null); setActionError(''); }} disabled={saving}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {deleting && (
                <section className="transaction-delete-confirm" role="group" aria-label="Confirm transaction deletion">
                    <span>Delete this transaction? This cannot be undone.</span>
                    <button className="transaction-button transaction-button--danger" type="button" onClick={() => void removeTransaction()} disabled={saving}>
                        {saving ? 'Deleting…' : 'Confirm delete'}
                    </button>
                    <button className="transaction-button" type="button" onClick={() => setDeleting(null)} disabled={saving}>Keep</button>
                </section>
            )}

            {details && (
                <section className="transaction-details" aria-labelledby="transaction-details-heading">
                    <div className="transaction-details-heading">
                        <h2 id="transaction-details-heading">Transaction details</h2>
                        <button className="transaction-button" type="button" onClick={() => setDetails(null)}>Close</button>
                    </div>
                    <dl>
                        <div><dt>Transaction ID</dt><dd>{details.id}</dd></div>
                        <div><dt>Date</dt><dd>{details.transaction_date}</dd></div>
                        <div><dt>Type</dt><dd>{details.transaction_type}</dd></div>
                        <div><dt>Amount</dt><dd>{details.transaction_amount}</dd></div>
                        <div><dt>Category</dt><dd>{categoryName(categories, details.category_id)}</dd></div>
                        <div><dt>Source</dt><dd>{details.transaction_source}</dd></div>
                        <div><dt>M-Pesa code</dt><dd>{details.transaction_mpesa_code || 'Not provided'}</dd></div>
                        <div><dt>Note</dt><dd>{details.transaction_note || 'No note'}</dd></div>
                    </dl>
                </section>
            )}

            <section className="transactions-panel">
                <div className="transactions-list-heading">
                    <div>
                        <h2>All transactions</h2>
                        <p>{transactions.length} recorded</p>
                    </div>
                    <label className="transaction-search">
                        <span className="sr-only">Search transactions</span>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search transactions"
                        />
                    </label>
                </div>

                <input
                    ref={receiptInput}
                    className="sr-only"
                    type="file"
                    accept="image/*"
                    onChange={(event) => void handleReceiptFile(event)}
                />

                {loading ? (
                    <p className="transactions-muted" role="status">Loading transactions…</p>
                ) : visibleTransactions.length === 0 && !loadError ? (
                    <div className="transactions-empty">
                        <h3>{search ? 'No matching transactions' : 'No transactions yet'}</h3>
                        <p>{search ? 'Try another search.' : 'Add a transaction to begin tracking your finances.'}</p>
                    </div>
                ) : (
                    <div className="transactions-table-wrap">
                        <table className="transactions-table">
                            <thead>
                                <tr>
                                    <th scope="col">DATE</th>
                                    <th scope="col">DETAILS</th>
                                    <th scope="col">CATEGORY</th>
                                    <th scope="col">AMOUNT</th>
                                    <th scope="col">ACTIONS</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleTransactions.map((transaction) => (
                                    <tr key={transaction.id}>
                                        <td>{new Date(`${transaction.transaction_date}T00:00:00`).toLocaleDateString()}</td>
                                        <td>
                                            <strong>{transaction.transaction_note || categoryName(categories, transaction.category_id)}</strong>
                                            <small>{transaction.transaction_type} · {transaction.transaction_source}</small>
                                        </td>
                                        <td>{categoryName(categories, transaction.category_id)}</td>
                                        <td className={`transaction-amount ${transaction.transaction_type}`}>
                                            {transaction.transaction_type === 'expense' ? '−' : '+'}{new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(transaction.transaction_amount)}
                                        </td>
                                        <td>
                                            <div className="transaction-row-actions">
                                                <button
                                                    className="transaction-button"
                                                    type="button"
                                                    onClick={() => void showDetails(transaction.id)}
                                                    disabled={detailsBusy === transaction.id}
                                                >
                                                    {detailsBusy === transaction.id ? 'Loading…' : 'Details'}
                                                </button>
                                                <button className="transaction-button" type="button" onClick={() => openEdit(transaction)}>Edit</button>
                                                <button
                                                    className="transaction-button"
                                                    type="button"
                                                    onClick={() => { setReceiptTarget(transaction.id); receiptInput.current?.click(); }}
                                                    disabled={receiptBusy === transaction.id}
                                                >
                                                    {receiptBusy === transaction.id ? 'Uploading…' : 'Upload receipt'}
                                                </button>
                                                {transaction.transaction_receipt_url && (
                                                    <button
                                                        className="transaction-button"
                                                        type="button"
                                                        onClick={() => void viewReceipt(transaction.id)}
                                                        disabled={receiptBusy === transaction.id}
                                                    >
                                                        View receipt
                                                    </button>
                                                )}
                                                {receiptLinks[transaction.id] && (
                                                    <a className="transaction-button" href={receiptLinks[transaction.id]} target="_blank" rel="noreferrer">
                                                        Open receipt
                                                    </a>
                                                )}
                                                <button
                                                    className="transaction-button transaction-button--danger"
                                                    type="button"
                                                    onClick={() => { setDeleting(transaction); setActionError(''); }}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}

export default TransactionsPage;
