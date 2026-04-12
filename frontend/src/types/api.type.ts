export type CampaignStatus = "draft" | "scheduled" | "sent";
export type RecipientStatus = "pending" | "sent" | "failed";

export type CampaignSummary = {
  id: string;
  name: string;
  subject: string;
  body: string;
  status: CampaignStatus;
  scheduled_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type CampaignRecipient = {
  email: string;
  name: string;
  status: RecipientStatus;
  sent_at: string | null;
  opened_at: string | null;
};

export type CampaignStats = {
  total: number;
  sent: number;
  failed: number;
  opened: number;
  open_rate: number;
  send_rate: number;
};

export type CampaignDetails = CampaignSummary & {
  recipients: CampaignRecipient[];
  stats: CampaignStats;
};

export type CampaignListResponse = {
  data: CampaignSummary[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
};

export type CreateCampaignPayload = {
  name: string;
  subject: string;
  body: string;
  recipients: {
    email: string;
    name: string;
  }[];
};

export type UpdateCampaignPayload = {
  name?: string;
  subject?: string;
  body?: string;
  recipients?: {
    email: string;
    name: string;
  }[];
};

export type RequestOptions = {
  method?: string;
  token?: string | null;
  body?: unknown;
};

export type ApiErrorResponse = {
  message?: string;
  issues?: {
    path: string;
    message: string;
  }[];
};

export type AuthResponse = {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    created_at: string;
  };
};
