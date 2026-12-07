"use client";

import { useEffect, useState } from "react";
import type { RingSegment, RingTick } from "@/lib/ring";

// In viewBox units; the ring scales with its container, so it stays sharp at any size.
const R_INNER = 168;
const R_OUTER = 192;
const SEGMENT_GAP_DEG = 2.6;

type Point = { x: number; y: number };
const polar = (deg: number, r: number): Point => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: Math.cos(rad) * r, y: Math.sin(rad) * r };
};

/** Angle of each tick, with a small gap where one segment meets the next. */
function tickAngles(segments: RingSegment[], total: number): number[] {
  const angles: number[] = [];
  const gap = segments.length > 1 ? SEGMENT_GAP_DEG : 0;
  for (const segment of segments) {
    const start = (segment.start / total) * 360 + gap / 2;
    const span = (segment.ticks / total) * 360 - gap;
    for (let i = 0; i < segment.ticks; i++) angles.push(start + ((i + 0.5) * span) / segment.ticks);
  }
  return angles;
}

function wedge(from: number, to: number): string {
  const a = polar(from, R_INNER - 30);
  const b = polar(from, R_OUTER + 16);
  const c = polar(to, R_OUTER + 16);
  const d = polar(to, R_INNER - 30);
  const large = to - from > 180 ? 1 : 0;
  return `M${a.x} ${a.y}L${b.x} ${b.y}A${R_OUTER + 16} ${R_OUTER + 16} 0 ${large} 1 ${c.x} ${c.y}L${d.x} ${d.y}A${R_INNER - 30} ${R_INNER - 30} 0 ${large} 0 ${a.x} ${a.y}Z`;
}

export type TickRingProps<K extends string, O extends string> = {
  ticks: RingTick<K, O>[];
  segments: RingSegment<K>[];
  // Segment in focus: its dark ticks take their owners' colors, the others recede.
  focus?: K | null;
  // One owner in focus, across segments.
  focusOwner?: O | null;
  ownerColor?: (owner: O) => string;
  // Segments still working: their dark ticks breathe.
  waiting?: ReadonlySet<K>;
  onSegmentPointer?: (segment: K | null) => void;
  // Lit ticks light in sequence once, when the ring first shows.
  reveal?: boolean;
  className?: string;
  children?: React.ReactNode;
};

export function TickRing<K extends string, O extends string>({
  ticks,
  segments,
  focus = null,
  focusOwner = null,
  ownerColor,
  waiting,
  onSegmentPointer,
  reveal = true,
  className = "",
  children,
}: TickRingProps<K, O>) {
  const [shown, setShown] = useState(!reveal);
  useEffect(() => {
    if (!reveal) return;
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, [reveal]);

  const angles = tickAngles(segments, ticks.length || 1);

  return (
    <div className={`relative aspect-square w-full ${className}`}>
      <svg aria-hidden="true" viewBox="-210 -210 420 420" className="absolute inset-0 h-full w-full overflow-visible">
        {ticks.map((tick, index) => {
          const angle = angles[index];
          const inner = polar(angle, R_INNER);
          const outer = polar(angle, R_OUTER);
          const inFocus = focus === null || focus === tick.segment;
          const owned = tick.owner !== null && ((focus !== null && focus === tick.segment) || (focusOwner !== null && focusOwner === tick.owner));
          let stroke = "var(--ring-dim)";
          let opacity = 1;
          if (shown && tick.lit > 0) {
            stroke = inFocus ? "var(--ring-lit)" : "var(--ring-lit-muted)";
            opacity = tick.lit < 1 ? 0.35 + tick.lit * 0.5 : 1;
          }
          if (owned && tick.owner && ownerColor && tick.lit < 1) {
            stroke = ownerColor(tick.owner);
            opacity = focusOwner !== null && focusOwner !== tick.owner ? 0.3 : 1;
          }
          const breathing = waiting?.has(tick.segment) && tick.lit === 0;
          return (
            <line
              key={index}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke={stroke}
              strokeOpacity={opacity}
              strokeWidth={owned ? 4.4 : 3.4}
              strokeLinecap="round"
              className={`ring-tick${breathing ? " ring-tick-wait" : ""}`}
              style={{ transitionDelay: shown && reveal ? `${index * 9}ms` : undefined, animationDelay: breathing ? `${(index % 25) * 60}ms` : undefined }}
            />
          );
        })}
        {onSegmentPointer &&
          segments.length > 1 &&
          segments.map((segment) => {
            const from = (segment.start / ticks.length) * 360;
            const to = ((segment.start + segment.ticks) / ticks.length) * 360;
            return (
              <path
                key={segment.key}
                d={wedge(from, to)}
                fill="transparent"
                className="cursor-pointer"
                onPointerEnter={() => onSegmentPointer(segment.key)}
                onPointerLeave={() => onSegmentPointer(null)}
              />
            );
          })}
      </svg>
      {children && <div className="pointer-events-none absolute inset-[21%] flex flex-col items-center justify-center text-center">{children}</div>}
    </div>
  );
}
