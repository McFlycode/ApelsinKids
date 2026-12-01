// Чистые функции заявки и календаря. Логика заявки перенесена из прежнего сайта (core.js).

import type { Item, Section, Slot } from "./types";

export type PartyDetails = {
  city: string;
  occasion?: string;
  date?: string;
  time?: string;
  age?: string;
  kids?: string;
  place?: string;
  comment?: string;
};

export const formatPrice = (value: number) =>
  `${new Intl.NumberFormat("ru-RU").format(value).replace(/ /g, " ")} ₸`;

export function localDate(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export type DetailErrors = Partial<Record<"date" | "time" | "kids" | "comment", string>>;

export function validateDetails(data: PartyDetails, today = localDate()): DetailErrors {
  const errors: DetailErrors = {};
  if (data.date && (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || data.date < today))
    errors.date = "Эта дата уже прошла. Выберите сегодня или любой день позже.";
  if (data.time && !/^\d{2}:\d{2}$/.test(data.time)) errors.time = "Выберите время из списка.";
  if (data.kids && (!/^\d+$/.test(data.kids) || +data.kids < 1 || +data.kids > 200))
    errors.kids = "Укажите целое число от 1 до 200.";
  if ((data.comment || "").length > 500) errors.comment = "Сократите пожелания до 500 символов.";
  return errors;
}

export function totalPrice(items: Item[]) {
  return items.reduce((sum, p) => sum + (p.price ?? 0), 0);
}

export function priceSummary(items: Item[]) {
  if (!items.length || items.some((p) => p.price === null)) return "Уточним вместе";
  return `от ${formatPrice(totalPrice(items))}`;
}

const line = (p: Item) =>
  `• ${p.title}${
    p.price === null ? " — стоимость уточнить" : ` — от ${formatPrice(p.price)}${p.unit ? ` (${p.unit})` : ""}`
  }`;

export function makeMessage(data: PartyDetails, items: Item[], sections: Section[]) {
  const lines = ["Здравствуйте! Хочу обсудить праздник с Апельсин Kids.", `Город: ${data.city}`];
  if (data.occasion) lines.push(`Повод: ${data.occasion}`);
  if (data.date) lines.push(`Дата: ${data.date.split("-").reverse().join(".")}`);
  if (data.time) lines.push(`Время начала: ${data.time}`);
  if (data.age) lines.push(`Возраст детей: ${data.age}`);
  if (data.kids) lines.push(`Количество детей: ${data.kids}`);
  if (data.place) lines.push(`Площадка: ${data.place}`);

  // Позиции идут под названиями своих разделов, в порядке разделов на сайте.
  const known = new Set(sections.map((s) => s.id));
  const groups = [
    ...sections.map((s) => ({ title: s.title, picked: items.filter((p) => p.section === s.id) })),
    { title: "Другое", picked: items.filter((p) => !known.has(p.section)) },
  ];
  for (const group of groups) {
    if (!group.picked.length) continue;
    lines.push("", `${group.title}:`);
    for (const p of group.picked) lines.push(line(p));
  }

  if (items.length) lines.push("", `Предварительная стоимость: ${priceSummary(items)}`);
  else lines.push("", "Пожалуйста, помогите с выбором героев и программы.");

  if (data.comment?.trim()) lines.push("", `Пожелания: ${data.comment.trim()}`);
  lines.push("", "Подскажите доступность, итоговую стоимость и условия бронирования.");
  return lines.join("\n");
}

export const isWhatsappNumber = (number: string) => /^[1-9]\d{9,14}$/.test(number);

export function whatsappUrl(number: string, message: string) {
  if (!isWhatsappNumber(number)) throw new Error("Некорректный номер WhatsApp");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** Дней до ближайшего 1 января (0 — сегодня Новый год). */
export function daysToNewYear(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(now.getFullYear() + 1, 0, 1);
  return Math.round((target.getTime() - start.getTime()) / 86400000);
}

export function plural(n: number, forms: [string, string, string]) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

export const castLabel = (cast: number) => `${cast} ${plural(cast, ["герой", "героя", "героев"])}`;

/* ───────── Календарь ───────── */

export const MONTHS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];
const MONTHS_GEN = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];
const WEEKDAYS_FULL = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** «31 декабря» */
export function humanDate(day: string) {
  const [, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS_GEN[m - 1]}`;
}

/** «31 декабря, четверг» */
export function humanDateLong(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return `${humanDate(day)}, ${WEEKDAYS_FULL[new Date(y, m - 1, d).getDay()]}`;
}

/** Дни месяца по неделям с понедельника; null — пустая клетка. */
export function monthGrid(year: number, month: number): (string | null)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(dayKey(year, month, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function shiftDay(day: string, delta: number) {
  const [y, m, d] = day.split("-").map(Number);
  return localDate(new Date(y, m - 1, d + delta));
}

/** Занятое время на день. Слот без города относится к обоим городам. */
export function daySlots(slots: Slot[], day: string, city?: string) {
  return slots
    .filter((s) => s.day === day && (!city || !s.city || s.city === city))
    .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.from.localeCompare(b.from));
}

export const isDayFull = (list: Slot[]) => list.some((s) => s.allDay);
export const slotLabel = (s: Slot) => (s.allDay ? "весь день" : `${s.from}–${s.to}`);
export const isTimeBusy = (list: Slot[], time: string) =>
  list.some((s) => s.allDay || (s.from <= time && time < s.to));

/** Время с шагом 30 минут: 09:00 … 21:00 */
export const TIMES = Array.from({ length: 25 }, (_, i) => `${pad(9 + Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`);

/* ───────── Мелочи ───────── */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Адрес картинки с учётом папки, в которой сайт лежит на GitHub Pages. */
export const assetUrl = (src: string) => (src.startsWith("/") ? `${BASE}${src}` : src);

/** Тёмный оттенок цвета — для затемнения фетра к краям. */
export function darken(hex: string, amount = 0.3) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const part = (shift: number) => Math.round(((n >> shift) & 255) * (1 - amount));
  return `#${[part(16), part(8), part(0)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

export const byPosition = <T extends { position: number }>(a: T, b: T) => a.position - b.position;
