export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'CLOSED';

export type LeadAnalysisStatus =
  | 'PENDING'
  | 'COMPLETED'
  | 'FAILED';

export type LeadCategory = 'HOT' | 'WARM' | 'COLD';

export type AnalysisStatus = 'COMPLETED' | 'FAILED';

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
  status: LeadStatus;
  analysisStatus: LeadAnalysisStatus;
  analysisStartedAt: string | null;
  category: LeadCategory | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadAnalysis {
  id: string;
  leadId: string;
  category: LeadCategory | null;
  summary: string | null;
  recommendedAction: string | null;
  reasoning: string | null;
  provider: string;
  model: string;
  status: AnalysisStatus;
  error: string | null;
  createdAt: string;
}

export interface CreateLeadInput {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  message: string;
}

export interface UpdateLeadInput {
  name?: string;
  email?: string;
  phone?: string | null;
  company?: string | null;
  message?: string;
}

export interface UpdateLeadStatusInput {
  status: LeadStatus;
}

export interface ListLeadsParams {
  page?: number;
  limit?: number;
  status?: LeadStatus;
  category?: LeadCategory;
  search?: string;
}

export interface PaginatedLeads {
  data: Lead[];
  total: number;
  page: number;
  limit: number;
}

export interface AnalyzeLeadResponse {
  message: string;
  leadId: string;
  analysisStatus: LeadAnalysisStatus;
}