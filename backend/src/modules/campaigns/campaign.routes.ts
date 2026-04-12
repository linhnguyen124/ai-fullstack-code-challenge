import { Router } from "express";
import { asyncHandler } from "../../lib/async-handler";
import { authenticate } from "../../middleware/authenticate";
import { validateBody, validateParams } from "../../middleware/validate";
import {
  campaignParamsSchema,
  createCampaignSchema,
  listCampaignsQuerySchema,
  scheduleCampaignSchema,
  updateCampaignSchema
} from "./campaign.schemas";
import { campaignService } from "./campaign.container";

export const campaignRouter = Router();

campaignRouter.use(authenticate);

campaignRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = listCampaignsQuerySchema.parse(req.query);
    const campaigns = await campaignService.listCampaigns(req.user!.sub, query);
    res.json(campaigns);
  })
);

campaignRouter.post(
  "/",
  validateBody(createCampaignSchema),
  asyncHandler(async (req, res) => {
    const campaign = await campaignService.createCampaign(req.user!.sub, req.body);
    res.status(201).json(campaign);
  })
);

campaignRouter.get(
  "/:id",
  validateParams(campaignParamsSchema),
  asyncHandler(async (req, res) => {
    const campaign = await campaignService.getCampaign(req.user!.sub, String(req.params.id));
    res.json(campaign);
  })
);

campaignRouter.patch(
  "/:id",
  validateParams(campaignParamsSchema),
  validateBody(updateCampaignSchema),
  asyncHandler(async (req, res) => {
    const campaign = await campaignService.updateCampaign(
      req.user!.sub,
      String(req.params.id),
      req.body
    );
    res.json(campaign);
  })
);

campaignRouter.delete(
  "/:id",
  validateParams(campaignParamsSchema),
  asyncHandler(async (req, res) => {
    await campaignService.deleteCampaign(req.user!.sub, String(req.params.id));
    res.status(204).send();
  })
);

campaignRouter.post(
  "/:id/schedule",
  validateParams(campaignParamsSchema),
  validateBody(scheduleCampaignSchema),
  asyncHandler(async (req, res) => {
    const campaign = await campaignService.scheduleCampaign(
      req.user!.sub,
      String(req.params.id),
      req.body
    );
    res.json(campaign);
  })
);

campaignRouter.post(
  "/:id/send",
  validateParams(campaignParamsSchema),
  asyncHandler(async (req, res) => {
    const campaign = await campaignService.sendCampaign(req.user!.sub, String(req.params.id));
    res.json(campaign);
  })
);

campaignRouter.get(
  "/:id/stats",
  validateParams(campaignParamsSchema),
  asyncHandler(async (req, res) => {
    const stats = await campaignService.getStats(req.user!.sub, String(req.params.id));
    res.json(stats);
  })
);
