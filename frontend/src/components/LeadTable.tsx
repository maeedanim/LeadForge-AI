
import type { Lead } from '../api/types';

interface LeadTableProps {
  leads: Lead[];
  onView: (lead: Lead) => void;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  deletingLeadId: string | null;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatLabel(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function LeadTable({
  leads,
  onView,
  onEdit,
  onDelete,
  deletingLeadId,
}: LeadTableProps) {
  if (leads.length === 0) {
    return (
      <div className="empty-state">
        <h3>No leads found</h3>
        <p>
          No leads match your current search and filters. Try adjusting
          your criteria or clear the filters to see all leads.
        </p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="lead-table" aria-label="Lead management records">
        <thead>
          <tr>
            <th scope="col">Lead</th>
            <th scope="col">Company</th>
            <th scope="col">Lead Status</th>
            <th scope="col">AI Category</th>
            <th scope="col">Analysis</th>
            <th scope="col">Created</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>

        <tbody>
          {leads.map((lead) => {
            const isDeleting = deletingLeadId === lead.id;

            return (
              <tr key={lead.id}>
                <td>
                  <div className="lead-identity">
                    <strong>{lead.name}</strong>
                    <span>{lead.email}</span>
                  </div>
                </td>

                <td>{lead.company || '—'}</td>

                <td>
                  <span
                    className={`status-badge status-${lead.status.toLowerCase()}`}
                  >
                    {formatLabel(lead.status)}
                  </span>
                </td>

                <td>
                  {lead.category ? (
                    <span
                      className={`category-badge category-${lead.category.toLowerCase()}`}
                    >
                      {formatLabel(lead.category)}
                    </span>
                  ) : (
                    <span className="muted-text">Not classified</span>
                  )}
                </td>

                <td>
                  <span
                    className={`analysis-status analysis-${lead.analysisStatus.toLowerCase()}`}
                  >
                    {formatLabel(lead.analysisStatus)}
                  </span>
                </td>

                <td>{formatDate(lead.createdAt)}</td>

                <td>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="table-action-button"
                      onClick={() => onView(lead)}
                      disabled={isDeleting}
                      aria-label={`View ${lead.name}`}
                    >
                      View
                    </button>

                    <button
                      type="button"
                      className="table-action-button"
                      onClick={() => onEdit(lead)}
                      disabled={isDeleting}
                      aria-label={`Edit ${lead.name}`}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="table-action-button table-delete-button"
                      onClick={() => onDelete(lead)}
                      disabled={deletingLeadId !== null}
                      aria-label={`Delete ${lead.name}`}
                    >
                      {isDeleting ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
