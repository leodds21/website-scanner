"use client";

import { useEffect, useRef } from "react";
import { AppHeader, Brand, ErrorNote, PageContainer } from "./Chrome";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { PrivacyPolicyDialog } from "./PrivacyPolicyDialog";
import { ScanDial } from "./ScanDial";
import { ScanPlan } from "./ScanPlan";
import { useLanguage } from "@/app/i18n/LanguageContext";
import { translateAnalysisError } from "@/app/i18n/translate";
import type { AnalyzeError } from "@/lib/analyzeError";
import type { StepKey } from "@/lib/scanSteps";

// On phones the form and plan are stacked, so either can be off screen.
function revealIfHidden(element: HTMLElement | null, block: ScrollLogicalPosition) {
  if (!element) return;
  const { top, bottom } = element.getBoundingClientRect();
  if (top >= 0 && bottom <= window.innerHeight) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ block, behavior: reduceMotion ? "auto" : "smooth" });
}

export function HomeScreen({
  url,
  onUrlChange,
  onSubmit,
  error,
  analyzing,
  completedSteps,
  focusRun = false,
}: {
  url: string;
  onUrlChange: (value: string) => void;
  onSubmit: (event: React.FormEvent) => void;
  error: AnalyzeError | null;
  analyzing: boolean;
  completedSteps: StepKey[];
  focusRun?: boolean;
}) {
  const { t } = useLanguage();
  const planRef = useRef<HTMLElement>(null);
  const noteRef = useRef<HTMLDivElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);

  // The address was typed on the portfolio: one press runs it.
  useEffect(() => {
    if (focusRun) runRef.current?.focus({ preventScroll: true });
  }, [focusRun]);

  useEffect(() => {
    if (analyzing) revealIfHidden(planRef.current, "start");
  }, [analyzing]);
  useEffect(() => {
    if (error) revealIfHidden(noteRef.current, "center");
  }, [error]);

  return (
    <div className="home-stage flex min-h-dvh flex-col">
      <AppHeader className="border-transparent!">
        <Brand />
        <LanguageSwitcher disabled={analyzing} />
      </AppHeader>

      <PageContainer as="main" className="flex-1 pb-10 sm:pb-14">
        <div className="overflow-hidden rounded-3xl border border-[var(--color-line)] bg-linear-to-b from-[var(--color-surface)] to-[#080c14] shadow-[inset_0_1px_0_rgb(160_190_255/0.08)]">
          <div className="grid items-center gap-10 px-6 py-10 sm:px-12 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-14">
            <section className="flex min-w-0 flex-col gap-6">
              <h1 className="text-[40px] leading-[1.02] font-medium tracking-[-0.04em] sm:text-[62px]">{t.homeHeadline}</h1>
              <p className="max-w-[500px] text-[17px] leading-relaxed text-[var(--color-muted)]">{t.homeIntro}</p>

              <form onSubmit={onSubmit} className="flex flex-col gap-2">
                <label htmlFor="analyze-url" className="sr-only">
                  {t.analyzeLabel}
                </label>
                <div className="flex flex-col gap-2 rounded-3xl border border-[var(--color-line-strong)] bg-[var(--color-field)] p-1.5 focus-within:border-[var(--color-link)] focus-within:ring-2 focus-within:ring-[var(--color-link)]/40 sm:flex-row sm:items-center sm:rounded-full">
                  <input
                    id="analyze-url"
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    spellCheck={false}
                    disabled={analyzing}
                    placeholder={t.urlPlaceholder}
                    value={url}
                    onChange={(event) => onUrlChange(event.target.value)}
                    className="min-h-12 min-w-0 flex-1 bg-transparent px-4 font-mono text-base text-[var(--color-text)] outline-none placeholder:text-[var(--color-subtle)] disabled:opacity-60"
                  />
                  <button
                    ref={runRef}
                    type="submit"
                    disabled={analyzing || !url.trim()}
                    className="min-h-12 rounded-full bg-[var(--color-accent)] px-7 font-heading text-[16px] font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--color-accent)]/40 disabled:text-white/70"
                  >
                    {analyzing ? t.runningButton : t.runButton}
                  </button>
                </div>
              </form>

              {error && (
                <div ref={noteRef}>
                  {error.code === "not-cached" ? (
                    // An older ?url= link isn't an error, so a neutral note.
                    <p role="status" className="rounded-lg border border-[var(--color-line)] px-4 py-3 text-sm leading-relaxed text-[var(--color-muted)]">
                      {translateAnalysisError(t, error)}
                    </p>
                  ) : (
                    <ErrorNote>{translateAnalysisError(t, error)}</ErrorNote>
                  )}
                </div>
              )}

              {/* A div: the privacy link's <dialog> can't live inside a <p>. */}
              <div className="text-[13px] leading-relaxed text-[var(--color-subtle)]">
                {t.privacyNote} <PrivacyPolicyDialog />
              </div>
            </section>

            <ScanDial running={analyzing} completedSteps={completedSteps} />
          </div>

          <ScanPlan ref={planRef} running={analyzing} completedSteps={completedSteps} />
        </div>
      </PageContainer>
    </div>
  );
}
