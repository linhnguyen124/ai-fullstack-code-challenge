import type {
  CreateCampaignInput,
  ListCampaignsQuery,
  RecipientInput,
  UpdateCampaignInput
} from "./campaign.schemas";

export type CampaignStatus = "draft" | "scheduled" | "sent";
export type CampaignRecipientStatus = "pending" | "sent" | "failed";

export type CampaignRecord = {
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

export type CampaignRecipientRecord = {
  email: string;
  name: string;
  status: CampaignRecipientStatus;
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

export type CampaignDetails = CampaignRecord & {
  recipients: CampaignRecipientRecord[];
  stats: CampaignStats;
};

export type CampaignListResult = {
  data: CampaignRecord[];
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
};

export type CampaignRepository = {
  listByUser(userId: string, query: ListCampaignsQuery): Promise<CampaignListResult>;
  findByIdForUser(campaignId: string, userId: string): Promise<CampaignDetails | null>;
  createCampaign(userId: string, input: CreateCampaignInput): Promise<CampaignDetails>;
  updateCampaign(
    campaignId: string,
    userId: string,
    input: UpdateCampaignInput
  ): Promise<CampaignDetails | null>;
  deleteCampaign(campaignId: string, userId: string): Promise<boolean>;
  scheduleCampaign(
    campaignId: string,
    userId: string,
    scheduledAt: string
  ): Promise<CampaignDetails | null>;
  sendCampaign(campaignId: string, userId: string, sentAt: string): Promise<CampaignDetails | null>;
  getStats(campaignId: string, userId: string): Promise<CampaignStats | null>;
};

export type SendCampaignResult = {
  campaignId: string;
  sentAt: string;
};

export type CampaignMutationInput = CreateCampaignInput | UpdateCampaignInput;

export type CampaignRecipientInput = RecipientInput;
