
export interface HotLeadNotificationInput {
  leadId: string;
  name: string;
  email: string;
  company: string | null;
  summary: string;
  recommendedAction: string;
}
