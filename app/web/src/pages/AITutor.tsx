import { useState, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import { Send, Lightbulb, ChevronRight } from "lucide-react";

const mockUser = { id: "preview-user" };
import { aiApi } from "../lib/api";
import type { EvaluationResult } from "../types";

const RUBRIC_LABELS: Record<string, string> = {
  requirements_clarification: "Requirements Clarification",
  scale_estimation: "Scale Estimation",
  data_model: "Data Model",
  system_components: "System Components",
  bottleneck_identification: "Bottleneck Identification",
  tradeoff_analysis: "Trade-off Analysis",
};

const SCORE_COLOR = (score: number) =>
  score >= 7 ? "#00b894" : score >= 4 ? "#fdcb6e" : "#e17055";

export function AITutor() {
  const { problemId } = useParams();
  const user = mockUser;

  const [answer, setAnswer] = useState("");
  const [hintLevel, setHintLevel] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const submitAnswer = useCallback(async () => {
    if (!answer.trim() || !user) return;
    setStreaming(true);
    setStreamedText("");
    setResult(null);
    setError(null);

    abortRef.current = new AbortController();

    try {
      const response = await fetch("/api/ai/ai/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.id,
          problem_id: problemId,
          problem_title: "Design a URL Shortener",
          problem_description: "Design a scalable URL shortening service like TinyURL that can handle 100M URLs and 10B redirects per month.",
          candidate_answer: answer,
          candidate_level: "intermediate",
        }),
        signal: abortRef.current.signal,
      });

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const lines = decoder.decode(value).split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = JSON.parse(line.slice(6));
          if (payload.token) {
            accumulated += payload.token;
            setStreamedText(accumulated);
          }
          if (payload.done) {
            try {
              setResult(JSON.parse(accumulated));
            } catch {
              // partial JSON on error
            }
          }
        }
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        setError(err?.message ?? "Evaluation failed. Try again.");
      }
    } finally {
      setStreaming(false);
    }
  }, [answer, user, problemId]);

  const getHint = async () => {
    if (!user || hintLevel >= 3) return;
    const next = hintLevel + 1;
    try {
      const { data } = await aiApi.post("/ai/hint", {
        user_id: user.id,
        problem_title: "Design a URL Shortener",
        problem_description: "",
        current_thinking: answer,
        hint_level: next,
      });
      setHint(data.hint);
      setHintLevel(next);
    } catch {
      setHint("Could not fetch hint. Check your connection.");
    }
  };

  return (
    <div className="flex h-full">
      {/* Problem + answer panel */}
      <div className="flex-1 flex flex-col p-8 max-w-2xl">
        {/* Problem header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-3 tracking-widest uppercase"
            style={{ background: "rgba(253,121,168,0.15)", border: "1px solid rgba(253,121,168,0.3)", color: "#fd79a8" }}>
            System Design Problem
          </div>
          <h1 className="text-xl font-extrabold tracking-tight mb-2">Design a URL Shortener</h1>
          <p className="text-sm leading-relaxed" style={{ color: "#9898b0" }}>
            Design a scalable URL shortening service like TinyURL. Handle 100M URLs and 10B redirects/month.
          </p>
          <div className="flex gap-3 mt-3">
            {["100M URLs", "10B redirects/mo", "High availability"].map((tag) => (
              <span key={tag} className="text-xs px-2 py-0.5 rounded font-mono" style={{ background: "#1a1a24", color: "#5a5a70", border: "1px solid #2a2a3a" }}>
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Hint */}
        {hint && (
          <div className="mb-4 p-4 rounded-xl text-sm"
            style={{ background: "rgba(108,92,231,0.1)", border: "1px solid rgba(108,92,231,0.3)", color: "#e8e8f0" }}>
            <span className="font-bold" style={{ color: "#6c5ce7" }}>Hint {hintLevel}/3:</span>{" "}
            <span style={{ color: "#9898b0" }}>{hint}</span>
          </div>
        )}

        <textarea
          className="flex-1 rounded-xl p-4 text-sm resize-none outline-none min-h-[260px] font-sans leading-relaxed transition-all"
          style={{
            background: "#111118",
            border: "1px solid #2a2a3a",
            color: "#e8e8f0",
            caretColor: "#6c5ce7",
          }}
          onFocus={(e) => e.currentTarget.style.border = "1px solid rgba(108,92,231,0.5)"}
          onBlur={(e) => e.currentTarget.style.border = "1px solid #2a2a3a"}
          placeholder="Write your architecture here...&#10;&#10;Start by clarifying requirements:&#10;- Read-heavy or write-heavy?&#10;- Custom domains needed?&#10;- Analytics requirements?&#10;&#10;Then estimate scale, design the data model, choose components..."
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
        />

        <div className="flex gap-3 mt-4">
          <button
            onClick={getHint}
            disabled={hintLevel >= 3}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all disabled:opacity-40"
            style={{ background: "#1a1a24", color: "#e8e8f0", border: "1px solid #2a2a3a" }}
          >
            <Lightbulb className="w-4 h-4" style={{ color: "#fdcb6e" }} />
            {hintLevel === 0 ? "Get Hint" : hintLevel < 3 ? "Another Hint" : "No More Hints"}
          </button>

          <button
            onClick={submitAnswer}
            disabled={!answer.trim() || streaming}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: "#6c5ce7", color: "#fff" }}
          >
            {streaming ? (
              <>
                <span className="w-4 h-4 border-2 rounded-full animate-spin" style={{ borderColor: "rgba(255,255,255,0.3)", borderTopColor: "#fff" }} />
                Evaluating...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Evaluate My Answer
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="mt-3 text-sm px-3 py-2 rounded-lg" style={{ background: "rgba(225,112,85,0.1)", color: "#e17055", border: "1px solid rgba(225,112,85,0.3)" }}>
            {error}
          </p>
        )}
      </div>

      {/* Feedback panel */}
      <div className="w-96 overflow-y-auto p-6" style={{ borderLeft: "1px solid #2a2a3a" }}>
        {result ? (
          <FeedbackPanel result={result} />
        ) : streaming && streamedText ? (
          <div>
            <p className="text-xs mb-3 font-semibold" style={{ color: "#5a5a70" }}>Analyzing your answer...</p>
            <pre className="text-xs leading-relaxed font-mono whitespace-pre-wrap" style={{ color: "#9898b0" }}>{streamedText}</pre>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-center">
            <div>
              <div className="text-5xl mb-4">🏗️</div>
              <p className="text-sm leading-relaxed" style={{ color: "#5a5a70" }}>
                Submit your architecture to get AI feedback across 6 dimensions
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FeedbackPanel({ result }: { result: EvaluationResult }) {
  const readiness = {
    developing:       { label: "Developing",        color: "#e17055" },
    approaching:      { label: "Approaching Ready", color: "#fdcb6e" },
    interview_ready:  { label: "Interview Ready",   color: "#00b894" },
  }[result.readiness_signal] ?? { label: result.readiness_signal, color: "#9898b0" };

  return (
    <div className="space-y-6">
      {/* Score */}
      <div className="text-center py-5 rounded-xl" style={{ background: "#111118", border: "1px solid #2a2a3a" }}>
        <div className="text-5xl font-extrabold tracking-tight mb-1">
          {result.overall_score}
          <span className="text-xl font-medium" style={{ color: "#5a5a70" }}>/60</span>
        </div>
        <div className="text-sm font-bold mb-2" style={{ color: readiness.color }}>{readiness.label}</div>
        <p className="text-xs px-4 leading-relaxed" style={{ color: "#9898b0" }}>{result.summary}</p>
      </div>

      {/* Rubric scores */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5a5a70" }}>Rubric Breakdown</h3>
        <div className="space-y-3">
          {Object.entries(result.rubric_scores).map(([key, score]) => (
            <div key={key}>
              <div className="flex justify-between text-xs mb-1.5">
                <span style={{ color: "#9898b0" }}>{RUBRIC_LABELS[key] ?? key}</span>
                <span className="font-bold font-mono" style={{ color: SCORE_COLOR(score) }}>{score}/10</span>
              </div>
              <div className="h-1.5 rounded-full" style={{ background: "#22222f" }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${score * 10}%`, background: SCORE_COLOR(score) }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Missing components */}
      {result.missing_components.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5a5a70" }}>Missing Components</h3>
          <ul className="space-y-2">
            {result.missing_components.map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-xs"
                style={{ color: "#e17055" }}>
                <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Study recommendations */}
      {result.study_recommendations.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: "#5a5a70" }}>Study Next</h3>
          <ul className="space-y-3">
            {result.study_recommendations.map((rec, i) => (
              <li key={i} className="p-3 rounded-lg text-xs"
                style={{ background: "#1a1a24", border: "1px solid #2a2a3a" }}>
                <span className="font-bold block mb-1" style={{ color: "#6c5ce7" }}>{rec.topic}</span>
                <p style={{ color: "#9898b0" }}>{rec.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
