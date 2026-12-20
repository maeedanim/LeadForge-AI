
export interface ResendEmailRequest {
  to: string;
  subject: string;
  html: string;
  idempotencyKey: string;
}

export interface ResendEmailResponse {
  id: string;
}

export interface ResendApiErrorResponse {
  message?: string;
  name?: string;
}
