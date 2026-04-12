import cors from "cors";
import express from "express";
import { getOpenApiDocument, getSwaggerHtml } from "./docs/openapi";
import { authRouter } from "./modules/auth/auth.routes";
import { campaignRouter } from "./modules/campaigns/campaign.routes";
import { errorHandler } from "./middleware/error-handler";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/docs/openapi.json", (_req, res) => {
    res.json(getOpenApiDocument());
  });

  app.get("/api/docs", (_req, res) => {
    res.type("html").send(getSwaggerHtml("/api/docs/openapi.json"));
  });

  app.use("/api/auth", authRouter);
  app.use("/api/campaigns", campaignRouter);
  app.use(errorHandler);

  return app;
}
