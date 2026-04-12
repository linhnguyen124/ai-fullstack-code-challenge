import type { PoolClient, QueryResultRow } from "pg";
import { pool } from "../../db/pool";
import type {
  CampaignListResult,
  CampaignRecipientRecord,
  CampaignDetails,
  CampaignRecord,
  CampaignRepository,
  CampaignStats
} from "./campaign.types";
import type {
  CreateCampaignInput,
  ListCampaignsQuery,
  RecipientInput,
  UpdateCampaignInput
} from "./campaign.schemas";

type CampaignRow = QueryResultRow & CampaignRecord;

type StatsRow = {
  total: string;
  sent: string;
  failed: string;
  opened: string;
  open_rate: string;
  send_rate: string;
};

function mapCampaign(row: CampaignRow): CampaignRecord {
  return {
    id: row.id,
    name: row.name,
    subject: row.subject,
    body: row.body,
    status: row.status,
    scheduled_at: row.scheduled_at,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

function mapStats(row?: StatsRow): CampaignStats {
  return {
    total: Number(row?.total ?? 0),
    sent: Number(row?.sent ?? 0),
    failed: Number(row?.failed ?? 0),
    opened: Number(row?.opened ?? 0),
    open_rate: Number(row?.open_rate ?? 0),
    send_rate: Number(row?.send_rate ?? 0)
  };
}

async function syncRecipients(
  client: PoolClient,
  campaignId: string,
  recipients: RecipientInput[]
) {
  await client.query("DELETE FROM campaign_recipients WHERE campaign_id = $1", [campaignId]);
  const recipientsPayload = JSON.stringify(
    recipients.map((recipient) => ({
      email: recipient.email.toLowerCase(),
      name: recipient.name
    }))
  );

  await client.query(
    `
      WITH input_rows AS (
        SELECT email, name
        FROM json_to_recordset($2::json) AS input_rows(email text, name text)
      ),
      upserted_recipients AS (
        INSERT INTO recipients (email, name)
        SELECT email, name
        FROM input_rows
        ON CONFLICT (email)
        DO UPDATE SET name = EXCLUDED.name
        RETURNING id, email
      ),
      resolved_recipients AS (
        SELECT id
        FROM upserted_recipients
        UNION
        SELECT r.id
        FROM recipients r
        JOIN input_rows i ON i.email = r.email
      )
      INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
      SELECT $1, id, 'pending'
      FROM resolved_recipients
    `,
    [campaignId, recipientsPayload]
  );
}

async function getStatsFromClient(client: PoolClient, campaignId: string) {
  const statsResult = await client.query<StatsRow>(
    `
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'sent')::int AS sent,
        COUNT(*) FILTER (WHERE status = 'failed')::int AS failed,
        COUNT(*) FILTER (WHERE opened_at IS NOT NULL)::int AS opened,
        CASE
          WHEN COUNT(*) FILTER (WHERE status = 'sent') = 0 THEN 0
          ELSE ROUND(
            (
              COUNT(*) FILTER (WHERE opened_at IS NOT NULL)::numeric /
              COUNT(*) FILTER (WHERE status = 'sent')::numeric
            ) * 100,
            2
          )
        END AS open_rate,
        CASE
          WHEN COUNT(*) = 0 THEN 0
          ELSE ROUND(
            (
              COUNT(*) FILTER (WHERE status = 'sent')::numeric /
              COUNT(*)::numeric
            ) * 100,
            2
          )
        END AS send_rate
      FROM campaign_recipients
      WHERE campaign_id = $1
    `,
    [campaignId]
  );

  return mapStats(statsResult.rows[0]);
}

async function getRecipientsFromClient(client: PoolClient, campaignId: string) {
  const result = await client.query<CampaignRecipientRecord>(
    `
      SELECT
        r.email,
        r.name,
        cr.status,
        cr.sent_at,
        cr.opened_at
      FROM campaign_recipients cr
      JOIN recipients r ON r.id = cr.recipient_id
      WHERE cr.campaign_id = $1
      ORDER BY r.created_at ASC, r.email ASC
    `,
    [campaignId]
  );

  return result.rows;
}

async function getCampaignDetailsFromClient(
  client: PoolClient,
  campaignId: string,
  userId: string
): Promise<CampaignDetails | null> {
  const campaignResult = await client.query<CampaignRow>(
    `
      SELECT id, name, subject, body, status, scheduled_at, created_by, created_at, updated_at
      FROM campaigns
      WHERE id = $1 AND created_by = $2
    `,
    [campaignId, userId]
  );

  const campaign = campaignResult.rows[0];

  if (!campaign) {
    return null;
  }

  const [recipients, stats] = await Promise.all([
    getRecipientsFromClient(client, campaignId),
    getStatsFromClient(client, campaignId)
  ]);

  return {
    ...mapCampaign(campaign),
    recipients,
    stats
  };
}

export class PgCampaignRepository implements CampaignRepository {
  async listByUser(userId: string, query: ListCampaignsQuery): Promise<CampaignListResult> {
    const offset = (query.page - 1) * query.page_size;
    const statusFilter = query.status ?? null;
    const [result, totalResult] = await Promise.all([
      pool.query<CampaignRow>(
        `
          SELECT id, name, subject, body, status, scheduled_at, created_by, created_at, updated_at
          FROM campaigns
          WHERE created_by = $1
            AND ($4::campaign_status IS NULL OR status = $4)
          ORDER BY created_at DESC
          LIMIT $2 OFFSET $3
        `,
        [userId, query.page_size, offset, statusFilter]
      ),
      pool.query<{ total: string }>(
        `
          SELECT COUNT(*)::int AS total
          FROM campaigns
          WHERE created_by = $1
            AND ($2::campaign_status IS NULL OR status = $2)
        `,
        [userId, statusFilter]
      )
    ]);

    const total = Number(totalResult.rows[0]?.total ?? 0);

    return {
      data: result.rows.map(mapCampaign),
      pagination: {
        page: query.page,
        page_size: query.page_size,
        total,
        total_pages: Math.max(1, Math.ceil(total / query.page_size))
      }
    };
  }

  async findByIdForUser(campaignId: string, userId: string) {
    const client = await pool.connect();

    try {
      return await getCampaignDetailsFromClient(client, campaignId, userId);
    } finally {
      client.release();
    }
  }

  async createCampaign(userId: string, input: CreateCampaignInput) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      const result = await client.query(
        `
          INSERT INTO campaigns (name, subject, body, created_by)
          VALUES ($1, $2, $3, $4)
          RETURNING id
        `,
        [input.name, input.subject, input.body, userId]
      );

      const campaignId = result.rows[0].id as string;
      await syncRecipients(client, campaignId, input.recipients);
      const details = await getCampaignDetailsFromClient(client, campaignId, userId);
      await client.query("COMMIT");

      return details as CampaignDetails;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async updateCampaign(campaignId: string, userId: string, input: UpdateCampaignInput) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      const existing = await client.query<{ id: string; status: string }>(
        `
          SELECT id, status
          FROM campaigns
          WHERE id = $1 AND created_by = $2
          FOR UPDATE
        `,
        [campaignId, userId]
      );

      if (!existing.rowCount) {
        await client.query("ROLLBACK");
        return null;
      }

      if (existing.rows[0].status !== "draft") {
        await client.query("ROLLBACK");
        return null;
      }

      const fields: string[] = [];
      const values: string[] = [];
      let index = 1;

      if (input.name !== undefined) {
        fields.push(`name = $${index++}`);
        values.push(input.name);
      }

      if (input.subject !== undefined) {
        fields.push(`subject = $${index++}`);
        values.push(input.subject);
      }

      if (input.body !== undefined) {
        fields.push(`body = $${index++}`);
        values.push(input.body);
      }

      if (fields.length) {
        fields.push(`updated_at = NOW()`);
        await client.query(
          `
            UPDATE campaigns
            SET ${fields.join(", ")}
            WHERE id = $${index++} AND created_by = $${index} AND status = 'draft'
          `,
          [...values, campaignId, userId]
        );
      }

      if (input.recipients) {
        await syncRecipients(client, campaignId, input.recipients);
      }

      const details = await getCampaignDetailsFromClient(client, campaignId, userId);
      await client.query("COMMIT");
      return details;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async deleteCampaign(campaignId: string, userId: string) {
    const result = await pool.query(
      "DELETE FROM campaigns WHERE id = $1 AND created_by = $2 AND status = 'draft'",
      [campaignId, userId]
    );

    return result.rowCount > 0;
  }

  async scheduleCampaign(campaignId: string, userId: string, scheduledAt: string) {
    const result = await pool.query(
      `
        UPDATE campaigns
        SET status = 'scheduled', scheduled_at = $1, updated_at = NOW()
        WHERE id = $2 AND created_by = $3 AND status = 'draft'
        RETURNING id
      `,
      [scheduledAt, campaignId, userId]
    );

    if (!result.rowCount) {
      return null;
    }

    return this.findByIdForUser(campaignId, userId);
  }

  async sendCampaign(campaignId: string, userId: string, sentAt: string) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      const campaignResult = await client.query<{ id: string; status: string }>(
        `
          SELECT id, status
          FROM campaigns
          WHERE id = $1 AND created_by = $2
          FOR UPDATE
        `,
        [campaignId, userId]
      );

      if (!campaignResult.rowCount) {
        await client.query("ROLLBACK");
        return null;
      }

      if (campaignResult.rows[0].status === "sent") {
        await client.query("ROLLBACK");
        return null;
      }

      await client.query(
        `
          WITH randomized_recipients AS (
            SELECT
              campaign_id,
              recipient_id,
              CASE
                WHEN random() < 0.85 THEN 'sent'::campaign_recipient_status
                ELSE 'failed'::campaign_recipient_status
              END AS next_status
            FROM campaign_recipients
            WHERE campaign_id = $2 AND status = 'pending'
          )
          UPDATE campaign_recipients cr
          SET
            status = randomized_recipients.next_status,
            sent_at = CASE
              WHEN randomized_recipients.next_status = 'sent' THEN $1::timestamptz
              ELSE NULL
            END
          FROM randomized_recipients
          WHERE cr.campaign_id = randomized_recipients.campaign_id
            AND cr.recipient_id = randomized_recipients.recipient_id
        `,
        [sentAt, campaignId]
      );

      await client.query(
        `
          UPDATE campaigns
          SET status = 'sent', updated_at = NOW()
          WHERE id = $1 AND created_by = $2 AND status != 'sent'
        `,
        [campaignId, userId]
      );

      const details = await getCampaignDetailsFromClient(client, campaignId, userId);
      await client.query("COMMIT");
      return details;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getStats(campaignId: string, userId: string) {
    const campaign = await pool.query(
      "SELECT id FROM campaigns WHERE id = $1 AND created_by = $2",
      [campaignId, userId]
    );

    if (!campaign.rowCount) {
      return null;
    }

    const statsResult = await pool.query<StatsRow>(
      `
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status = 'sent')::int AS sent,
          COUNT(*) FILTER (WHERE status = 'failed')::int AS failed,
          COUNT(*) FILTER (WHERE opened_at IS NOT NULL)::int AS opened,
          CASE
            WHEN COUNT(*) FILTER (WHERE status = 'sent') = 0 THEN 0
            ELSE ROUND(
              (
                COUNT(*) FILTER (WHERE opened_at IS NOT NULL)::numeric /
                COUNT(*) FILTER (WHERE status = 'sent')::numeric
              ) * 100,
              2
            )
          END AS open_rate,
          CASE
            WHEN COUNT(*) = 0 THEN 0
            ELSE ROUND(
              (
                COUNT(*) FILTER (WHERE status = 'sent')::numeric /
                COUNT(*)::numeric
              ) * 100,
              2
            )
          END AS send_rate
        FROM campaign_recipients
        WHERE campaign_id = $1
      `,
      [campaignId]
    );

    return mapStats(statsResult.rows[0]);
  }
}
