import { PgCampaignRepository } from "./campaign.repository";
import { CampaignService } from "./campaign.service";

export const campaignService = new CampaignService(new PgCampaignRepository());
