import { useState, type FormEvent } from 'react';
import type { ApiConfig } from '../../models/budget';
import { generateAndEmailReport, getInsights } from '../../services/insightsService';
import { Icon } from '../budget/icons';

function currentMonth(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function renderResponse(value: unknown): string {
    if (typeof value === 'string') return value;
    return JSON.stringify(value, null, 2);
}

export default function InsightsPage({
    config,
    profileEmail,
}: {
    config: ApiConfig;
    profileEmail: string;
}) {
    const [month, setMonth] = useState(currentMonth);
    const [reportEmail, setReportEmail] = useState(profileEmail);
    const [insights, setInsights] = useState<unknown>();
    const [reportResult, setReportResult] = useState<unknown>();
    const [busy, setBusy] = useState<'insights' | 'report' | null>(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    async function loadInsights() {
        setBusy('insights');
        setError('');
        setNotice('');
        try {
            const monthNumber = Number(month.split('-')[1]);
            if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
                throw new Error('Select a valid month.');
            }
            const response = await getInsights(config, monthNumber);
            setInsights(response);
            if (response === null) {
                setNotice('The insights endpoint returned no data.');
            }
        } catch (requestError) {
            setError(
                requestError instanceof Error ? requestError.message : 'Unable to load insights.',
            );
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
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : 'Unable to request the report.',
            );
        } finally {
            setBusy(null);
        }
    }

    return (
        <div className="page-content app-screen">
            <section className="page-heading">
                <div>
                    <div className="eyebrow">SEE THE BIGGER PICTURE</div>
                    <h1>Insights & reports</h1>
                    <p>Request the insights and email report provided by your backend.</p>
                </div>
            </section>

            {(error || notice) && (
                <div className={`alert ${error ? 'alert-error' : 'alert-success'}`} role={error ? 'alert' : 'status'}>
                    <span>{error || notice}</span>
                    <button className="alert-dismiss" type="button" onClick={() => { setError(''); setNotice(''); }} aria-label="Dismiss message">
                        <Icon name="close" size={16} />
                    </button>
                </div>
            )}

            <section className="settings-grid insights-grid">
                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Monthly insights</h2>
                            <p>Load the selected month from the insights endpoint.</p>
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
                        <button className="primary-button" type="button" onClick={() => void loadInsights()} disabled={busy !== null}>
                            {busy === 'insights' ? 'Loading…' : 'Load insights'}
                        </button>
                    </div>
                    {insights !== undefined && (
                        <pre className="response-preview" aria-label="Insights response">
                            {renderResponse(insights)}
                        </pre>
                    )}
                </article>

                <article className="budget-panel settings-card">
                    <div className="panel-heading">
                        <div>
                            <h2>Email a report</h2>
                            <p>Ask the backend to generate and send a report.</p>
                        </div>
                    </div>
                    <form className="settings-card-body settings-form" onSubmit={(event) => void sendReport(event)}>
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
                            {renderResponse(reportResult)}
                        </pre>
                    )}
                </article>
            </section>
        </div>
    );
}
