import { db } from "../db/pool";

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  shieldsRemaining: number;
  atRisk: boolean;  // true if no activity yet today and streak > 0
}

export async function getStreak(userId: string): Promise<StreakState> {
  const { rows } = await db.query(
    `SELECT current_streak, longest_streak, last_activity_date, shields_remaining
     FROM streaks WHERE user_id = $1`,
    [userId]
  );

  if (rows.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastActivityDate: null, shieldsRemaining: 0, atRisk: false };
  }

  const row = rows[0];
  const today = new Date().toISOString().split("T")[0];
  const atRisk =
    row.current_streak > 0 &&
    row.last_activity_date !== null &&
    row.last_activity_date.toISOString().split("T")[0] !== today;

  return {
    currentStreak: row.current_streak,
    longestStreak: row.longest_streak,
    lastActivityDate: row.last_activity_date?.toISOString().split("T")[0] ?? null,
    shieldsRemaining: row.shields_remaining,
    atRisk,
  };
}

/**
 * Consume one streak shield. Returns false if no shields left.
 */
export async function useStreakShield(userId: string): Promise<boolean> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const { rows } = await client.query(
      `SELECT shields_remaining, last_activity_date FROM streaks WHERE user_id = $1 FOR UPDATE`,
      [userId]
    );

    if (rows.length === 0 || rows[0].shields_remaining < 1) {
      await client.query("ROLLBACK");
      return false;
    }

    // Apply shield: preserve streak and set last_activity_date to yesterday
    await client.query(
      `UPDATE streaks
       SET shields_remaining = shields_remaining - 1,
           last_activity_date = CURRENT_DATE - INTERVAL '1 day',
           updated_at = NOW()
       WHERE user_id = $1`,
      [userId]
    );

    await client.query("COMMIT");
    return true;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function awardStreakShield(userId: string, count = 1): Promise<void> {
  await db.query(
    `INSERT INTO streaks (user_id, shields_remaining)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE
     SET shields_remaining = streaks.shields_remaining + $2,
         updated_at = NOW()`,
    [userId, count]
  );
}
