
import { useState } from 'react';
import type { FormEvent } from 'react';

import { leadsApi } from '../api/leads.api';

import type {
  Lead,
  LeadCategory,
  LeadStatus,
} from '../api/types';

import { LeadDetails } from '../components/LeadDetails';
import { LeadFilters } from '../components/LeadFilters';
import { LeadForm } from '../components/LeadForm';
import { LeadTable } from '../components/LeadTable';
import { useLeads } from '../features/leads/hooks/useLeads';

const PAGE_SIZE = 10;

type PageMode = 'dashboard' | 'create' | 'edit' | 'details';

export function LeadsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState<LeadStatus | ''>('');
  const [category, setCategory] = useState<LeadCategory | ''>('');
  const [page, setPage] = useState(1);

  const [pageMode, setPageMode] = useState<PageMode>('dashboard');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const {
    data: leads,
    total,
    loading,
    error,
    reload,
  } = useLeads({
    page,
    limit: PAGE_SIZE,
    status: status || undefined,
    category: category || undefined,
    search: appliedSearch || undefined,
  });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const firstRecord = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRecord = Math.min(page * PAGE_SIZE, total);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
    setSuccessMessage(null);
  }

  function handleStatusChange(value: LeadStatus | '') {
    setPage(1);
    setStatus(value);
    setSuccessMessage(null);
  }

  function handleCategoryChange(value: LeadCategory | '') {
    setPage(1);
    setCategory(value);
    setSuccessMessage(null);
  }

  function handleClearFilters() {
    setSearchInput('');
    setAppliedSearch('');
    setStatus('');
    setCategory('');
    setPage(1);
    setSuccessMessage(null);
  }

  function handleOpenCreateForm() {
    setSelectedLead(null);
    setSuccessMessage(null);
    setDeleteError(null);
    setPageMode('create');
  }

  function handleOpenEditForm(lead: Lead) {
    setSelectedLead(lead);
    setSuccessMessage(null);
    setDeleteError(null);
    setPageMode('edit');
  }

  function handleOpenDetails(lead: Lead) {
    setSelectedLead(lead);
    setSuccessMessage(null);
    setDeleteError(null);
    setPageMode('details');
  }

  function handleCloseForm() {
    setSelectedLead(null);
    setDeleteError(null);
    setPageMode('dashboard');
  }

  function handleLeadSaved(lead: Lead) {
    const wasEditing = pageMode === 'edit';

    setSelectedLead(null);
    setPageMode('dashboard');

    if (!wasEditing) {
      handleClearFilters();
    }

    setSuccessMessage(
      wasEditing
        ? `"${lead.name}" was updated successfully.`
        : `"${lead.name}" was created successfully. AI analysis has been queued.`,
    );

    reload();
  }

  function handleLeadUpdated() {
    reload();
  }

  async function handleDeleteLead(lead: Lead) {
    if (deletingLeadId !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${lead.name}" (${lead.email})?\n\nThis will also delete its AI analysis history and notification records. This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setDeletingLeadId(lead.id);
    setDeleteError(null);
    setSuccessMessage(null);

    try {
      await leadsApi.remove(lead.id);

      // If deletion leaves the current page out of range,
      // navigate to the new last available page.
      const nextTotal = Math.max(0, total - 1);
      const nextTotalPages = Math.max(
        1,
        Math.ceil(nextTotal / PAGE_SIZE),
      );

      if (page > nextTotalPages) {
        setPage(nextTotalPages);
      }

      // Return to the dashboard if deletion happened in details view.
      if (selectedLead?.id === lead.id) {
        setSelectedLead(null);
        setPageMode('dashboard');
      }

      setSuccessMessage(`"${lead.name}" was deleted successfully.`);
      reload();
    } catch (requestError: unknown) {
      setDeleteError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to delete this lead. Please try again.',
      );
    } finally {
      setDeletingLeadId(null);
    }
  }

  const pageTitle = {
    dashboard: 'Lead Dashboard',
    create: 'Create Lead',
    edit: 'Edit Lead',
    details: 'Lead Details',
  }[pageMode];

  const pageDescription = {
    dashboard:
      'Manage your leads and monitor AI-powered lead qualification.',
    create: 'Add a new prospective customer to your lead pipeline.',
    edit: 'Update the information associated with this lead.',
    details: 'Review lead information, sales status, and AI analysis.',
  }[pageMode];

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">LEAD MANAGEMENT</p>
          <h1>{pageTitle}</h1>
          <p className="page-description">{pageDescription}</p>
        </div>

        <div className="header-actions">
          {pageMode === 'dashboard' && (
            <button
              type="button"
              className="button button-secondary refresh-button"
              onClick={reload}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          )}

          {pageMode === 'dashboard' ? (
            <button
              type="button"
              className="button button-primary"
              onClick={handleOpenCreateForm}
            >
              + Create Lead
            </button>
          ) : (
            <button
              type="button"
              className="button button-secondary"
              onClick={handleCloseForm}
              disabled={deletingLeadId !== null}
            >
              Back to dashboard
            </button>
          )}
        </div>
      </header>

      {pageMode === 'create' || pageMode === 'edit' ? (
        <LeadForm
          key={selectedLead?.id ?? 'new-lead'}
          lead={pageMode === 'edit' ? selectedLead ?? undefined : undefined}
          onCancel={handleCloseForm}
          onSaved={handleLeadSaved}
        />
      ) : pageMode === 'details' && selectedLead ? (
        <LeadDetails
  key={selectedLead.id}
  leadId={selectedLead.id}
          onBack={handleCloseForm}
          onLeadUpdated={handleLeadUpdated}
          onDelete={handleDeleteLead}
          deleting={deletingLeadId === selectedLead.id}
          deleteError={deleteError}
        />
      ) : (
        <>
          {successMessage && (
            <div className="success-message" role="status">
              <span>{successMessage}</span>

              <button
                type="button"
                aria-label="Dismiss success message"
                onClick={() => setSuccessMessage(null)}
              >
                ×
              </button>
            </div>
          )}

          {deleteError && (
            <div className="form-error" role="alert">
              <strong>Unable to delete lead</strong>
              <p>{deleteError}</p>
            </div>
          )}

          <section className="overview-card" aria-label="Lead overview">
            <div>
              <span className="overview-label">
                Total matching leads
              </span>

              <strong
                className="overview-value"
                aria-live="polite"
                aria-atomic="true"
              >
                {loading && total === 0 ? '—' : total.toLocaleString()}
              </strong>
            </div>

            <p>
              Showing records that match your current search and filters.
            </p>
          </section>

          <section className="leads-section">
            <div className="section-heading">
              <div>
                <h2>All Leads</h2>
                <p>
                  Review lead information and AI analysis results.
                </p>
              </div>
            </div>

            <LeadFilters
              search={searchInput}
              status={status}
              category={category}
              loading={loading}
              onSearchChange={setSearchInput}
              onStatusChange={handleStatusChange}
              onCategoryChange={handleCategoryChange}
              onSubmit={handleSearch}
              onClear={handleClearFilters}
            />

            {error ? (
              <div className="error-state" role="alert">
                <h3>Unable to load leads</h3>
                <p>{error}</p>

                <button
                  type="button"
                  className="button button-primary"
                  onClick={reload}
                  disabled={loading}
                >
                  Try again
                </button>
              </div>
            ) : loading ? (
              <div
                className="loading-state"
                role="status"
                aria-live="polite"
              >
                Loading leads...
              </div>
            ) : (
              <>
                <LeadTable
                  leads={leads}
                  onView={handleOpenDetails}
                  onEdit={handleOpenEditForm}
                  onDelete={handleDeleteLead}
                  deletingLeadId={deletingLeadId}
                />

                <div className="pagination">
                  <span className="pagination-info">
                    Showing {firstRecord}-{lastRecord} of {total} leads
                  </span>

                  <div className="pagination-controls">
                    <button
                      type="button"
                      className="button button-secondary"
                      disabled={page <= 1 || loading}
                      onClick={() =>
                        setPage((current) => Math.max(1, current - 1))
                      }
                    >
                      Previous
                    </button>

                    <span className="page-indicator">
                      Page {page} of {totalPages}
                    </span>

                    <button
                      type="button"
                      className="button button-secondary"
                      disabled={page >= totalPages || loading}
                      onClick={() =>
                        setPage((current) =>
                          Math.min(totalPages, current + 1),
                        )
                      }
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </main>
  );
}
