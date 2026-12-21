
import type { Lead } from '../api/types';

interface LeadTableProps {
  leads: Lead[];
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

function formatLabel(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function LeadTable({ leads }: LeadTableProps) {
  if (leads.length === 0) {
    return (
      <div className="empty-state">
        <h3>No leads found</h3>
        <p>Try changing your search or filters.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="lead-table">
        <thead>
          <tr>
            <th>Lead</th>
            <th>Company</th>
            <th>Lead Status</th>
            <th>AI Category</th>
            <th>Analysis</th>
            <th>Created</th>
          </tr>
        </thead>

        <tbody>
          {leads.map((lead) => (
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
