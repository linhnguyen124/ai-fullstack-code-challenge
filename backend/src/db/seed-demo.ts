import bcrypt from "bcryptjs";
import { pool } from "./pool";

const DEMO_USER = {
  email: "marketer@example.com",
  name: "Marketing Owner",
  password: "password123"
};

async function seedDemoData() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const userResult = await client.query<{ id: string }>(
      `
        INSERT INTO users (email, name, password_hash)
        VALUES ($1, $2, $3)
        ON CONFLICT (email)
        DO UPDATE SET
          name = EXCLUDED.name,
          password_hash = EXCLUDED.password_hash
        RETURNING id
      `,
      [DEMO_USER.email, DEMO_USER.name, passwordHash]
    );

    const userId = userResult.rows[0].id;

    const seededCampaignNames = [
      "Spring Launch",
      "VIP Follow-up",
      "Win-back Campaign",
      "Product Teaser Draft",
      "Audience Re-Engagement Draft",
      "Seasonal Preview Draft",
      "Weekend Promo Scheduled",
      "Loyalty Rewards Scheduled"
    ];

    await client.query(
      `
        DELETE FROM campaigns
        WHERE created_by = $1
          AND name = ANY($2::text[])
      `,
      [userId, seededCampaignNames]
    );

    const recipientsPayload = JSON.stringify([
      { email: "alice@example.com", name: "Alice" },
      { email: "bob@example.com", name: "Bob" },
      { email: "carol@example.com", name: "Carol" },
      { email: "david@example.com", name: "David" }
    ]);

    await client.query(
      `
        INSERT INTO recipients (email, name)
        SELECT email, name
        FROM json_to_recordset($1::json) AS input_rows(email text, name text)
        ON CONFLICT (email)
        DO UPDATE SET name = EXCLUDED.name
      `,
      [recipientsPayload]
    );

    const scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const sentAt = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const openedAt = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    const draftCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, created_by)
        VALUES ($1, $2, $3, 'draft', $4)
        RETURNING id
      `,
      [
        "Spring Launch",
        "Fresh offers for April",
        "Welcome to the spring campaign demo. This draft is ready for editing or scheduling.",
        userId
      ]
    );

    const secondDraftCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, created_by)
        VALUES ($1, $2, $3, 'draft', $4)
        RETURNING id
      `,
      [
        "Product Teaser Draft",
        "A first look at what is coming next",
        "This draft gives reviewers another editable campaign to update, schedule, or delete during the walkthrough.",
        userId
      ]
    );

    const thirdDraftCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, created_by)
        VALUES ($1, $2, $3, 'draft', $4)
        RETURNING id
      `,
      [
        "Audience Re-Engagement Draft",
        "Come back and see what is new",
        "This draft is seeded so reviewers have multiple draft campaigns available for action testing.",
        userId
      ]
    );

    const fourthDraftCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, created_by)
        VALUES ($1, $2, $3, 'draft', $4)
        RETURNING id
      `,
      [
        "Seasonal Preview Draft",
        "A preview of the next seasonal campaign",
        "This additional draft is seeded to make pagination and draft-state review easier during the demo.",
        userId
      ]
    );

    const scheduledCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, scheduled_at, created_by)
        VALUES ($1, $2, $3, 'scheduled', $4, $5)
        RETURNING id
      `,
      [
        "VIP Follow-up",
        "Exclusive access for VIP members",
        "This scheduled campaign shows pending recipients and a future scheduled time.",
        scheduledAt,
        userId
      ]
    );

    const secondScheduledAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const thirdScheduledAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

    const secondScheduledCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, scheduled_at, created_by)
        VALUES ($1, $2, $3, 'scheduled', $4, $5)
        RETURNING id
      `,
      [
        "Weekend Promo Scheduled",
        "Special weekend offer for active customers",
        "This scheduled campaign gives reviewers a second future send to inspect or send immediately.",
        secondScheduledAt,
        userId
      ]
    );

    const thirdScheduledCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, scheduled_at, created_by)
        VALUES ($1, $2, $3, 'scheduled', $4, $5)
        RETURNING id
      `,
      [
        "Loyalty Rewards Scheduled",
        "Rewards are ready for your best customers",
        "This scheduled campaign provides one more ready-to-send example with pending recipients.",
        thirdScheduledAt,
        userId
      ]
    );

    const sentCampaign = await client.query<{ id: string }>(
      `
        INSERT INTO campaigns (name, subject, body, status, scheduled_at, created_by)
        VALUES ($1, $2, $3, 'sent', $4, $5)
        RETURNING id
      `,
      [
        "Win-back Campaign",
        "We would love to have you back",
        "This sent campaign includes both successful and failed deliveries for demo stats.",
        sentAt,
        userId
      ]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
        SELECT $1, id, 'pending'
        FROM recipients
        WHERE email = ANY($2::text[])
      `,
      [draftCampaign.rows[0].id, ["alice@example.com", "bob@example.com"]]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
        SELECT $1, id, 'pending'
        FROM recipients
        WHERE email = ANY($2::text[])
      `,
      [secondDraftCampaign.rows[0].id, ["carol@example.com", "david@example.com"]]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
        SELECT $1, id, 'pending'
        FROM recipients
        WHERE email = ANY($2::text[])
      `,
      [thirdDraftCampaign.rows[0].id, ["alice@example.com", "carol@example.com"]]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
        SELECT $1, id, 'pending'
        FROM recipients
        WHERE email = ANY($2::text[])
      `,
      [fourthDraftCampaign.rows[0].id, ["bob@example.com", "david@example.com"]]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
        SELECT $1, id, 'pending'
        FROM recipients
        WHERE email = ANY($2::text[])
      `,
      [scheduledCampaign.rows[0].id, ["carol@example.com", "david@example.com"]]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
        SELECT $1, id, 'pending'
        FROM recipients
        WHERE email = ANY($2::text[])
      `,
      [secondScheduledCampaign.rows[0].id, ["alice@example.com", "david@example.com"]]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status)
        SELECT $1, id, 'pending'
        FROM recipients
        WHERE email = ANY($2::text[])
      `,
      [thirdScheduledCampaign.rows[0].id, ["bob@example.com", "carol@example.com"]]
    );

    await client.query(
      `
        INSERT INTO campaign_recipients (campaign_id, recipient_id, status, sent_at, opened_at)
        SELECT
          $1,
          id,
          CASE
            WHEN email = 'david@example.com' THEN 'failed'::campaign_recipient_status
            ELSE 'sent'::campaign_recipient_status
          END,
          CASE
            WHEN email = 'david@example.com' THEN NULL
            ELSE $2::timestamptz
          END,
          CASE
            WHEN email = 'alice@example.com' THEN $3::timestamptz
            ELSE NULL
          END
        FROM recipients
        WHERE email = ANY($4::text[])
      `,
      [sentCampaign.rows[0].id, sentAt, openedAt, ["alice@example.com", "david@example.com"]]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

void seedDemoData()
  .then(() => {
    // eslint-disable-next-line no-console
    console.log("Demo seed complete");
  })
  .catch((error) => {
    // eslint-disable-next-line no-console
    console.error("Demo seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
