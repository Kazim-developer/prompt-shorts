export type SupportTicketCategory =
  | "TECHNICAL_ISSUE"
  | "BILLING"
  | "FEATURE_REQUEST"
  | "BUG_REPORT"
  | "GENERAL_QUESTION";

export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED";

export type SupportTicketReply = {
  id: string;
  message: string;
  createdAt: string;
  account: {
    id?: string;
    name: string | null;
    email?: string;
    role: "USER" | "ADMIN";
  };
};

export type SupportTicket = {
  id: string;
  accountId?: string;
  subject: string;
  message: string;
  category: SupportTicketCategory;
  status: SupportTicketStatus;
  createdAt: string;
  updatedAt: string;
  account?: {
    id: string;
    email: string;
    name: string | null;
  };
  replies?: SupportTicketReply[];
};

export type CreateSupportTicketInput = {
  category: SupportTicketCategory;
  subject: string;
  message: string;
};

export type CreateSupportTicketResponse = {
  message: string;
  ticket: SupportTicket;
};

export type UpdateSupportTicketStatusInput = {
  status: SupportTicketStatus;
};

export type CreateSupportTicketReplyInput = {
  message: string;
};
