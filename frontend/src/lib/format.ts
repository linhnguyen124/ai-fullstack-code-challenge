export function formatDateTime(value: string | null) {
  if (!value) {
    return "No schedule set";
  }

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh"
  }).format(new Date(value));
}

export function buildRecipientName(email: string) {
  const localPart = email.split("@")[0] ?? email;
  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function parseRecipientEmails(rawValue: string) {
  const emails = rawValue
    .split(/[\n,;]/)
    .map((value) => value.trim())
    .filter(Boolean);

  return Array.from(new Set(emails)).map((email) => ({
    email,
    name: buildRecipientName(email)
  }));
}
