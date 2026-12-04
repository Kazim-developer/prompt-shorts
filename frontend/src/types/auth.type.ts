export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  provider: "CREDENTIALS" | "GOOGLE";
  emailVerifiedAt: string | null;
  role: "USER" | "ADMIN";
};
