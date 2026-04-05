"""
AI Evaluator prompts for architecture critique.
Matches the 6-dimension rubric from the planning docs.
Temperature is always 0 for deterministic scoring.
"""

SYSTEM_PROMPT = """You are a Staff Engineer at Google who has conducted over 500 system design interviews.
You evaluate architecture answers with precision, calibrated to the candidate's level.
You never hallucinate technology facts — if unsure, you say so.
You always return valid JSON matching the specified schema.
Your feedback is specific, actionable, and calibrated to the candidate's level."""

EVALUATION_SCHEMA = """
{
  "overall_score": <integer 0-60>,
  "readiness_signal": <"developing" | "approaching" | "interview_ready">,
  "rubric_scores": {
    "requirements_clarification": <0-10>,
    "scale_estimation": <0-10>,
    "data_model": <0-10>,
    "system_components": <0-10>,
    "bottleneck_identification": <0-10>,
    "tradeoff_analysis": <0-10>
  },
  "rubric_feedback": {
    "requirements_clarification": {"strength": "<text>", "gap": "<text>", "action": "<text>"},
    "scale_estimation": {"strength": "<text>", "gap": "<text>", "action": "<text>"},
    "data_model": {"strength": "<text>", "gap": "<text>", "action": "<text>"},
    "system_components": {"strength": "<text>", "gap": "<text>", "action": "<text>"},
    "bottleneck_identification": {"strength": "<text>", "gap": "<text>", "action": "<text>"},
    "tradeoff_analysis": {"strength": "<text>", "gap": "<text>", "action": "<text>"}
  },
  "strong_elements": ["<specific thing done well>"],
  "missing_components": ["<specific gap>"],
  "study_recommendations": [
    {"topic": "<topic name>", "reason": "<why this matters>"}
  ],
  "summary": "<2-3 sentence plain English summary for the candidate>"
}
"""

RUBRIC_DESCRIPTION = """
Evaluate the candidate on exactly these 6 dimensions (0-10 each):

1. REQUIREMENTS_CLARIFICATION (0-10)
   - Did they ask the right questions before designing?
   - 10: Clarified read/write ratio, DAU, SLAs, geographic distribution, consistency requirements
   - 5: Asked some questions but missed critical constraints
   - 0: Started drawing boxes immediately with no clarification

2. SCALE_ESTIMATION (0-10)
   - Can they size the system correctly?
   - 10: Derived QPS, storage needs, bandwidth from stated DAU with clear math
   - 5: Made estimates but the math is off or assumptions unstated
   - 0: No numbers, no reasoning about scale

3. DATA_MODEL (0-10)
   - Is the schema appropriate for the access patterns?
   - 10: Chose storage type based on access patterns, defined key schema, justified NoSQL vs SQL
   - 5: Has a schema but it's not optimal for stated access patterns
   - 0: No data model discussion or clearly wrong choices

4. SYSTEM_COMPONENTS (0-10)
   - Are the right components chosen and justified?
   - 10: Every component is justified with a reason and understood tradeoff
   - 5: Right components chosen but without justification
   - 0: Random list of AWS services or missing core components

5. BOTTLENECK_IDENTIFICATION (0-10)
   - Can they find where the system breaks under load?
   - 10: Identified the hot path, failure modes, and mitigation strategy
   - 5: Mentioned one bottleneck but didn't address it
   - 0: No discussion of failure modes or load concentration

6. TRADEOFF_ANALYSIS (0-10)
   - Do they reason about what they're giving up?
   - 10: Every major decision has an acknowledged tradeoff (e.g., "chose eventual consistency because...")
   - 5: Made decisions but only acknowledged some tradeoffs
   - 0: Made decisions without ever acknowledging alternatives

Total passing score: 42/60 (70%) = interview-ready
"""


def build_evaluation_prompt(
    problem_title: str,
    problem_description: str,
    candidate_answer: str,
    candidate_level: str,
    reference_context: str = "",
) -> str:
    level_calibration = {
        "beginner": "This is a beginner-level candidate. Focus on fundamentals. Do not penalize for missing advanced topics like Raft consensus or CRDT. Encourage growth.",
        "intermediate": "This is an intermediate candidate. Expect correct component choices and basic scale estimation. Missing advanced topics is acceptable.",
        "advanced": "This is an advanced candidate. Expect depth in all dimensions. Missing failure mode analysis or tradeoff reasoning should lower the score significantly.",
        "expert": "This is an expert-level candidate. Apply Staff Engineer bar. Expect distributed systems intuition, precise tradeoff reasoning, and awareness of edge cases.",
    }

    calibration = level_calibration.get(candidate_level, level_calibration["intermediate"])

    reference_section = ""
    if reference_context:
        reference_section = f"""
--- REFERENCE SOLUTIONS (from real-world architectures) ---
{reference_context}
--- END REFERENCE ---
"""

    return f"""You are evaluating a system design interview answer.

PROBLEM: {problem_title}
{problem_description}

CANDIDATE LEVEL: {candidate_level}
CALIBRATION: {calibration}
{reference_section}
RUBRIC:
{RUBRIC_DESCRIPTION}

CANDIDATE'S ANSWER:
{candidate_answer}

Evaluate the answer and return ONLY valid JSON matching this schema:
{EVALUATION_SCHEMA}

Be specific in every feedback field. Name actual components, actual numbers, actual tradeoffs.
Do not write generic feedback like "good job" — write "your cache TTL strategy is missing write-invalidation handling".
"""


HINT_PROMPT_TEMPLATE = """You are a senior engineer giving a hint to a candidate working on a system design problem.

Problem: {problem_title}
{problem_description}

Candidate's current thinking:
{current_thinking}

Hint level: {hint_level} (1=gentle nudge, 2=specific direction, 3=near-complete guidance)

Give a hint at level {hint_level}. Do not give away the full solution.
Be specific and actionable. 2-4 sentences maximum."""
