
import { useCallback, useEffect, useState } from 'react';

import { leadsApi } from '../api/leads.api';

import type {
  Lead,
  LeadAnalysis,
  LeadStatus,
} from '../api/types';

interface LeadDetailsProps {
  leadId: string;
  onBack: () => void;
  onLeadUpdated: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  deleting: boolean;
  deleteError: string | null;
}

const LEAD_STATUSES: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'CLOSED',
];

const ANALYSIS_POLL_INTERVAL = 5000;

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function formatLabel(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function LeadDetails({
  leadId,
  onBack,
  onLeadUpdated,
  onDelete,
  deleting,
  deleteError,
}: LeadDetailsProps) {
  const [lead, setLead] = useState<Lead | null>(null);
  const [analyses, setAnalyses] = useState<LeadAnalysis[]>([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [analysisSubmitting, setAnalysisSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadLead = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await leadsApi.getById(leadId);
      setLead(result);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load lead details.',
      );
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  const loadAnalysisHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);

    try {
      const result = await leadsApi.getAnalysisHistory(leadId);
      setAnalyses(result);
    } catch (requestError: unknown) {
      setHistoryError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load analysis history.',
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [leadId]);

  const refreshDetails = useCallback(async () => {
    await Promise.all([
      loadLead(),
      loadAnalysisHistory(),
    ]);
  }, [loadLead, loadAnalysisHistory]);

  // Load initial lead details and analysis history.
  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      const leadRequest = leadsApi.getById(leadId);
      const historyRequest = leadsApi.getAnalysisHistory(leadId);

      try {
        const result = await leadRequest;

        if (!cancelled) {
          setLead(result);
          setError(null);
        }
      } catch (requestError: unknown) {
        if (!cancelled) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load lead details.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }

      try {
        const result = await historyRequest;

        if (!cancelled) {
          setAnalyses(result);
          setHistoryError(null);
        }
      } catch (requestError: unknown) {
        if (!cancelled) {
          setHistoryError(
            requestError instanceof Error
              ? requestError.message
              : 'Unable to load analysis history.',
          );
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, [leadId]);

  // Automatically refresh while background AI analysis is pending.
  useEffect(() => {
    if (lead?.analysisStatus !== 'PENDING') {
      return;
    }

    let cancelled = false;
    let requestInProgress = false;

    const intervalId = window.setInterval(async () => {
      if (requestInProgress || cancelled) {
        return;
      }

      requestInProgress = true;

      try {
        const [updatedLead, updatedAnalyses] = await Promise.all([
          leadsApi.getById(leadId),
          leadsApi.getAnalysisHistory(leadId),
        ]);

        if (!cancelled) {
          setLead(updatedLead);
          setAnalyses(updatedAnalyses);
          setError(null);
          setHistoryError(null);
        }
      } catch {
        // Retain existing data and retry during the next polling cycle.
      } finally {
        requestInProgress = false;
      }
    }, ANALYSIS_POLL_INTERVAL);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [lead?.analysisStatus, leadId]);

  async function handleStatusChange(value: LeadStatus) {
    if (!lead || value === lead.status || statusUpdating || deleting) {
      return;
    }

    setStatusUpdating(true);
    setError(null);
    setActionMessage(null);

    try {
      const updatedLead = await leadsApi.updateStatus(lead.id, {
        status: value,
      });

      setLead(updatedLead);
      onLeadUpdated(updatedLead);
      setActionMessage('Lead status updated successfully.');
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to update lead status.',
      );
    } finally {
      setStatusUpdating(false);
    }
  }

  async function handleAnalyze() {
    if (!lead || analysisSubmitting || deleting) {
      return;
    }

    setAnalysisSubmitting(true);
    setError(null);
    setActionMessage(null);

    try {
      const response = await leadsApi.analyze(lead.id);

      setActionMessage(
        response.message || 'AI analysis request accepted.',
      );

      await refreshDetails();
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to request AI analysis.',
      );
    } finally {
      setAnalysisSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="details-state" role="status">
        Loading lead details...
      </section>
    );
  }

  if (error && !lead) {
    return (
      <section className="details-state error-state" role="alert">
        <h2>Unable to load lead</h2>
        <p>{error}</p>

        <div className="details-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={onBack}
          >
            Back to dashboard
          </button>

          <button
            type="button"
            className="button button-primary"
            onClick={() => void refreshDetails()}
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (!lead) {
    return null;
  }

  return (
    <main className="lead-details">
      <div className="details-toolbar">
        <button
          type="button"
          className="button button-secondary"
          onClick={onBack}
          disabled={deleting}
        >
          Back to dashboard
        </button>

        <div className="details-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => void refreshDetails()}
            disabled={loading || historyLoading || deleting}
          >
            Refresh details
          </button>

          <button
            type="button"
            className="button button-secondary table-delete-button"
            onClick={() => onDelete(lead)}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete Lead'}
          </button>
        </div>
      </div>

      {deleteError && (
        <div className="form-error" role="alert">
          <strong>Unable to delete lead</strong>
          <p>{deleteError}</p>
        </div>
      )}

      {error && (
        <div className="form-error" role="alert">
          <strong>Something went wrong</strong>
          <p>{error}</p>
        </div>
      )}

      {actionMessage && (
        <div className="success-message" role="status">
          {actionMessage}
        </div>
      )}

      <section className="lead-form-card">
        <div className="details-heading">
          <div>
            <p className="eyebrow">LEAD DETAILS</p>
            <h2>{lead.name}</h2>
            <p className="page-description">{lead.email}</p>
          </div>

          <span
            className={`status-badge status-${lead.status.toLowerCase()}`}
          >
            {formatLabel(lead.status)}
          </span>
        </div>

        <div className="details-grid">
          <div className="details-field">
            <span>Company</span>
            <strong>{lead.company || '—'}</strong>
          </div>

          <div className="details-field">
            <span>Phone</span>
            <strong>{lead.phone || '—'}</strong>
          </div>

          <div className="details-field">
            <span>AI category</span>
            <strong>
              {lead.category
                ? formatLabel(lead.category)
                : 'Not classified'}
            </strong>
          </div>

          <div className="details-field">
            <span>Analysis status</span>
            <strong>{formatLabel(lead.analysisStatus)}</strong>
          </div>

          <div className="details-field">
            <span>Created</span>
            <strong>{formatDate(lead.createdAt)}</strong>
          </div>

          <div className="details-field">
            <span>Last updated</span>
            <strong>{formatDate(lead.updatedAt)}</strong>
          </div>
        </div>

        <div className="details-message">
          <h3>Message / Requirements</h3>
          <p>{lead.message}</p>
        </div>

        <div className="details-controls">
          <div className="form-field">
            <label htmlFor="lead-detail-status">Lead status</label>

            <select
              id="lead-detail-status"
              value={lead.status}
              onChange={(event) =>
                void handleStatusChange(event.target.value as LeadStatus)
              }
              disabled={statusUpdating || deleting}
            >
              {LEAD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatLabel(status)}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="button button-primary"
            onClick={() => void handleAnalyze()}
            disabled={
              analysisSubmitting ||
              lead.analysisStatus === 'PENDING' ||
              deleting
            }
          >
            {analysisSubmitting
              ? 'Requesting...'
              : lead.analysisStatus === 'PENDING'
                ? 'Analysis in progress...'
                : 'Run AI Analysis'}
          </button>
        </div>

        {lead.analysisStatus === 'PENDING' && (
          <p className="muted-text" role="status">
            AI analysis is running. This page refreshes automatically.
          </p>
        )}
      </section>

      <section className="analysis-history-section">
        <div className="section-heading">
          <div>
            <h2>AI Analysis History</h2>
            <p>Previous AI analysis attempts for this lead.</p>
          </div>

          <button
            type="button"
            className="button button-secondary"
            onClick={() => void loadAnalysisHistory()}
            disabled={historyLoading || deleting}
          >
            {historyLoading ? 'Loading...' : 'Refresh history'}
          </button>
        </div>

        {historyError ? (
          <div className="error-state" role="alert">
            <p>{historyError}</p>

            <button
              type="button"
              className="button button-secondary"
              onClick={() => void loadAnalysisHistory()}
              disabled={deleting}
            >
              Try again
            </button>
          </div>
        ) : historyLoading && analyses.length === 0 ? (
          <div className="loading-state" role="status">
            Loading analysis history...
          </div>
        ) : analyses.length === 0 ? (
          <div className="empty-state">
            <h3>No analysis history</h3>
            <p>This lead does not have any recorded AI analyses yet.</p>
          </div>
        ) : (
          <div className="analysis-list">
            {analyses.map((analysis) => (
              <article className="analysis-card" key={analysis.id}>
                <div className="analysis-card-header">
                  <div>
                    <h3>
                      {analysis.category
                        ? `${formatLabel(analysis.category)} Lead`
                        : 'AI Analysis'}
                    </h3>

                    <span className="muted-text">
                      {formatDate(analysis.createdAt)}
                    </span>
                  </div>

                  <span
                    className={`analysis-status analysis-${analysis.status.toLowerCase()}`}
                  >
                    {formatLabel(analysis.status)}
                  </span>
                </div>

                {analysis.status === 'COMPLETED' ? (
                  <div className="analysis-content">
                    <div>
                      <h4>Summary</h4>
                      <p>{analysis.summary || 'No summary provided.'}</p>
                    </div>

                    <div>
                      <h4>Recommended action</h4>
                      <p>
                        {analysis.recommendedAction ||
                          'No recommended action provided.'}
                      </p>
                    </div>

                    <div>
                      <h4>Reasoning</h4>
                      <p>{analysis.reasoning || 'No reasoning provided.'}</p>
                    </div>
                  </div>
                ) : (
                  <div className="analysis-failure">
                    <h4>Analysis failed</h4>
                    <p>
                      {analysis.error ||
                        'The analysis could not be completed.'}
                    </p>
                  </div>
                )}

                <div className="analysis-metadata">
                  <span>Provider: {analysis.provider}</span>
                  <span>Model: {analysis.model}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
