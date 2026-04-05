export interface UserProgress {
  user: {
    id: string;
    email: string;
    plan_tier: "free" | "premium" | "team" | "enterprise";
    display_name: string | null;
    avatar_url: string | null;
  };
  totalXP: number;
  streak: StreakState;
  progress: TrackProgress[];
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  shieldsRemaining: number;
  atRisk: boolean;
}

export interface TrackProgress {
  track: string;
  level: string;
  type: string;
  completed: number;
  total: number;
}

export interface ContentItem {
  id: string;
  slug: string;
  type: "lesson" | "problem" | "case_study" | "quiz_question" | "exercise";
  track: "system_design" | "ml_system_design" | "genai";
  level: "beginner" | "intermediate" | "advanced" | "expert";
  title: string;
  concept_tags: string[];
  estimated_minutes: number;
  xp_reward: number;
  content_body: string | null;
}

export interface DailyPlan {
  user_id: string;
  date: string;
  concept: ContentItem | null;
  architecture_breakdown: ContentItem | null;
  system_design_problem: ContentItem | null;
  quiz_questions: ContentItem[];
  total_estimated_minutes: number;
  total_xp_available: number;
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  xp: number;
  rank: number;
  avatarUrl: string | null;
}

export interface EvaluationRubric {
  requirements_clarification: number;
  scale_estimation: number;
  data_model: number;
  system_components: number;
  bottleneck_identification: number;
  tradeoff_analysis: number;
}

export interface EvaluationResult {
  overall_score: number;
  readiness_signal: "developing" | "approaching" | "interview_ready";
  rubric_scores: EvaluationRubric;
  rubric_feedback: Record<keyof EvaluationRubric, { strength: string; gap: string; action: string }>;
  strong_elements: string[];
  missing_components: string[];
  study_recommendations: { topic: string; reason: string }[];
  summary: string;
}
