
import { useState } from 'react';

import type { FormEvent } from 'react';

import type {
  LeadCategory,
  LeadStatus,
} from '../api/types';

import { LeadFilters } from '../components/LeadFilters';
import { LeadTable } from '../components/LeadTable';
import { useLeads } from '../features/leads/hooks/useLeads';

const PAGE_SIZE = 10;

export function LeadsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState<LeadStatus | ''>('');
  const [category, setCategory] = useState<LeadCategory | ''>('');
  const [page, setPage] = useState(1);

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
  }

  function handleStatusChange(value: LeadStatus | '') {
    setPage(1);
    setStatus(value);
  }

  function handleCategoryChange(value: LeadCategory | '') {
    setPage(1);
    setCategory(value);
  }

  function handleClearFilters() {
    setSearchInput('');
    setAppliedSearch('');
    setStatus('');
    setCategory('');
    setPage(1);
  }

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">LEAD MANAGEMENT</p>
          <h1>Lead Dashboard</h1>
          <p className="page-description">
            Manage your leads and monitor AI-powered lead qualification.
          </p>
        </div>

        <button
          type="button"
          className="button button-secondary refresh-button"
          onClick={reload}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      <section className="overview-card">
        <div>
          <span className="overview-label">Total matching leads</span>
          <strong className="overview-value">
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
            <p>Review lead information and AI analysis results.</p>
          </div>
        </div>

        <LeadFilters
          search={searchInput}
          status={status}
          category={category}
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
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="loading-state" role="status">
            Loading leads...
          </div>
        ) : (
          <>
            <LeadTable leads={leads} />

            <div className="pagination">
              <span className="pagination-info">
                Showing {firstRecord}–{lastRecord} of {total} leads
              </span>

              <div className="pagination-controls">
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </button>

                <span className="page-indicator">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  className="button button-secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
