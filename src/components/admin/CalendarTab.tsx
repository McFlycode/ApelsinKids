"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Calendar } from "../Calendar";
import { useAdmin } from "./context";
import { site } from "@/data/site";
import { newId } from "@/lib/backend";
import { daySlots, humanDate, humanDateLong, isDayFull, localDate, slotLabel } from "@/lib/core";
import { removeSlot, saveSlot, useStore } from "@/lib/store";
import { useClientValue } from "@/lib/useClientValue";

// Время с шагом 30 минут на весь рабочий день: 07:00 … 23:30
const TIMES = Array.from({ length: 34 }, (_, i) => {
  const hour = String(7 + Math.floor(i / 2)).padStart(2, "0");
  return `${hour}:${i % 2 ? "30" : "00"}`;
});

export function CalendarTab() {
  const { data } = useStore();
  const { run, busy } = useAdmin();
  const today = useClientValue<string>(localDate, "");
  const [picked, setPicked] = useState("");
  const day = picked || today;

  const [allDay, setAllDay] = useState(false);
  const [from, setFrom] = useState("10:00");
  const [to, setTo] = useState("12:00");
  const [city, setCity] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const list = day ? daySlots(data.slots, day) : [];
  const upcoming = data.slots
    .filter((s) => s.day >= today)
    .sort((a, b) => a.day.localeCompare(b.day) || a.from.localeCompare(b.from))
    .slice(0, 8);

  const add = async () => {
    if (!allDay && from >= to) return setError("Время окончания должно быть позже начала.");
    const slot = {
      id: newId("slot"),
      day,
      from: allDay ? "" : from,
      to: allDay ? "" : to,
      allDay,
      city,
      note: note.trim(),
    };
    if (await run(() => saveSlot(slot), "Время отмечено как занятое.")) setNote("");
  };

  return (
    <div className="sched">
      <div className="sched__cal">
        {/* key: при переходе на день другого месяца календарь открывает этот месяц */}
        <Calendar
          key={day.slice(0, 7)}
          label="Календарь занятости"
          value={day}
          today={today}
          onSelect={(d) => {
            setPicked(d);
            setError("");
          }}
          mark={(d) => {
            const slots = daySlots(data.slots, d);
            return slots.length ? (isDayFull(slots) ? "full" : "part") : undefined;
          }}
        />
        <ul className="legend" aria-hidden="true">
          <li className="legend__part">есть занятое время</li>
          <li className="legend__full">день занят полностью</li>
        </ul>

        {upcoming.length > 0 && (
          <div className="sched__next">
            <h3>Ближайшие занятые</h3>
            <ul>
              {upcoming.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => setPicked(s.day)}>
                    <strong>{humanDate(s.day)}</strong>
                    <span>
                      {slotLabel(s)}
                      {s.city ? `, ${s.city}` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="sched__day">
        {day ? (
          <>
            <h2 className="sched__date">{humanDateLong(day)}</h2>

            <ul className="slots">
              <AnimatePresence initial={false}>
                {list.length === 0 && (
                  <motion.li
                    key="empty"
                    className="adm-empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    День свободен. Отметьте время, на которое уже есть заказ, — в форме заявки на
                    сайте оно станет недоступным.
                  </motion.li>
                )}
                {list.map((s) => (
                  <motion.li
                    key={s.id}
                    layout
                    className={`slot${s.allDay ? " slot--full" : ""}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ type: "spring", stiffness: 320, damping: 28 }}
                  >
                    <strong className="slot__time">{slotLabel(s)}</strong>
                    <span className="slot__meta">
                      {s.city || "оба города"}
                      {s.note && <em>{s.note}</em>}
                    </span>
                    <button
                      type="button"
                      className="slot__remove"
                      disabled={busy}
                      aria-label={`Освободить: ${slotLabel(s)}`}
                      onClick={() => run(() => removeSlot(s.id), "Время снова свободно.")}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 3l10 10M13 3 3 13" />
                      </svg>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <div className="sched__form">
              <h3>Отметить занятое время</h3>
              <label className="switch">
                <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
                <span className="switch__track" aria-hidden="true" />
                <span className="switch__text">Занят весь день</span>
              </label>

              {!allDay && (
                <div className="afield-row">
                  <div className="afield">
                    <label htmlFor="slot-from">С</label>
                    <select
                      id="slot-from"
                      value={from}
                      onChange={(e) => {
                        setFrom(e.target.value);
                        setError("");
                      }}
                    >
                      {TIMES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="afield">
                    <label htmlFor="slot-to">До</label>
                    <select
                      id="slot-to"
                      value={to}
                      onChange={(e) => {
                        setTo(e.target.value);
                        setError("");
                      }}
                    >
                      {TIMES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="afield">
                <label htmlFor="slot-city">Город</label>
                <select id="slot-city" value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">Оба города</option>
                  {site.cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="afield">
                <label htmlFor="slot-note">Заметка для сотрудников</label>
                <input
                  id="slot-note"
                  maxLength={120}
                  placeholder="Садик «Солнышко», Дед Мороз в красном"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <p className="afield__help">Видна только в админке. На сайте показывается одно время.</p>
              </div>

              <p className="afield__error" role="alert">
                {error}
              </p>
              <button type="button" className="abtn abtn--primary" disabled={busy} onClick={add}>
                Отметить как занятое
              </button>
            </div>
          </>
        ) : (
          <p className="adm-empty">Загружаю календарь…</p>
        )}
      </div>
    </div>
  );
}
