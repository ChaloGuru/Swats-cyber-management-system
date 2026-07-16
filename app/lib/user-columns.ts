import { users } from "@/db/schema";

// Never spread a raw users row into a response -- password_hash rides along
// with .returning()/.select() by default. Every route that returns a user
// object to the client must select through this explicitly.
export const SAFE_USER_COLUMNS = {
  id: users.id,
  name: users.name,
  email: users.email,
  phone: users.phone,
  role: users.role,
  status: users.status,
  mustResetPassword: users.mustResetPassword,
  avatarUrl: users.avatarUrl,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
};
