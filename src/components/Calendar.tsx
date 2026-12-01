"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MONTHS, dayKey, humanDateLong, monthGrid, shiftDay } from "@/lib/core";

export type DayMark = "full" | "part" | undefined;

const WEEK = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const parse = (day: string) => {
  const [y, m] = day.split("-").map(Number);
  return { y, m: m - 1 };
};

/**
 * Месяц с отметками занятых дней. Один и тот же календарь стоит
 * в форме заявки (выбор даты) и в админке (расписание).
 */
export function Calendar({
  label,
  value,
  onSelect,
  today,
  min,
  mark,
}: {
  label: string;
  value: string;
  onSelect: (day: string) => void;
  /** Пусто, пока страница не узнала сегодняшнюю дату */
  today: string;
  /** Дни раньше этого выбрать нельзя */
  min?: string;
  mark?: (day: string) => DayMark;
}) {
  const [view, setView] = useState<{ y: number; m: number } | null>(null);
  const [dir, setDir] = useState(1);
  const grid = useRef<HTMLDivElement>(null);
  const focusAfter = useRef<string | null>(null);

  const base = view ?? (value || today ? parse(value || today) : null);
  const key = base ? `${base.y}-${base.m}` : "";

  // После смены месяца с клавиатуры фокус переходит на нужный день.
  useEffect(() => {
    if (!focusAfter.current) return;
    grid.current?.querySelector<HTMLElement>(`[data-day="${focusAfter.current}"]`)?.focus();
    focusAfter.current = null;
  }, [key]);

  if (!base) return <div className="cal cal--empty" aria-hidden="true" />;

  const { y, m } = base;
  const cells = monthGrid(y, m);
  const first = dayKey(y, m, 1);
  const canGoBack = !min || first > min;

  const go = (delta: number) => {
    const next = new Date(y, m + delta, 1);
    setDir(delta);
    setView({ y: next.getFullYear(), m: next.getMonth() });
  };

  const enabled = cells.filter((d): d is string => Boolean(d) && (!min || d! >= min));
  const tabStop = enabled.includes(value) ? value : enabled.includes(today) ? today : enabled[0];

  const onKey = (e: React.KeyboardEvent) => {
    const from = (e.target as HTMLElement).dataset.day;
    if (!from) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const target = shiftDay(from, step);
    if (min && target < min) return;
    const t = parse(target);
    if (t.y === y && t.m === m) {
      grid.current?.querySelector<HTMLElement>(`[data-day="${target}"]`)?.focus();
    } else {
      focusAfter.current = target;
      setDir(step > 0 ? 1 : -1);
      setView(t);
    }
  };

  return (
    <div className="cal" role="group" aria-label={label}>
      <div className="cal__head">
        <button
          type="button"
          className="cal__nav"
          onClick={() => go(-1)}
          disabled={!canGoBack}
          aria-label="Предыдущий месяц"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3 5 8l5 5" />
          </svg>
        </button>
        <p className="cal__month" aria-live="polite">
          {MONTHS[m]} {y}
        </p>
        <button type="button" className="cal__nav" onClick={() => go(1)} aria-label="Следующий месяц">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </button>
      </div>

      <div className="cal__week" aria-hidden="true">
        {WEEK.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="cal__stage">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={key}
            ref={grid}
            className="cal__grid"
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: d * 36, opacity: 0 }),
              shown: { x: 0, opacity: 1 },
              leave: (d: number) => ({ x: d * -36, opacity: 0 }),
            }}
            initial="enter"
            animate="shown"
            exit="leave"
            transition={{ duration: 0.24, ease: [0.3, 0, 0.2, 1] }}
            onKeyDown={onKey}
          >
            {cells.map((day, i) => {
              if (!day) return <span key={`gap-${i}`} />;
              const state = mark?.(day);
              const off = Boolean(min && day < min);
              const note =
                state === "full" ? ", день занят" : state === "part" ? ", есть занятое время" : "";
              return (
                <button
                  key={day}
                  type="button"
                  data-day={day}
                  className={`cal__day${day === value ? " is-on" : ""}${day === today ? " is-today" : ""}${
                    state ? ` is-${state}` : ""
                  }`}
                  disabled={off}
                  tabIndex={day === tabStop ? 0 : -1}
                  aria-pressed={day === value}
                  aria-label={`${humanDateLong(day)}${note}`}
                  onClick={() => onSelect(day)}
                >
                  <span className="cal__num">{Number(day.slice(8))}</span>
                  {state && <span className="cal__mark" aria-hidden="true" />}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
