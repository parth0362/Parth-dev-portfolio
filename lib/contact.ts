export const inquiryTypes = [
  "Project Inquiry",
  "Professional Opportunity",
  "Collaboration",
  "General Inquiry",
] as const;

export const inquiryLimits = { name: 100, email: 254, message: 3000 } as const;
export const inquiryFields = ["name", "email", "type", "message"] as const;
export type InquiryField = (typeof inquiryFields)[number];
export type InquiryErrors = Partial<Record<InquiryField, string>>;
