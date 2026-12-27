"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Sun, Moon, LogIn, LogOut } from "lucide-react";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState<"noir" | "ivory">("noir");

  useEffect(() => {
    const saved =
      (localStorage.getItem("fashion-theme") as "noir" | "ivory") || "noir";
    setTheme(saved);
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  const toggleTheme = () => {
    const next = theme === "noir" ? "ivory" : "noir";
    setTheme(next);
    localStorage.setItem("fashion-theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 md:px-10">
          <Link href="/" className="text-lg font-bold tracking-tight">
            ATELIER<span className="text-[var(--accent)]">.AI</span>
          </Link>

          <div className="flex items-center gap-2.5">
            {user ? (
              <div className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] pl-3 pr-1.5 py-1 text-xs">
                <span className="font-medium max-w-[120px] truncate">
                  {user.full_name}
                </span>
                <button
                  onClick={logout}
                  title="Sign Out"
                  className="rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent)] transition"
              >
                <LogIn className="h-3.5 w-3.5 text-[var(--accent)]" />
                Sign In
              </Link>
            )}

            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-hover)] transition"
            >
              {theme === "noir" ? (
                <Sun className="h-3.5 w-3.5 text-[var(--accent)]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[var(--accent)]" />
              )}
              {theme === "noir" ? "Ivory" : "Noir"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="mx-auto max-w-6xl p-5 md:p-10">{children}</div>
      </main>
    </div>
  );
}