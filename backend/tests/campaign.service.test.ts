import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../src/lib/errors";
import { CampaignService } from "../src/modules/campaigns/campaign.service";
import type { CampaignDetails, CampaignRepository } from "../src/modules/campaigns/campaign.types";

function buildCampaign(overrides: Partial<CampaignDetails> = {}): CampaignDetails {
  return {
    id: "fb4f9fd2-0dcf-438a-9659-c8c85916ebad",
    name: "Spring Promo",
    subject: "Hello",
    body: "Campaign body",
    status: "draft",
    scheduled_at: null,
    created_by: "user-1",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    recipients: [
      {
        email: "recipient@example.com",
        name: "Recipient",
        status: "pending",
        sent_at: null,
        opened_at: null
      }
    ],
    stats: {
      total: 1,
      sent: 0,
      failed: 0,
      opened: 0,
      open_rate: 0,
      send_rate: 0
    },
    ...overrides
  };
}

describe("CampaignService", () => {
  let repository: CampaignRepository;
  let service: CampaignService;

  beforeEach(() => {
    repository = {
      listByUser: vi.fn(),
      findByIdForUser: vi.fn(),
      createCampaign: vi.fn(),
      updateCampaign: vi.fn(),
      deleteCampaign: vi.fn(),
      scheduleCampaign: vi.fn(),
      sendCampaign: vi.fn(),
      getStats: vi.fn()
    };

    service = new CampaignService(repository);
  });

  it("prevents editing a non-draft campaign", async () => {
    vi.mocked(repository.findByIdForUser).mockResolvedValue(
      buildCampaign({ status: "sent" })
    );

    await expect(
      service.updateCampaign("user-1", "campaign-1", { name: "Updated" })
    ).rejects.toMatchObject({
      message: "Campaign can only be edited while in draft status",
      statusCode: 409
    });
  });

  it("requires scheduled_at to be in the future", async () => {
    vi.mocked(repository.findByIdForUser).mockResolvedValue(buildCampaign());

    await expect(
      service.scheduleCampaign("user-1", "campaign-1", {
        scheduled_at: new Date(Date.now() - 60_000).toISOString()
      })
    ).rejects.toMatchObject({
      message: "scheduled_at must be a future timestamp",
      statusCode: 400
    });
  });

  it("does not allow a sent campaign to be sent again", async () => {
    vi.mocked(repository.findByIdForUser).mockResolvedValue(
      buildCampaign({ status: "sent" })
    );

    await expect(service.sendCampaign("user-1", "campaign-1")).rejects.toMatchObject({
      message: "Sending cannot be undone or repeated once sent",
      statusCode: 409
    });
  });
});
