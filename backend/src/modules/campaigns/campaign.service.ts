import { AppError, NotFoundError } from "../../lib/errors";
import type {
  CampaignListResult,
  CampaignDetails,
  CampaignRepository,
  CampaignStats
} from "./campaign.types";
import type {
  CreateCampaignInput,
  ListCampaignsQuery,
  ScheduleCampaignInput,
  UpdateCampaignInput
} from "./campaign.schemas";

function assertDraftStatus(status: string, action: string) {
  if (status !== "draft") {
    throw new AppError(`Campaign can only be ${action} while in draft status`, 409);
  }
}

function assertFutureTimestamp(scheduledAt: string) {
  const date = new Date(scheduledAt);

  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    throw new AppError("scheduled_at must be a future timestamp", 400);
  }
}

async function assertMutationStillAllowed(
  repository: CampaignRepository,
  userId: string,
  campaignId: string,
  action: string
) {
  const latest = await repository.findByIdForUser(campaignId, userId);

  if (!latest) {
    throw new NotFoundError("Campaign not found");
  }

  assertDraftStatus(latest.status, action);
}

export class CampaignService {
  constructor(private readonly repository: CampaignRepository) {}

  async listCampaigns(userId: string, query: ListCampaignsQuery): Promise<CampaignListResult> {
    return this.repository.listByUser(userId, query);
  }

  async createCampaign(userId: string, input: CreateCampaignInput): Promise<CampaignDetails> {
    return this.repository.createCampaign(userId, input);
  }

  async getCampaign(userId: string, campaignId: string): Promise<CampaignDetails> {
    const campaign = await this.repository.findByIdForUser(campaignId, userId);

    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }

    return campaign;
  }

  async updateCampaign(userId: string, campaignId: string, input: UpdateCampaignInput) {
    const existing = await this.getCampaign(userId, campaignId);
    assertDraftStatus(existing.status, "edited");

    const updated = await this.repository.updateCampaign(campaignId, userId, input);

    if (!updated) {
      await assertMutationStillAllowed(this.repository, userId, campaignId, "edited");
    }

    return updated;
  }

  async deleteCampaign(userId: string, campaignId: string) {
    const existing = await this.getCampaign(userId, campaignId);
    assertDraftStatus(existing.status, "deleted");

    const deleted = await this.repository.deleteCampaign(campaignId, userId);

    if (!deleted) {
      await assertMutationStillAllowed(this.repository, userId, campaignId, "deleted");
    }
  }

  async scheduleCampaign(
    userId: string,
    campaignId: string,
    input: ScheduleCampaignInput
  ): Promise<CampaignDetails | null> {
    const existing = await this.getCampaign(userId, campaignId);
    assertDraftStatus(existing.status, "scheduled");
    assertFutureTimestamp(input.scheduled_at);

    const scheduled = await this.repository.scheduleCampaign(campaignId, userId, input.scheduled_at);

    if (!scheduled) {
      await assertMutationStillAllowed(this.repository, userId, campaignId, "scheduled");
    }

    return scheduled;
  }

  async sendCampaign(userId: string, campaignId: string): Promise<CampaignDetails | null> {
    const existing = await this.getCampaign(userId, campaignId);

    if (existing.status === "sent") {
      throw new AppError("Sending cannot be undone or repeated once sent", 409);
    }

    const sent = await this.repository.sendCampaign(campaignId, userId, new Date().toISOString());

    if (!sent) {
      const latest = await this.repository.findByIdForUser(campaignId, userId);

      if (!latest) {
        throw new NotFoundError("Campaign not found");
      }

      if (latest.status === "sent") {
        throw new AppError("Sending cannot be undone or repeated once sent", 409);
      }
    }

    return sent;
  }

  async getStats(userId: string, campaignId: string): Promise<CampaignStats> {
    await this.getCampaign(userId, campaignId);
    const stats = await this.repository.getStats(campaignId, userId);

    return (
      stats ?? {
        total: 0,
        sent: 0,
        failed: 0,
        opened: 0,
        open_rate: 0,
        send_rate: 0
      }
    );
  }
}
