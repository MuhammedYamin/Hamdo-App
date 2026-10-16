export const QA_GREEN = "#2E7D32";

/** Status pill colors — pastel bg + darker text. */
export const QA_STATUS_COLORS = {
  OPEN: { bg: "#FEF3C7", fg: "#92400E", label: "Open" },
  CLAIMED: { bg: "#DBEAFE", fg: "#1E40AF", label: "In progress" },
  ANSWERED: { bg: "#ECFDF5", fg: "#047857", label: "Answered" },
  CLOSED: { bg: "#F3F4F6", fg: "#6B7280", label: "Closed" },
} as const;
