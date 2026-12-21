import { request } from './http';

import type {
  AnalyzeLeadResponse,
  CreateLeadInput,
  Lead,
  LeadAnalysis,
  ListLeadsParams,
  PaginatedLeads,
  UpdateLeadInput,
  UpdateLeadStatusInput,
} from './types';

function buildQueryString(params: ListLeadsParams): string {
  const query = new URLSearchParams();

  if (params.page !== undefined) {
    query.set('page', String(params.page));
  }

  if (params.limit !== undefined) {
    query.set('limit', String(params.limit));
  }

  if (params.status) {
    query.set('status', params.status);
  }

  if (params.category) {
    query.set('category', params.category);
  }

  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }

  const queryString = query.toString();

  return queryString ? `?${queryString}` : '';
}

export const leadsApi = {
  create(input: CreateLeadInput): Promise<Lead> {
    return request<Lead>('/leads', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  list(params: ListLeadsParams = {}): Promise<PaginatedLeads> {
    return request<PaginatedLeads>(
      `/leads${buildQueryString(params)}`,
    );
  },

  getById(id: string): Promise<Lead> {
    return request<Lead>(`/leads/${encodeURIComponent(id)}`);
  },

  update(id: string, input: UpdateLeadInput): Promise<Lead> {
    return request<Lead>(`/leads/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  updateStatus(
    id: string,
    input: UpdateLeadStatusInput,
  ): Promise<Lead> {
    return request<Lead>(`/leads/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  remove(id: string): Promise<void> {
    return request<void>(`/leads/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  analyze(id: string): Promise<AnalyzeLeadResponse> {
    return request<AnalyzeLeadResponse>(
      `/leads/${encodeURIComponent(id)}/analyze`,
      {
        method: 'POST',
      },
    );
  },

  getAnalysisHistory(id: string): Promise<LeadAnalysis[]> {
    return request<LeadAnalysis[]>(
      `/leads/${encodeURIComponent(id)}/analyses`,
    );
  },
};