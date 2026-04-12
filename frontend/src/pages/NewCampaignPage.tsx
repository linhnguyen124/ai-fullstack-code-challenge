import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type KeyboardEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ErrorBanner, LoadingCard } from "../components";
import { useAuth } from "../hooks";
import { api, ApiError, parseRecipientEmails } from "../lib";
import { useAppDispatch } from "../store/hooks";
import { addToast } from "../store/slices";
import type { CampaignFormErrors } from "../types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type CampaignFormValues = {
  name: string;
  subject: string;
  body: string;
  recipientEmails: string;
};

export function NewCampaignPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { token } = useAuth();
  const dispatch = useAppDispatch();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [recipientEmails, setRecipientEmails] = useState("");
  const [fieldErrors, setFieldErrors] = useState<CampaignFormErrors>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [hasInitializedForm, setHasInitializedForm] = useState(false);

  const campaignQuery = useQuery({
    queryKey: ["campaign-edit", id, token],
    queryFn: () => api.getCampaign(token!, id!),
    enabled: Boolean(token && id),
    staleTime: 30_000
  });

  useEffect(() => {
    if (!isEditMode || !campaignQuery.data || hasInitializedForm) {
      return;
    }

    setName(campaignQuery.data.name);
    setSubject(campaignQuery.data.subject);
    setBody(campaignQuery.data.body);
    setRecipientEmails(campaignQuery.data.recipients.map((recipient) => recipient.email).join("\n"));
    setHasInitializedForm(true);
  }, [campaignQuery.data, hasInitializedForm, isEditMode]);

  function validateForm(values?: Partial<CampaignFormValues>): CampaignFormErrors {
    const nextValues: CampaignFormValues = {
      name,
      subject,
      body,
      recipientEmails,
      ...values
    };
    const nextErrors: CampaignFormErrors = {};

    if (!nextValues.name.trim()) {
      nextErrors.name = "Campaign name is required.";
    }

    if (!nextValues.subject.trim()) {
      nextErrors.subject = "Subject is required.";
    }

    if (!nextValues.body.trim()) {
      nextErrors.body = "Body is required.";
    }

    if (!nextValues.recipientEmails.trim()) {
      nextErrors.recipientEmails = "At least one recipient email is required.";
    } else {
      const parsedRecipients = parseRecipientEmails(nextValues.recipientEmails);

      if (!parsedRecipients.length) {
        nextErrors.recipientEmails = "Add at least one recipient email.";
      } else if (parsedRecipients.some((recipient) => !EMAIL_PATTERN.test(recipient.email))) {
        nextErrors.recipientEmails =
          "Enter valid email addresses separated by commas, semicolons, or new lines.";
      }
    }

    return nextErrors;
  }

  function refreshFieldErrors(values?: Partial<CampaignFormValues>) {
    setFieldErrors(validateForm(values));
  }

  function handleTextInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
    }
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name,
        subject,
        body,
        recipients: parseRecipientEmails(recipientEmails)
      };

      if (isEditMode) {
        return api.updateCampaign(token!, id!, payload);
      }

      return api.createCampaign(token!, payload);
    },
    onSuccess: async (campaign) => {
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      await queryClient.invalidateQueries({ queryKey: ["campaign", campaign.id, token] });
      dispatch(
        addToast({
          message: isEditMode ? "Campaign updated" : "Campaign created",
          tone: "success"
        })
      );
      navigate(`/campaigns/${campaign.id}`);
    },
    onError: (error) => {
      dispatch(
        addToast({
          message:
            error instanceof ApiError
              ? error.message
              : isEditMode
                ? "Could not update campaign."
                : "Could not create campaign.",
          tone: "error"
        })
      );
    }
  });

  if (isEditMode && campaignQuery.isLoading) {
    return (
      <section className="page-section">
        <LoadingCard />
      </section>
    );
  }

  if (isEditMode && (campaignQuery.isError || !campaignQuery.data)) {
    return (
      <section className="page-section">
        <ErrorBanner message="Campaign details could not be loaded for editing." />
      </section>
    );
  }

  if (isEditMode && campaignQuery.data?.status !== "draft") {
    return (
      <section className="page-section">
        <ErrorBanner message="Only draft campaigns can be edited." />
        <div>
          <Link className="ghost-button" to={`/campaigns/${id}`}>
            Back to campaign
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="section-header">
        <div>
          <p className="eyebrow">{isEditMode ? "Draft Editor" : "Draft Builder"}</p>
          <h2>{isEditMode ? "Edit Campaign" : "Create a new campaign"}</h2>
        </div>
      </div>

      <form
        className="card form-card wide"
        onSubmit={(event) => {
          event.preventDefault();
          setHasSubmitted(true);
          const nextErrors = validateForm();
          setFieldErrors(nextErrors);

          if (Object.keys(nextErrors).length > 0) {
            return;
          }

          saveMutation.mutate();
        }}
        noValidate
      >
        <div className="two-column-grid">
          <div className="form-field">
            <label>
              <span className="field-label">
                Campaign name <span className="required-mark">*</span>
              </span>
              <input
                aria-describedby={fieldErrors.name ? "campaign-name-error" : undefined}
                aria-invalid={Boolean(fieldErrors.name)}
                className={fieldErrors.name ? "input-error" : undefined}
                value={name}
                onKeyDown={handleTextInputKeyDown}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setName(nextValue);
                  if (hasSubmitted) {
                    refreshFieldErrors({ name: nextValue });
                  }
                }}
                required
              />
            </label>
            <div className="field-message-slot">
              {fieldErrors.name ? (
                <span className="field-error" id="campaign-name-error">
                  {fieldErrors.name}
                </span>
              ) : null}
            </div>
          </div>

          <div className="form-field">
            <label>
              <span className="field-label">
                Subject <span className="required-mark">*</span>
              </span>
              <input
                aria-describedby={fieldErrors.subject ? "campaign-subject-error" : undefined}
                aria-invalid={Boolean(fieldErrors.subject)}
                className={fieldErrors.subject ? "input-error" : undefined}
                value={subject}
                onKeyDown={handleTextInputKeyDown}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setSubject(nextValue);
                  if (hasSubmitted) {
                    refreshFieldErrors({ subject: nextValue });
                  }
                }}
                required
              />
            </label>
            <div className="field-message-slot">
              {fieldErrors.subject ? (
                <span className="field-error" id="campaign-subject-error">
                  {fieldErrors.subject}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="form-field">
          <label>
            <span className="field-label">
              Body <span className="required-mark">*</span>
            </span>
            <textarea
              aria-describedby={fieldErrors.body ? "campaign-body-error" : undefined}
              aria-invalid={Boolean(fieldErrors.body)}
              className={`text-area large${fieldErrors.body ? " input-error" : ""}`}
              value={body}
              onChange={(event) => {
                const nextValue = event.target.value;
                setBody(nextValue);
                if (hasSubmitted) {
                  refreshFieldErrors({ body: nextValue });
                }
              }}
              required
            />
          </label>
          <div className="field-message-slot">
            {fieldErrors.body ? (
              <span className="field-error" id="campaign-body-error">
                {fieldErrors.body}
              </span>
            ) : null}
          </div>
        </div>

        <div className="form-field">
          <label>
            <span className="field-label">
              Recipient emails <span className="required-mark">*</span>
            </span>
            <textarea
              aria-describedby={
                fieldErrors.recipientEmails
                  ? "recipient-emails-help recipient-emails-error"
                  : "recipient-emails-help"
              }
              aria-invalid={Boolean(fieldErrors.recipientEmails)}
              className={`text-area${fieldErrors.recipientEmails ? " input-error" : ""}`}
              placeholder="alice@example.com, bob@example.com"
              value={recipientEmails}
              onChange={(event) => {
                const nextValue = event.target.value;
                setRecipientEmails(nextValue);
                if (hasSubmitted) {
                  refreshFieldErrors({ recipientEmails: nextValue });
                }
              }}
              required
            />
          </label>
          <div className="field-message-slot">
            <span className="helper-text" id="recipient-emails-help">
              Separate emails with commas, semicolons, or new lines. Recipient names are generated
              from the email prefix.
            </span>
            {fieldErrors.recipientEmails ? (
              <span className="field-error" id="recipient-emails-error">
                {fieldErrors.recipientEmails}
              </span>
            ) : null}
          </div>
        </div>

        <div className="action-row">
          <button className="primary-button" disabled={saveMutation.isPending} type="submit">
            {saveMutation.isPending
              ? isEditMode
                ? "Saving..."
                : "Creating..."
              : isEditMode
                ? "Save changes"
                : "Create campaign"}
          </button>
          <Link className="ghost-button" to={isEditMode ? `/campaigns/${id}` : "/campaigns"}>
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
