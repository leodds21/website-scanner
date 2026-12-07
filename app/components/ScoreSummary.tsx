"use client";

import { useState } from "react";
import { ToggleSummary } from "./Chrome";
import { SEVERITY_TEXT, SeverityMark } from "./SeverityMark";
import { TickRing } from "./TickRing";
import { useLanguage } from "@/app/i18n/LanguageContext";
import { translateScoreComponent } from "@/app/i18n/translate";
import type { CategoryKey, Dictionary } from "@/app/i18n/types";
import type { AnalyzeReport } from "@/lib/report";
import type { IssueSeverity } from "@/lib/issues";
import { scoreRing } from "@/lib/ring";
import type { CategoryScore, ScoreComponent, ScoreComponentKey, Severity } from "@/lib/score";

const CATEGORY_KEYS: CategoryKey[] = ["performance", "seo", "accessibility", "security"];

// Lost ticks of the category in focus, and the one measurement pointed at.
const lostTone = (focusOwner: ScoreComponentKey | null) => (owner: ScoreComponentKey) =>
  owner === focusOwner ? "var(--color-text)" : "var(--ring-lost)";

// Not a table, so it still reads at 320px.
function BreakdownLine({
  label,
  value,
  total = false,
  onPoint,
}: {
  label: string;
  value: string;
  total?: boolean;
  onPoint?: (pointing: boolean) => void;
}) {
  return (
    <div
      onPointerEnter={onPoint && (() => onPoint(true))}
      onPointerLeave={onPoint && (() => onPoint(false))}
      className={`flex items-baseline justify-between gap-3 py-1.5 ${total ? "font-semibold text-[var(--color-text)]" : "border-b border-[var(--color-line)]/70"} ${onPoint ? "hover:text-[var(--color-text)]" : ""}`}
    >
      <dt className="min-w-0">{label}</dt>
      <dd className="shrink-0 font-mono tabular-nums">{value}</dd>
    </div>
  );
}

// A single-measurement score names its source instead of showing 100 minus something.
function ScoreBreakdown({
  score,
  components,
  onPointComponent,
}: {
  score: number;
  components: ScoreComponent[];
  onPointComponent: (key: ScoreComponentKey | null) => void;
}) {
  const { t } = useLanguage();

  if (components.length === 1) {
    const [only] = components;
    const sentence =
      only.key === "google-performance"
        ? t.scoreFromGoogle(only.value)
        : only.key === "https" && only.value === 0
          ? t.securityWithoutHttps
          : `${t.scoreSingleMeasurement} ${translateScoreComponent(t, only)}.`;
    return <p className="pb-1 text-xs leading-relaxed text-[var(--color-muted)]">{sentence}</p>;
  }

  const byLoss = [...components].sort((a, b) => b.lost - a.lost);
  return (
    <div className="flex flex-col gap-1.5 pb-1 text-xs text-[var(--color-muted)]">
      <p className="leading-relaxed">{t.scoreBreakdownIntro(components.length)}</p>
      <dl className="flex flex-col">
        <BreakdownLine label={t.scoreBreakdownStart} value="100" />
        {byLoss.map((component) => (
          <BreakdownLine
            key={component.key}
            label={translateScoreComponent(t, component)}
            value={component.lost > 0 ? `−${component.lost}` : "0"}
            onPoint={component.lost > 0 ? (pointing) => onPointComponent(pointing ? component.key : null) : undefined}
          />
        ))}
        <BreakdownLine label={t.scoreBreakdownTotal} value={String(score)} total />
      </dl>
    </div>
  );
}

function Header({ onClick, pressed, children }: { onClick?: () => void; pressed?: boolean; children: React.ReactNode }) {
  const className = "flex w-full items-center justify-between gap-3 text-left";
  if (!onClick) return <div className={className}>{children}</div>;
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed} className={`${className} min-h-9 cursor-pointer`}>
      {children}
    </button>
  );
}

