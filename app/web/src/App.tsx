import { Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { Dashboard } from "./pages/Dashboard";
import { Learn } from "./pages/Learn";
import { CaseStudies } from "./pages/CaseStudies";
import { Challenges } from "./pages/Challenges";
import { AITutor } from "./pages/AITutor";
import { Leaderboard } from "./pages/Leaderboard";
import { Platform } from "./pages/Platform";
import { MLPipeline } from "./pages/MLPipeline";
import { GenAI } from "./pages/GenAI";

// AUTH BYPASSED FOR LOCAL PREVIEW — restore auth before deploying

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/:contentId" element={<Learn />} />
        <Route path="/case-studies" element={<CaseStudies />} />
        <Route path="/ml-pipeline" element={<MLPipeline />} />
        <Route path="/genai" element={<GenAI />} />
        <Route path="/challenges" element={<Challenges />} />
        <Route path="/ai-tutor" element={<AITutor />} />
        <Route path="/ai-tutor/:problemId" element={<AITutor />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/platform" element={<Platform />} />
      </Route>
    </Routes>
  );
}
