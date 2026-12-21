
import type { FormEvent } from 'react';

import type {
  LeadCategory,
  LeadStatus,
} from '../api/types';

interface LeadFiltersProps {
  search: string;
  status: LeadStatus | '';
  category: LeadCategory | '';
  loading: boolean;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: LeadStatus | '') => void;
  onCategoryChange: (value: LeadCategory | '') => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClear: () => void;
}

export function LeadFilters({
  search,
  status,
  category,
  loading,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
  onSubmit,
  onClear,
}: LeadFiltersProps) {
  return (
    <form className="lead-filters" onSubmit={onSubmit}>
      <div className="filter-field search-field">
        <label htmlFor="lead-search">Search leads</label>
        <input
          id="lead-search"
          type="search"
          placeholder="Search name, email, or company..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <div className="filter-field">
        <label htmlFor="lead-status">Lead status</label>
        <select
          id="lead-status"
          value={status}
          onChange={(event) =>
            onStatusChange(event.target.value as LeadStatus | '')
          }
        >
          <option value="">All statuses</option>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="QUALIFIED">Qualified</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="lead-category">AI category</label>
        <select
          id="lead-category"
          value={category}
          onChange={(event) =>
            onCategoryChange(event.target.value as LeadCategory | '')
          }
        >
          <option value="">All categories</option>
          <option value="HOT">Hot</option>
          <option value="WARM">Warm</option>
          <option value="COLD">Cold</option>
        </select>
      </div>

      <div className="filter-actions">
        <button
          type="submit"
          className="button button-primary"
          disabled={loading}
        >
          {loading ? 'Searching...' : 'Search'}
        </button>

        <button
          type="button"
          className="button button-secondary"
          onClick={onClear}
          disabled={loading}
        >
          Clear
        </button>
      </div>
    </form>
  );
}