function CategoryRow({
  category,
  result,
  loadSeconds,
  stopped,
  focused,
  pinned,
  onFocusChange,
  onTogglePin,
  onPointComponent,
}: {
  category: CategoryKey;
  result: CategoryScore;
  loadSeconds?: number;
  // Google's measurement ended without a result: nothing is still coming.
  stopped: boolean;
  focused: boolean;
  pinned: boolean;
  onFocusChange: (focused: boolean) => void;
  onTogglePin: () => void;
  onPointComponent: (key: ScoreComponentKey | null) => void;
}) {
  const { t } = useLanguage();
  const severity = stopped && result.severity === "pendente" ? "indisponivel" : result.severity;
  // "?? unknown" covers a reason from a newer server.
  const note =
    result.severity === "pendente"
      ? stopped
        ? t.pendingFailed
        : t.pendingMeasure
      : result.score === null
        ? (t.unavailableReason[result.reason] ?? t.unavailableReason.unknown)
        : result.pending
          ? stopped
            ? t.partialMeasure
            : t.provisionalMeasure
          : result.partial
            ? t.partialMeasure
            : loadSeconds !== undefined
              ? t.loadTime(loadSeconds)
              : null;
  const onRing = result.score !== null;

  return (
    <li
      onPointerEnter={onRing ? () => onFocusChange(true) : undefined}
      onPointerLeave={onRing ? () => onFocusChange(false) : undefined}
      onFocus={onRing ? () => onFocusChange(true) : undefined}
      onBlur={onRing ? (event) => !event.currentTarget.contains(event.relatedTarget) && onFocusChange(false) : undefined}
      className={`rounded-lg px-3 py-1.5 transition-colors ${focused ? "bg-[var(--color-surface-raised)]" : ""}`}
    >
      <Header
        // A scored category pins its lost points on the ring when tapped: touch has no hover.
        {...(onRing ? { onClick: onTogglePin, pressed: pinned } : {})}
      >
        <span className="flex items-center gap-2.5 text-[15px] font-medium text-[var(--color-text)]">
          <SeverityMark kind={severity} />
          {t.categories[category]}
        </span>
        {/* A score is a number (mono); "não medido" is a word. */}
        <span className={`text-[17px] tabular-nums ${result.score === null ? "" : "font-mono"} ${SEVERITY_TEXT[severity]}`}>
          {result.score === null ? <span className="text-[13px]">{t.severity[severity]}</span> : result.score}
          {result.score !== null && <span className="sr-only"> · {t.severity[result.severity]}</span>}
        </span>
      </Header>
      {pinned && result.score !== null && (
        <p className="mt-1 pl-[18px] text-xs font-medium text-[var(--color-body)]">{t.ringPointsLost(100 - result.score)}</p>
      )}
      {note && <p className="mt-1 pl-[18px] text-xs leading-snug text-[var(--color-subtle)]">{note}</p>}
      {result.score !== null && (
        <details className="pl-[18px]">
          <ToggleSummary className="inline-flex min-h-8 text-xs">{t.scoreBreakdownToggle}</ToggleSummary>
          <ScoreBreakdown score={result.score} components={result.components} onPointComponent={onPointComponent} />
        </details>
      )}
    </li>
  );
}

/** The overall score as shown: Google's measurement that never came reads as unavailable. */
export function overallShown(report: AnalyzeReport, unfinished: boolean): { severity: Severity; noScore: boolean } {
  const pending = report.score.overallSeverity === "pendente";
  const severity = pending && unfinished ? "indisponivel" : report.score.overallSeverity;
  return { severity, noScore: pending || severity === "indisponivel" };
}

export function overallLabel(t: Dictionary, severity: Severity): string {
  if (severity === "pendente") return t.scoreLabelPending;
  if (severity === "indisponivel") return t.scoreLabelUnavailable;
  if (severity === "ok") return t.scoreLabelOk;
  return severity === "critico" ? t.scoreLabelCritical : t.scoreLabelAttention;
}

/**
 * The overall score as 100 ticks around its number: each measured category
 * owns an equal arc and lights in proportion to its score, so the lit ticks
 * are the score. Pointing at a category shows where its points went.
 */
