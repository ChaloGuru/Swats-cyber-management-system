import { type NextAuthOptions, getServerSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isLoginLocked, recordFailedLogin, clearLoginAttempts } from "@/lib/rate-limit";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      role: "superadmin" | "admin";
      mustResetPassword: boolean;
    };
  }
  interface User {
    role: "superadmin" | "admin";
    mustResetPassword: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "superadmin" | "admin";
    mustResetPassword: boolean;
  }
}

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (!email || !password) return null;

        const key = email.toLowerCase();
        if (isLoginLocked(key)) {
          throw new Error("Too many failed attempts. Try again in a few minutes.");
        }

        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, key))
          .limit(1);

        if (!user || user.status !== "active") {
          recordFailedLogin(key);
          return null;
        }

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
          recordFailedLogin(key);
          return null;
        }
        clearLoginAttempts(key);

        await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          mustResetPassword: user.mustResetPassword,
        };
      },
    }),
  ],
  callbacks: {
    jwt: ({ token, user }) => {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.mustResetPassword = user.mustResetPassword;
      }
      return token;
    },
    session: ({ session, token }) => {
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.mustResetPassword = token.mustResetPassword;
      return session;
    },
  },
};

export function auth() {
  return getServerSession(authOptions);
}
