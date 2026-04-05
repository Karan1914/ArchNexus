import { db } from "../db/pool";

export type XPSource =
  | "quiz"
  | "lesson"
  | "case_study"
  | "ai_eval"
  | "streak_bonus"
  | "badge";

export interface XPGrant {
  userId: string;
  amount: number;
  source: XPSource;
  contentId?: string;
}

/**
 * Append an XP entry to the ledger and update the user's streak.
 * Uses a transaction so XP credit and streak update are atomic.
 */
export async function grantXP(grant: XPGrant): Promise<{ totalXP: number }> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    // 1. Append to ledger
    await client.query(
      `INSERT INTO xp_ledger (user_id, amount, source, content_id)
       VALUES ($1, $2, $3, $4)`,
      [grant.userId, grant.amount, grant.source, grant.contentId ?? null]
    );

    // 2. Update streak if this is real activity (not an admin grant)
    if (grant.source !== "badge") {
      await client.query(
        `INSERT INTO streaks (user_id, current_streak, longest_streak, last_activity_date)
         VALUES ($1, 1, 1, CURRENT_DATE)
         ON CONFLICT (user_id) DO UPDATE SET
           current_streak = CASE
             WHEN streaks.last_activity_date = CURRENT_DATE THEN streaks.current_streak
             WHEN streaks.last_activity_date = CURRENT_DATE - INTERVAL '1 day' THEN streaks.current_streak + 1
             ELSE 1
           END,
           longest_streak = GREATEST(
             streaks.longest_streak,
             CASE
               WHEN streaks.last_activity_date = CURRENT_DATE THEN streaks.current_streak
               WHEN streaks.last_activity_date = CURRENT_DATE - INTERVAL '1 day' THEN streaks.current_streak + 1
               ELSE 1
             END
           ),
           last_activity_date = CURRENT_DATE,
           updated_at = NOW()`,
        [grant.userId]
      );
    }

    // 3. Calculate total XP
    const { rows } = await client.query<{ total: string }>(
      `SELECT COALESCE(SUM(amount), 0)::text AS total FROM xp_ledger WHERE user_id = $1`,
      [grant.userId]
    );

    await client.query("COMMIT");
    return { totalXP: parseInt(rows[0].total, 10) };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function getUserXP(userId: string): Promise<number> {
  const { rows } = await db.query<{ total: string }>(
    `SELECT COALESCE(SUM(amount), 0)::text AS total FROM xp_ledger WHERE user_id = $1`,
    [userId]
  );
  return parseInt(rows[0].total, 10);
}

export async function getXPHistory(
  userId: string,
  limit = 20
): Promise<{ amount: number; source: string; createdAt: Date }[]> {
  const { rows } = await db.query(
    `SELECT amount, source, created_at FROM xp_ledger
     WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
  return rows.map((r) => ({ amount: r.amount, source: r.source, createdAt: r.created_at }));
}
