import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import NeonAdapter from "@auth/neon-adapter";
import { getPool } from "@/server/db";

/**
 * Google only, database sessions in an HttpOnly cookie (no tokens in the browser).
 * The config is a function so a missing DATABASE_URL does not break `next build`.
 */
export const { handlers, auth } = NextAuth(() => {
  const base = NeonAdapter(getPool());
  return {
    adapter: {
      ...base,
      // signIn() below already rejected unverified Google emails, so every created user is verified.
      // (Auth.js stores OAuth users with a null emailVerified; invitations and the admin bootstrap rely on it.)
      createUser: (user) => base.createUser!({ ...user, emailVerified: new Date() }),
      // Keep Google's access/refresh/ID tokens out of the database; only the account link is needed.
      linkAccount: (account) => base.linkAccount!({ ...account, access_token: undefined, refresh_token: undefined, id_token: undefined }),
    },
    providers: [Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET })],
    session: { strategy: "database", maxAge: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    pages: { signIn: "/sign-in", error: "/sign-in" },
    callbacks: {
      signIn({ account, profile }) {
        return account?.provider === "google" && profile?.email_verified === true;
      },
      session({ session, user }) {
        session.user.id = user.id;
        return session;
      },
    },
  };
});
