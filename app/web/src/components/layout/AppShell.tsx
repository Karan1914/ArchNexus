import { Link, useLocation, Outlet } from "react-router-dom";
import { BookOpen, Trophy, Brain, LayoutDashboard, Layers, Zap, Cpu, FlaskConical, Sparkles } from "lucide-react";

const mockUser = { fullName: "Preview User", emailAddresses: [{ emailAddress: "preview@architectiq.dev" }] };
import { useUserProgress } from "../../hooks/useUserProgress";

const NAV = [
  { to: "/dashboard",    label: "Home",        icon: LayoutDashboard },
  { to: "/learn",        label: "Learn",        icon: BookOpen },
  { to: "/case-studies", label: "Case Studies", icon: Layers },
  { to: "/ml-pipeline",  label: "ML Pipeline",  icon: FlaskConical },
  { to: "/genai",        label: "GenAI",        icon: Sparkles },
  { to: "/challenges",   label: "Challenges",   icon: Zap },
  { to: "/ai-tutor",     label: "AI Tutor",     icon: Brain },
  { to: "/leaderboard",  label: "Leaderboard",  icon: Trophy },
  { to: "/platform",     label: "Platform",     icon: Cpu },
];

export function AppShell() {
  const location = useLocation();
  const user = mockUser;
  const { data: progress } = useUserProgress();

  return (
    <div className="flex flex-col h-screen text-white" style={{ background: "#0a0a0f" }}>
      {/* Top Nav */}
      <header className="flex-shrink-0 flex items-center justify-between px-6" style={{ height: 56, background: "#111118", borderBottom: "1px solid #2a2a3a", position: "sticky", top: 0, zIndex: 100 }}>
        {/* Logo */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm" style={{ background: "linear-gradient(135deg, #6c5ce7, #00cec9)" }}>
            ⚡
          </div>
          <span className="text-base font-extrabold tracking-tight">
            Architect<span style={{ color: "#6c5ce7" }}>IQ</span>
          </span>
        </div>

        {/* Nav tabs */}
        <nav className="flex items-center gap-1">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = to === "/dashboard"
              ? location.pathname === "/dashboard" || location.pathname === "/"
              : location.pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all"
                style={{
                  background: active ? "rgba(108,92,231,0.15)" : "transparent",
                  color: active ? "#6c5ce7" : "#9898b0",
                  border: active ? "1px solid rgba(108,92,231,0.3)" : "1px solid transparent",
                }}
              >
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right: XP, Streak, Avatar */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium" style={{ background: "#1a1a24", border: "1px solid #3a3a50" }}>
            ⚡ <span className="font-bold" style={{ color: "#fdcb6e" }}>{(progress?.totalXP ?? 0).toLocaleString()}</span>
            <span style={{ color: "#9898b0" }}>XP</span>
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: "#e17055" }}>
            🔥 {progress?.streak?.currentStreak ?? 0}d
          </div>
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
            style={{ background: "linear-gradient(135deg, #6c5ce7, #fd79a8)" }}>
            P
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
