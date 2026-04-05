import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import fastifyRedis from "@fastify/redis";
import dotenv from "dotenv";

import { authRoutes } from "./routes/auth";
import { userRoutes } from "./routes/users";
import { streakRoutes } from "./routes/streaks";
import { leaderboardRoutes } from "./routes/leaderboard";

dotenv.config();

const server = Fastify({
  logger: {
    level: process.env.NODE_ENV === "production" ? "warn" : "info",
  },
});

async function main() {
  // ── Plugins ─────────────────────────────────────────────────
  await server.register(helmet);
  await server.register(cors, {
    origin: process.env.WEB_URL ?? "http://localhost:5173",
    credentials: true,
  });
  await server.register(rateLimit, {
    max: 200,
    timeWindow: "1 minute",
  });
  await server.register(fastifyRedis, {
    url: process.env.REDIS_URL ?? "redis://localhost:6379",
  });

  // ── Routes ──────────────────────────────────────────────────
  await server.register(authRoutes);
  await server.register(userRoutes);
  await server.register(streakRoutes);
  await server.register(leaderboardRoutes);

  // ── Health check ────────────────────────────────────────────
  server.get("/health", async () => ({ status: "ok", service: "core-api" }));

  // ── Start ───────────────────────────────────────────────────
  const port = parseInt(process.env.PORT ?? "3001", 10);
  await server.listen({ port, host: "0.0.0.0" });
  server.log.info(`Core API listening on port ${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
