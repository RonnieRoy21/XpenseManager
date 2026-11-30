import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import type { MpesaDirection, MpesaDraft } from '../../models/mpesaDraft';
import {
    confirmMpesaDraft,
    deleteMpesaDraft,
    getMpesaDrafts,
    submitMpesaDraft,
} from '../../services/mpesaDraftService';
import './automation.css';

type Props = { config: ApiConfig; userId: string };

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
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyDraftId, setBusyDraftId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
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

    function refreshDrafts() {
        setLoading(true);
        setError(null);
        void loadDrafts();
    }

    useEffect(() => {
        void Promise.resolve().then(loadDrafts);
    }, [loadDrafts]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const values = new FormData(form);
        setSaving(true);
        setError(null);
        setNotice(null);
        try {
            const categoryValue = String(values.get('suggested_category_id') ?? '').trim();
            const created = await submitMpesaDraft(config, userId, {
                mpesa_code: String(values.get('mpesa_code') ?? '').trim(),
                amount: Number(values.get('amount')),
                direction: String(values.get('direction')) as MpesaDirection,
                counterparty: String(values.get('counterparty') ?? '').trim(),
                occurred_at: localDateTimeToIso(String(values.get('occurred_at') ?? '')),
                suggested_category_id: categoryValue ? Number(categoryValue) : null,
            });
            setDrafts((current) => [created, ...current]);
            form.reset();
            setNotice('M-Pesa draft submitted.');
        } catch (submitError) {
            setError(errorMessage(submitError));
        } finally {
            setSaving(false);
        }
    }

    async function handleConfirm(event: FormEvent<HTMLFormElement>, id: number) {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        setBusyDraftId(id);
        setError(null);
        setNotice(null);
        try {
            const confirmed = await confirmMpesaDraft(
                config,
                id,
                Number(values.get('category_id')),
                String(values.get('note') ?? '').trim(),
            );
            setDrafts((current) => current.map((draft) => draft.id === id ? confirmed : draft));
            setNotice(`Draft ${id} confirmed.`);
        } catch (confirmError) {
            setError(errorMessage(confirmError));
        } finally {
            setBusyDraftId(null);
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
                    <p>Review and categorize M-Pesa transactions before confirming them.</p>
                </div>
                <button className="automation-button secondary" type="button" onClick={refreshDrafts} disabled={loading}>
                    {loading ? 'Refreshing…' : 'Refresh'}
                </button>
            </header>

            {error && <div className="automation-message error" role="alert">{error}</div>}
            {notice && <div className="automation-message success" role="status">{notice}</div>}

            <section className="automation-panel" aria-labelledby="mpesa-create-heading">
                <h2 id="mpesa-create-heading">Add a draft</h2>
                <form className="automation-form" onSubmit={(event) => void handleSubmit(event)}>
                    <label>
                        M-Pesa code
                        <input name="mpesa_code" type="text" maxLength={100} required />
                    </label>
                    <label>
                        Amount
                        <input name="amount" type="number" min="0.01" step="0.01" required />
                    </label>
                    <label>
                        Direction
                        <select name="direction" defaultValue="sent">
                            <option value="sent">Sent</option>
                            <option value="received">Received</option>
                        </select>
                    </label>
                    <label>
                        Counterparty
                        <input name="counterparty" type="text" maxLength={200} required />
                    </label>
                    <label>
                        Transaction date and time
                        <input name="occurred_at" type="datetime-local" required />
                    </label>
                    <label>
                        Suggested category ID <span className="automation-hint">(optional)</span>
                        <input name="suggested_category_id" type="number" min="1" step="1" />
                    </label>
                    <div className="automation-form-actions">
                        <button className="automation-button" type="submit" disabled={saving}>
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
                                            ? ` · Suggested category ${draft.suggested_category_id}`
                                            : ''}
                                    </p>
                                </div>
                                <div className="automation-draft-actions">
                                    <form
                                        className="automation-confirm-form"
                                        onSubmit={(event) => void handleConfirm(event, draft.id)}
                                    >
                                        <label>
                                            Category ID
                                            <input
                                                name="category_id"
                                                type="number"
                                                min="1"
                                                step="1"
                                                defaultValue={draft.suggested_category_id ?? ''}
                                                required
                                            />
                                        </label>
                                        <label>
                                            Note
                                            <input name="note" type="text" maxLength={500} />
                                        </label>
                                        <button
                                            className="automation-button"
                                            type="submit"
                                            disabled={busyDraftId !== null}
                                        >
                                            {busyDraftId === draft.id ? 'Working…' : 'Confirm'}
                                        </button>
                                    </form>
                                    <button
                                        className="automation-button danger"
                                        type="button"
                                        onClick={() => void handleDelete(draft.id)}
                                        disabled={busyDraftId !== null}
                                        aria-label={`Delete M-Pesa draft ${draft.mpesa_code}`}
                                    >
                                        {busyDraftId === draft.id ? 'Working…' : 'Delete'}
                                    </button>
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