export function ScoreSummary({ report, unfinished = false }: { report: AnalyzeReport; unfinished?: boolean }) {
  const { t } = useLanguage();
  // Hover and keyboard focus are transient; a tap (no hover on touch) pins a category.
  const [hover, setHover] = useState<{ category: CategoryKey; owner: ScoreComponentKey | null } | null>(null);
  const [pinned, setPinned] = useState<CategoryKey | null>(null);
  const togglePin = (key: CategoryKey) => setPinned((current) => (current === key ? null : key));
  const focus = hover?.category ?? pinned;
  const focusOwner = hover?.owner ?? null;

  const measuredScores = CATEGORY_KEYS.map((key) => report.score[key].score).filter((score): score is number => score !== null);
  const measured = measuredScores.length;

  const counts: Record<IssueSeverity, number> = { critico: 0, atencao: 0, sugestao: 0 };
  for (const issue of report.issues) counts[issue.severity]++;
  const summary = t.issueSummary(counts);

  const { overall } = report.score;
  // A report where nothing could be measured, or whose Google measurement never came, has no overall score.
  const { severity: overallSeverity, noScore } = overallShown(report, unfinished);
  const label = overallLabel(t, overallSeverity);
  const ring = scoreRing(report.score);
  const focusedScore = focus === null ? null : report.score[focus].score;

  return (
    <aside
      aria-label={t.overallScore}
      className="@container flex flex-col gap-4 rounded-2xl border border-[var(--color-line)] bg-[var(--color-surface)] p-5 sm:p-6 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:overscroll-contain print:max-h-none print:gap-3 print:overflow-visible print:rounded-lg print:break-inside-avoid print:p-4"
    >
      <TickRing
        ticks={ring.ticks}
        segments={ring.segments}
        focus={focus}
        focusOwner={focusOwner}
        ownerColor={lostTone(focusOwner)}
        onSegmentPointer={(key) => setHover(key ? { category: key, owner: null } : null)}
        onSegmentSelect={togglePin}
        className="mx-auto max-w-[280px] print:max-w-[56mm]"
      >
        {focus !== null && focusedScore !== null ? (
          <>
            <span className="font-heading text-[clamp(56px,16cqw,76px)] leading-[0.9] font-semibold tracking-[-0.04em] text-[var(--color-text)] tabular-nums">
              {focusedScore}
            </span>
            <span className="mt-2 text-[13px] text-[var(--color-muted)]">{t.categories[focus]}</span>
            <span className="text-[13px] text-[var(--color-subtle)]">{t.ringPointsLost(100 - focusedScore)}</span>
          </>
        ) : (
          <>
            <span
              className={`font-heading text-[clamp(64px,19cqw,92px)] leading-[0.9] font-semibold tracking-[-0.045em] tabular-nums ${noScore ? "text-[var(--color-line-strong)]" : "text-[var(--color-text)]"}`}
            >
              {noScore ? <span aria-hidden="true">--</span> : overall}
            </span>
            <span className="mt-2 font-mono text-xs text-[var(--color-subtle)]">/100</span>
            <span className={`mt-2 text-[15px] font-semibold print:mt-1 print:text-[11px] ${SEVERITY_TEXT[overallSeverity]}`}>{label}</span>
          </>
        )}
      </TickRing>

      <div className="flex flex-col gap-1.5 text-center">
        {summary.length > 0 && (
          <p className="text-[13px] text-[var(--color-muted)]">
            {summary.map((part, index) => (
              <span key={part} className="whitespace-nowrap">
                {index > 0 && " · "}
                {part}
              </span>
            ))}
          </p>
        )}
        {!noScore && measured < CATEGORY_KEYS.length && (
          <p className="text-xs leading-snug text-[var(--color-subtle)]">{t.coverageNote(measured)}</p>
        )}
        {!noScore && measured > 1 && <p className="text-xs text-[var(--color-subtle)] print:hidden">{t.ringHint}</p>}
      </div>

      {/* Two columns when the panel is wide (full-width on tablets), one in the desktop sidebar. */}
      <ul className="grid border-t border-[var(--color-line)] pt-2 @[34rem]:grid-cols-2 @[34rem]:gap-x-4">
        {CATEGORY_KEYS.map((key) => (
          <CategoryRow
            key={key}
            category={key}
            result={report.score[key]}
            loadSeconds={key === "performance" ? report.loadSeconds : undefined}
            stopped={unfinished}
            focused={focus === key}
            pinned={pinned === key}
            onFocusChange={(on) => setHover(on ? { category: key, owner: null } : null)}
            onTogglePin={() => togglePin(key)}
            onPointComponent={(component) => setHover({ category: key, owner: component })}
          />
        ))}
      </ul>

      <details>
        <ToggleSummary className="flex min-h-11 text-[13px]">{t.scoreExplanationToggle}</ToggleSummary>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-muted)]">{t.scoreExplanation}</p>
        {!noScore && measured > 1 && (
          <p className="mt-2 font-mono text-xs text-[var(--color-body)]">
            {t.overallArithmetic(measuredScores, measuredScores.reduce((sum, score) => sum + score, 0) / measured, overall)}
          </p>
        )}
      </details>
    </aside>
  );
}
