import type { FastifyInstance } from "fastify";
import { db } from "../db/pool";

// Clerk webhook payload for user.created events
interface ClerkUserCreatedEvent {
  type: "user.created";
  data: {
    id: string;
    email_addresses: { email_address: string; id: string }[];
    primary_email_address_id: string;
  };
}

export async function authRoutes(fastify: FastifyInstance) {
  // POST /auth/webhook  — Clerk webhook to sync users into our DB
  fastify.post<{ Body: ClerkUserCreatedEvent }>(
    "/auth/webhook",
    async (request, reply) => {
      const event = request.body;
      if (event.type !== "user.created") return reply.send({ ok: true });

      const primary = event.data.email_addresses.find(
        (e) => e.id === event.data.primary_email_address_id
      );
      if (!primary) return reply.status(400).send({ error: "No primary email" });

      const client = await db.connect();
      try {
        await client.query("BEGIN");

        const { rows } = await client.query(
          `INSERT INTO users (clerk_id, email)
           VALUES ($1, $2)
           ON CONFLICT (clerk_id) DO NOTHING
           RETURNING id`,
          [event.data.id, primary.email_address]
        );

        if (rows.length > 0) {
          // Create empty profile and streak rows
          await Promise.all([
            client.query(`INSERT INTO user_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [rows[0].id]),
            client.query(`INSERT INTO streaks (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, [rows[0].id]),
          ]);
        }

        await client.query("COMMIT");
        return { ok: true };
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    }
  );

  // GET /auth/me  — resolve Clerk session to our internal user
  fastify.get("/auth/me", async (request, reply) => {
    // @ts-ignore — populated by Clerk Fastify plugin
    const clerkUserId = request.auth?.userId;
    if (!clerkUserId) return reply.status(401).send({ error: "Not authenticated" });

    const { rows } = await db.query(
      `SELECT u.id, u.email, u.plan_tier, u.created_at,
              p.display_name, p.company, p.role, p.avatar_url
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.clerk_id = $1`,
      [clerkUserId]
    );

    if (rows.length === 0) return reply.status(404).send({ error: "User not found in DB" });
    return rows[0];
  });
}
