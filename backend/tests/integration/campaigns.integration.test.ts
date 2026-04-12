import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import {
  closeIntegrationDatabase,
  prepareIntegrationDatabase,
  resetIntegrationDatabase
} from "./helpers";

const app = createApp();

async function registerAndLogin(email: string) {
  const password = "password123";

  const registerResponse = await request(app)
    .post("/api/auth/register")
    .send({
      email,
      name: "Test User",
      password
    });

  expect(registerResponse.status).toBe(201);
  return registerResponse.body.token as string;
}

describe("Campaign API integration", () => {
  beforeAll(async () => {
    await prepareIntegrationDatabase();
  });

  beforeEach(async () => {
    await resetIntegrationDatabase();
  });

  afterAll(async () => {
    await closeIntegrationDatabase();
  });

  it("registers, authenticates, creates a campaign, and lists it", async () => {
    const token = await registerAndLogin("owner1@example.com");

    const createResponse = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "April Campaign",
        subject: "April Launch",
        body: "Hello subscribers",
        recipients: [
          { email: "alice@example.com", name: "Alice" },
          { email: "bob@example.com", name: "Bob" }
        ]
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.status).toBe("draft");
    expect(createResponse.body.stats).toMatchObject({
      total: 2,
      sent: 0,
      failed: 0,
      opened: 0,
      open_rate: 0,
      send_rate: 0
    });

    const listResponse = await request(app)
      .get("/api/campaigns")
      .set("Authorization", `Bearer ${token}`);

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0]).toMatchObject({
      name: "April Campaign",
      status: "draft"
    });
  });

  it("rejects scheduling with a past timestamp and accepts a future timestamp", async () => {
    const token = await registerAndLogin("owner2@example.com");

    const createResponse = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Schedule Test",
        subject: "Scheduled Subject",
        body: "Hello",
        recipients: [{ email: "recipient@example.com", name: "Recipient" }]
      });

    const campaignId = createResponse.body.id as string;

    const invalidScheduleResponse = await request(app)
      .post(`/api/campaigns/${campaignId}/schedule`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        scheduled_at: new Date(Date.now() - 60_000).toISOString()
      });

    expect(invalidScheduleResponse.status).toBe(400);
    expect(invalidScheduleResponse.body.message).toBe("scheduled_at must be a future timestamp");

    const validScheduleResponse = await request(app)
      .post(`/api/campaigns/${campaignId}/schedule`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        scheduled_at: new Date(Date.now() + 60 * 60 * 1000).toISOString()
      });

    expect(validScheduleResponse.status).toBe(200);
    expect(validScheduleResponse.body.status).toBe("scheduled");
  });

  it("sends a campaign and returns simulated sent/failed stats from the test database", async () => {
    const token = await registerAndLogin("owner3@example.com");

    const createResponse = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Send Test",
        subject: "Send Subject",
        body: "Hello recipients",
        recipients: [
          { email: "opened@example.com", name: "Opened Recipient" },
          { email: "plain@example.com", name: "Plain Recipient" }
        ]
      });

    const campaignId = createResponse.body.id as string;
    const scheduledAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    const scheduleResponse = await request(app)
      .post(`/api/campaigns/${campaignId}/schedule`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        scheduled_at: scheduledAt
      });

    expect(scheduleResponse.status).toBe(200);
    expect(scheduleResponse.body.scheduled_at).toBe(scheduledAt);

    const sendResponse = await request(app)
      .post(`/api/campaigns/${campaignId}/send`)
      .set("Authorization", `Bearer ${token}`);

    expect(sendResponse.status).toBe(200);
    expect(sendResponse.body.status).toBe("sent");
    expect(sendResponse.body.scheduled_at).toBe(scheduledAt);
    expect(sendResponse.body.stats.total).toBe(2);
    expect(sendResponse.body.stats.sent + sendResponse.body.stats.failed).toBe(2);

    const statsResponse = await request(app)
      .get(`/api/campaigns/${campaignId}/stats`)
      .set("Authorization", `Bearer ${token}`);

    expect(statsResponse.status).toBe(200);
    expect(statsResponse.body.total).toBe(2);
    expect(statsResponse.body.sent + statsResponse.body.failed).toBe(2);
    expect(statsResponse.body.opened).toBe(0);
    expect(statsResponse.body.send_rate).toBeGreaterThanOrEqual(0);
    expect(statsResponse.body.send_rate).toBeLessThanOrEqual(100);
  });

  it("rejects update and delete once a campaign is no longer draft", async () => {
    const token = await registerAndLogin("owner4@example.com");

    const createResponse = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Locked Campaign",
        subject: "Lock Subject",
        body: "Hello lock test",
        recipients: [{ email: "recipient@example.com", name: "Recipient" }]
      });

    const campaignId = createResponse.body.id as string;

    const scheduleResponse = await request(app)
      .post(`/api/campaigns/${campaignId}/schedule`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        scheduled_at: new Date(Date.now() + 60 * 60 * 1000).toISOString()
      });

    expect(scheduleResponse.status).toBe(200);
    expect(scheduleResponse.body.status).toBe("scheduled");

    const updateResponse = await request(app)
      .patch(`/api/campaigns/${campaignId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Should Fail"
      });

    expect(updateResponse.status).toBe(409);
    expect(updateResponse.body.message).toBe(
      "Campaign can only be edited while in draft status"
    );

    const deleteResponse = await request(app)
      .delete(`/api/campaigns/${campaignId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(deleteResponse.status).toBe(409);
    expect(deleteResponse.body.message).toBe(
      "Campaign can only be deleted while in draft status"
    );
  });

  it("does not allow a sent campaign to be sent again", async () => {
    const token = await registerAndLogin("owner5@example.com");

    const createResponse = await request(app)
      .post("/api/campaigns")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Already Sent",
        subject: "Send Once",
        body: "Hello once",
        recipients: [{ email: "once@example.com", name: "Once Recipient" }]
      });

    const campaignId = createResponse.body.id as string;

    const firstSendResponse = await request(app)
      .post(`/api/campaigns/${campaignId}/send`)
      .set("Authorization", `Bearer ${token}`);

    expect(firstSendResponse.status).toBe(200);
    expect(firstSendResponse.body.status).toBe("sent");

    const secondSendResponse = await request(app)
      .post(`/api/campaigns/${campaignId}/send`)
      .set("Authorization", `Bearer ${token}`);

    expect(secondSendResponse.status).toBe(409);
    expect(secondSendResponse.body.message).toBe(
      "Sending cannot be undone or repeated once sent"
    );
  });
});
