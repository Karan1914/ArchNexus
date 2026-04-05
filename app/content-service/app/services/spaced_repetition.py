"""
SM-2 spaced repetition algorithm for daily content selection.

Each item has:
  - easiness_factor (EF): starts at 2.5, min 1.3
  - interval_days: days until next review
  - next_review_date: DATE when the item should be shown again

After a quiz attempt, update_sm2() recalculates these values
based on the quality of the response (0–5 scale).
"""

from datetime import date, timedelta
from dataclasses import dataclass


@dataclass
class SM2State:
    easiness_factor: float = 2.5
    interval_days: int = 1
    repetitions: int = 0


def update_sm2(state: SM2State, quality: int) -> tuple[SM2State, date]:
    """
    quality: 0-5 (derived from quiz score)
      5 = perfect recall
      4 = correct after hesitation
      3 = correct with difficulty
      2 = incorrect, easy to recall correct
      1 = incorrect, remembered after seeing answer
      0 = complete blackout

    Returns updated state and next review date.
    """
    if quality >= 3:
        if state.repetitions == 0:
            interval = 1
        elif state.repetitions == 1:
            interval = 6
        else:
            interval = round(state.interval_days * state.easiness_factor)

        ef = state.easiness_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
        ef = max(1.3, ef)

        new_state = SM2State(
            easiness_factor=ef,
            interval_days=interval,
            repetitions=state.repetitions + 1,
        )
    else:
        # Failed recall — reset interval
        new_state = SM2State(
            easiness_factor=max(1.3, state.easiness_factor - 0.2),
            interval_days=1,
            repetitions=0,
        )

    next_review = date.today() + timedelta(days=new_state.interval_days)
    return new_state, next_review


def score_to_quality(score: float) -> int:
    """Convert a 0-1 quiz score to SM-2 quality (0-5)."""
    if score >= 0.9:
        return 5
    elif score >= 0.75:
        return 4
    elif score >= 0.6:
        return 3
    elif score >= 0.4:
        return 2
    elif score >= 0.2:
        return 1
    return 0
