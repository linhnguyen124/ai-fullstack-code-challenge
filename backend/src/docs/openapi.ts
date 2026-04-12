export function getOpenApiDocument() {
  return {
    openapi: "3.0.3",
    info: {
      title: "Mini Campaign Manager API",
      version: "1.0.0",
      description: "REST API for the AI Full-Stack Mini Campaign Manager challenge."
    },
    servers: [
      {
        url: "/api"
      }
    ],
    tags: [
      { name: "Auth" },
      { name: "Campaigns" }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT"
        }
      },
      schemas: {
        AuthRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "marketer@example.com" },
            password: { type: "string", example: "password123" }
          }
        },
        RegisterRequest: {
          type: "object",
          required: ["email", "name", "password"],
          properties: {
            email: { type: "string", format: "email", example: "marketer@example.com" },
            name: { type: "string", example: "Marketing Owner" },
            password: { type: "string", example: "password123" }
          }
        },
        AuthResponse: {
          type: "object",
          properties: {
            token: { type: "string" },
            user: { $ref: "#/components/schemas/User" }
          }
        },
        User: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            email: { type: "string", format: "email" },
            name: { type: "string" },
            created_at: { type: "string", format: "date-time" }
          }
        },
        RecipientInput: {
          type: "object",
          required: ["email", "name"],
          properties: {
            email: { type: "string", format: "email" },
            name: { type: "string" }
          }
        },
        CampaignSummary: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string" },
            subject: { type: "string" },
            body: { type: "string" },
            status: { type: "string", enum: ["draft", "scheduled", "sent"] },
            scheduled_at: { type: "string", format: "date-time", nullable: true },
            created_by: { type: "string", format: "uuid" },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" }
          }
        },
        CampaignRecipient: {
          type: "object",
          properties: {
            email: { type: "string", format: "email" },
            name: { type: "string" },
            status: { type: "string", enum: ["pending", "sent", "failed"] },
            sent_at: { type: "string", format: "date-time", nullable: true },
            opened_at: { type: "string", format: "date-time", nullable: true }
          }
        },
        CampaignStats: {
          type: "object",
          properties: {
            total: { type: "number", example: 2 },
            sent: { type: "number", example: 1 },
            failed: { type: "number", example: 1 },
            opened: { type: "number", example: 0 },
            open_rate: { type: "number", example: 0 },
            send_rate: { type: "number", example: 50 }
          }
        },
        CampaignDetails: {
          allOf: [
            { $ref: "#/components/schemas/CampaignSummary" },
            {
              type: "object",
              properties: {
                recipients: {
                  type: "array",
                  items: { $ref: "#/components/schemas/CampaignRecipient" }
                },
                stats: { $ref: "#/components/schemas/CampaignStats" }
              }
            }
          ]
        },
        CampaignListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/CampaignSummary" }
            },
            pagination: {
              type: "object",
              properties: {
                page: { type: "number" },
                page_size: { type: "number" },
                total: { type: "number" },
                total_pages: { type: "number" }
              }
            }
          }
        },
        CreateCampaignRequest: {
          type: "object",
          required: ["name", "subject", "body", "recipients"],
          properties: {
            name: { type: "string" },
            subject: { type: "string" },
            body: { type: "string" },
            recipients: {
              type: "array",
              items: { $ref: "#/components/schemas/RecipientInput" }
            }
          }
        },
        UpdateCampaignRequest: {
          type: "object",
          properties: {
            name: { type: "string" },
            subject: { type: "string" },
            body: { type: "string" },
            recipients: {
              type: "array",
              items: { $ref: "#/components/schemas/RecipientInput" }
            }
          }
        },
        ScheduleCampaignRequest: {
          type: "object",
          required: ["scheduled_at"],
          properties: {
            scheduled_at: {
              type: "string",
              format: "date-time",
              example: "2026-12-31T12:00:00.000Z"
            }
          }
        },
        ErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string" }
          }
        },
        ValidationErrorResponse: {
          type: "object",
          properties: {
            message: { type: "string", example: "Validation failed" },
            issues: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  path: { type: "string" },
                  message: { type: "string" }
                }
              }
            }
          }
        }
      }
    },
    paths: {
      "/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Register a new user",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RegisterRequest" }
              }
            }
          },
          responses: {
            "201": {
              description: "Registered",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/AuthResponse" }
                }
              }
            },
            "400": { description: "Validation error" },
            "409": { description: "Email already registered" }
          }
        }
      },
      "/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Login and receive a JWT",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthRequest" }
              }
            }
          },
          responses: {
            "200": {
              description: "Logged in",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/AuthResponse" }
                }
              }
            },
            "400": { description: "Validation error" },
            "401": { description: "Invalid email or password" }
          }
        }
      },
      "/campaigns": {
        get: {
          tags: ["Campaigns"],
          summary: "List campaigns",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: "query",
              name: "page",
              schema: { type: "integer", default: 1, minimum: 1 }
            },
            {
              in: "query",
              name: "page_size",
              schema: { type: "integer", default: 2, minimum: 1, maximum: 50 }
            }
          ],
          responses: {
            "200": {
              description: "Campaign list",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CampaignListResponse" }
                }
              }
            },
            "401": { description: "Unauthorized" }
          }
        },
        post: {
          tags: ["Campaigns"],
          summary: "Create a campaign",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateCampaignRequest" }
              }
            }
          },
          responses: {
            "201": {
              description: "Created",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CampaignDetails" }
                }
              }
            },
            "400": {
              description: "Validation error",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ValidationErrorResponse" }
                }
              }
            },
            "401": { description: "Unauthorized" }
          }
        }
      },
      "/campaigns/{id}": {
        get: {
          tags: ["Campaigns"],
          summary: "Get campaign details",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string", format: "uuid" }
            }
          ],
          responses: {
            "200": {
              description: "Campaign details",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CampaignDetails" }
                }
              }
            },
            "401": { description: "Unauthorized" },
            "404": { description: "Not found" }
          }
        },
        patch: {
          tags: ["Campaigns"],
          summary: "Update a draft campaign",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string", format: "uuid" }
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateCampaignRequest" }
              }
            }
          },
          responses: {
            "200": {
              description: "Updated",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CampaignDetails" }
                }
              }
            },
            "400": { description: "Validation error" },
            "401": { description: "Unauthorized" },
            "404": { description: "Not found" },
            "409": { description: "Not editable outside draft state" }
          }
        },
        delete: {
          tags: ["Campaigns"],
          summary: "Delete a draft campaign",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string", format: "uuid" }
            }
          ],
          responses: {
            "204": { description: "Deleted" },
            "401": { description: "Unauthorized" },
            "404": { description: "Not found" },
            "409": { description: "Not deletable outside draft state" }
          }
        }
      },
      "/campaigns/{id}/schedule": {
        post: {
          tags: ["Campaigns"],
          summary: "Schedule a draft campaign",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string", format: "uuid" }
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ScheduleCampaignRequest" }
              }
            }
          },
          responses: {
            "200": {
              description: "Scheduled",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CampaignDetails" }
                }
              }
            },
            "400": { description: "Validation or business rule error" },
            "401": { description: "Unauthorized" },
            "404": { description: "Not found" },
            "409": { description: "Not schedulable outside draft state" }
          }
        }
      },
      "/campaigns/{id}/send": {
        post: {
          tags: ["Campaigns"],
          summary: "Simulate sending a campaign",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string", format: "uuid" }
            }
          ],
          responses: {
            "200": {
              description: "Sent",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CampaignDetails" }
                }
              }
            },
            "401": { description: "Unauthorized" },
            "404": { description: "Not found" },
            "409": { description: "Already sent" }
          }
        }
      },
      "/campaigns/{id}/stats": {
        get: {
          tags: ["Campaigns"],
          summary: "Get campaign stats",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              in: "path",
              name: "id",
              required: true,
              schema: { type: "string", format: "uuid" }
            }
          ],
          responses: {
            "200": {
              description: "Stats",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CampaignStats" }
                }
              }
            },
            "401": { description: "Unauthorized" },
            "404": { description: "Not found" }
          }
        }
      }
    }
  };
}

export function getSwaggerHtml(specUrl: string) {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Mini Campaign Manager API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
    <style>
      body { margin: 0; background: #f6f8fb; }
      .topbar { display: none; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: "${specUrl}",
        dom_id: "#swagger-ui",
        deepLinking: true,
        persistAuthorization: true
      });
    </script>
  </body>
</html>`;
}
