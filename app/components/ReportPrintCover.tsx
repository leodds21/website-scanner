"use client";

import { LogoMark } from "./LogoMark";
import { overallLabel, overallShown } from "./ScoreSummary";
import { SEVERITY_TEXT, SeverityMark } from "./SeverityMark";
import { TickRing } from "./TickRing";
import { useLanguage } from "@/app/i18n/LanguageContext";
import type { CategoryKey } from "@/app/i18n/types";
import type { AnalyzeReport } from "@/lib/report";
import { scoreRing } from "@/lib/ring";
import { SITE_URL } from "@/lib/siteUrl";

const CATEGORY_KEYS: CategoryKey[] = ["performance", "seo", "accessibility", "security"];

/** Paper only: the first page of the saved PDF, dark like the site. */
export function ReportPrintCover({ report, checkedAt, unfinished }: { report: AnalyzeReport; checkedAt: string | null; unfinished: boolean }) {
  const { locale, t } = useLanguage();
  const { severity, noScore } = overallShown(report, unfinished);
  const ring = scoreRing(report.score);
  const reportUrl = report.id ? `${new URL(SITE_URL).host}/${locale}/report/${report.id}` : null;

  return (
    <section aria-hidden="true" className="report-cover hidden flex-col justify-between px-[18mm] pt-[20mm] pb-[16mm] print:flex">
      <div className="relative flex items-center gap-3 font-heading text-[22px] font-semibold text-[var(--color-text)]">
        <LogoMark size={30} />
        <span>
          lsdias<span className="text-[var(--color-link)]">.dev</span>{" "}
          <span className="font-mono text-sm font-normal text-[var(--color-subtle)]">/ scanner</span>
        </span>
      </div>

      <div className="relative flex flex-col gap-5">
        <p className="font-heading text-[56px] leading-[0.95] font-semibold tracking-[-0.04em] break-all text-[var(--color-text)]">{report.domain}</p>
        {checkedAt && (
          <p className="font-mono text-sm text-[var(--color-muted)]">
            {t.coverAnalyzedOn} {checkedAt}
          </p>
        )}
      </div>

      <div className="relative flex flex-col gap-8">
        <div className="flex items-center gap-10">
          <TickRing ticks={ring.ticks} segments={ring.segments} reveal={false} className="w-[78mm] shrink-0">
            <span className="font-heading text-[88px] leading-[0.85] font-semibold tracking-[-0.045em] text-[var(--color-text)]">
              {noScore ? "--" : report.score.overall}
            </span>
            <span className="mt-2 font-mono text-sm text-[var(--color-subtle)]">/100</span>
          </TickRing>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-[var(--color-muted)]">{t.overallScore}</p>
            <p className={`text-2xl font-semibold ${SEVERITY_TEXT[severity]}`}>{overallLabel(t, severity)}</p>
          </div>
        </div>

        <ul className="grid grid-cols-4 border-t border-[var(--color-line-strong)]">
          {CATEGORY_KEYS.map((key) => {
            const category = report.score[key];
            const kind = unfinished && category.severity === "pendente" ? "indisponivel" : category.severity;
            return (
              <li key={key} className="flex flex-col gap-2 border-r border-[var(--color-line)] pt-4 pr-4 pl-4 first:pl-0 last:border-r-0">
                <span className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
                  <SeverityMark kind={kind} />
                  {t.categories[key]}
                </span>
                <span className={`font-heading text-4xl font-medium ${SEVERITY_TEXT[kind]}`}>{category.score ?? "–"}</span>
              </li>
            );
          })}
        </ul>

        <div className="flex items-end justify-between gap-6 border-t border-[var(--color-line)] pt-5 font-mono text-xs text-[var(--color-subtle)]">
          {reportUrl ? (
            <span>
              {t.coverReportLink}: <span className="text-[var(--color-link)]">{reportUrl}</span>
            </span>
          ) : (
            <span />
          )}
          <span>www.lsdias.dev</span>
        </div>
      </div>
    </section>
  );
}
