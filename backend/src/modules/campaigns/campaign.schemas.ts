import { z } from "zod";

export const campaignParamsSchema = z.object({
  id: z.string().uuid()
});

export const listCampaignsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(50).default(3),
  status: z.enum(["draft", "scheduled", "sent"]).optional()
});

export const recipientSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(120)
});

function uniqueRecipients<T extends { email: string }>(items: T[]) {
  return new Set(items.map((item) => item.email.toLowerCase())).size === items.length;
}

export const createCampaignSchema = z
  .object({
    name: z.string().min(1).max(200),
    subject: z.string().min(1).max(200),
    body: z.string().min(1),
    recipients: z.array(recipientSchema).min(1)
  })
  .refine((value) => uniqueRecipients(value.recipients), {
    message: "recipient emails must be unique",
    path: ["recipients"]
  });

export const updateCampaignSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    subject: z.string().min(1).max(200).optional(),
    body: z.string().min(1).optional(),
    recipients: z.array(recipientSchema).min(1).optional()
  })
  .refine((value) => !value.recipients || uniqueRecipients(value.recipients), {
    message: "recipient emails must be unique",
    path: ["recipients"]
  });

export const scheduleCampaignSchema = z.object({
  scheduled_at: z.string().datetime({ offset: true })
});

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
export type ScheduleCampaignInput = z.infer<typeof scheduleCampaignSchema>;
export type RecipientInput = z.infer<typeof recipientSchema>;
export type ListCampaignsQuery = z.infer<typeof listCampaignsQuerySchema>;
