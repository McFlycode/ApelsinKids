"use client";

import { useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Calendar } from "./Calendar";
import { useParty } from "./PartyProvider";
import { SectionHead } from "./SectionHead";
import { site } from "@/data/site";
import {
  TIMES,
  daySlots,
  formatPrice,
  humanDate,
  humanDateLong,
  isDayFull,
  isTimeBusy,
  isWhatsappNumber,
  localDate,
  makeMessage,
  priceSummary,
  slotLabel,
  validateDetails,
  whatsappUrl,
  type DetailErrors,
  type PartyDetails,
} from "@/lib/core";
import { useCatalog } from "@/lib/store";
import { useClientValue } from "@/lib/useClientValue";

const OCCASIONS = [
  "Новогодний утренник",
  "Поздравление на дом",
  "Ёлка в школе или садике",
  "Корпоратив с детьми",
  "День рождения",
  "Другой повод",
];
const AGES = ["До 3 лет", "3–5 лет", "6–8 лет", "9–12 лет", "13–17 лет", "Разный возраст"];
const PLACES = ["Дома", "Кафе или ресторан", "Детский сад или школа", "Офис", "На улице", "Другая площадка"];

const empty: PartyDetails = {
  city: site.cities[0],
  occasion: "",
  date: "",
  time: "",
  age: "",
  kids: "",
  place: "",
  comment: "",
};

/** Варианты ответа кнопками: один тап вместо выпадающего списка. Повторный тап снимает выбор. */
function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="choice" role="group" aria-labelledby={id}>
      <p className="choice__label" id={id}>
        {label}
      </p>
      <div className="choice__row">
        {options.map((option) => (
          <motion.button
            key={option}
            type="button"
            className={`pick${value === option ? " is-on" : ""}`}
            aria-pressed={value === option}
            whileTap={{ scale: 0.94 }}
            onClick={() => onChange(value === option ? "" : option)}
          >
            {option}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function Builder() {
  const { items, remove } = useParty();
  const { sections, slots, settings } = useCatalog();
  const [data, setData] = useState<PartyDetails>(empty);
  const [errors, setErrors] = useState<DetailErrors>({});
  // Готовый текст помнит состав, для которого собран: изменили состав — текст устарел.
  const [draft, setDraft] = useState({ text: "", copyStatus: "", signature: "" });
  const [status, setStatus] = useState("");
  const today = useClientValue<string>(localDate, "");
  const kidsRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const signature = items.map((i) => i.id).join(",");
  const fresh = draft.signature === signature;
  const message = fresh ? draft.text : "";
  const copyStatus = fresh ? draft.copyStatus : "";
  const setMessage = (text: string) => setDraft({ text, copyStatus: "", signature });
  const setCopyStatus = (value: string) => setDraft((d) => ({ ...d, copyStatus: value }));

  const busy = data.date ? daySlots(slots, data.date, data.city) : [];
  const fullDay = isDayFull(busy);

  const update = (patch: Partial<PartyDetails>) => {
    setData((d) => {
      const next = { ...d, ...patch };
      // Сменили дату или город — выбранное время могло оказаться занятым.
      if (next.time && next.date && isTimeBusy(daySlots(slots, next.date, next.city), next.time)) next.time = "";
      return next;
    });
    setMessage("");
    setErrors({});
  };

  const bumpKids = (delta: number) => {
    const current = Number(data.kids) || 0;
    const next = current ? Math.min(200, Math.max(1, current + delta)) : 10;
    update({ kids: String(next) });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateDetails(data);
    setErrors(found);
    if (Object.keys(found).length) {
      setStatus("Заявка не собрана: исправьте отмеченные поля.");
      setMessage("");
      if (found.kids) kidsRef.current?.focus();
      return;
    }
    setStatus("");
    setMessage(makeMessage(data, items, sections));
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopyStatus("Текст скопирован. Вставьте его в чат с менеджером.");
    } catch {
      setCopyStatus("Браузер не дал скопировать. Выделите текст и скопируйте вручную.");
    }
  };

  const when = [data.city, data.date && humanDate(data.date)].filter(Boolean).join(", ") + (data.time ? ` в ${data.time}` : "");
  const commentLength = (data.comment ?? "").length;

  return (
    <section className="builder pinked" id="builder" aria-labelledby="builder-title">
      <div className="wrap">
        <SectionHead id="builder-title" title="Соберите свой праздник">
          <p>
            Заполните то, что уже знаете. Обязателен только город — остальное можно обсудить с
            менеджером.
          </p>
        </SectionHead>

        <form className="builder__grid" onSubmit={onSubmit} noValidate>
          <div className="builder__form">
            {/* ── Где и когда ── */}
            <motion.div
              role="group"
              aria-labelledby="form-when"
              className="form-patch"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ type: "spring", stiffness: 160, damping: 20 }}
            >
              <h3 className="form-patch__title" id="form-when">
                Где и когда
              </h3>

              <div className="choice" role="group" aria-label="Город">
                <div className="segment">
                  {site.cities.map((city) => (
                    <button
                      key={city}
                      type="button"
                      className={`segment__item${data.city === city ? " is-on" : ""}`}
                      aria-pressed={data.city === city}
                      onClick={() => update({ city })}
                    >
                      {data.city === city && (
                        <motion.span
                          layoutId="city-pill"
                          className="segment__pill"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                      <span>{city}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="when">
                <Calendar
                  label="Дата праздника"
                  value={data.date ?? ""}
                  today={today}
                  min={today}
                  onSelect={(day) => update({ date: day === data.date ? "" : day })}
                  mark={(day) => {
                    const list = daySlots(slots, day, data.city);
                    return list.length ? (isDayFull(list) ? "full" : "part") : undefined;
                  }}
                />

                <div className="when__side">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${data.date}-${data.city}`}
                      className="when__day"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      aria-live="polite"
                    >
                      {data.date ? (
                        <>
                          <p className="when__date">{humanDateLong(data.date)}</p>
                          {busy.length === 0 && <p className="when__free">Занятого времени в этот день нет.</p>}
                          {fullDay && (
                            <p className="when__busy">
                              День занят полностью. Выберите другой или напишите менеджеру — возможно,
                              найдётся окно.
                            </p>
                          )}
                          {busy.length > 0 && !fullDay && (
                            <>
                              <p className="when__busy">В этот день уже занято:</p>
                              <ul className="when__slots">
                                {busy.map((s) => (
                                  <li key={s.id}>{slotLabel(s)}</li>
                                ))}
                              </ul>
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <p className="when__date">Дата пока не выбрана</p>
                          <p className="when__free">Можно выбрать позже вместе с менеджером.</p>
                        </>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  <div className="field">
                    <label htmlFor="time">Время начала</label>
                    <select
                      id="time"
                      name="time"
                      value={data.time}
                      onChange={(e) => update({ time: e.target.value })}
                      aria-describedby="time-error"
                    >
                      <option value="">Пока не знаю</option>
                      {TIMES.map((t) => {
                        const taken = isTimeBusy(busy, t);
                        return (
                          <option key={t} value={t} disabled={taken}>
                            {t}
                            {taken ? " — занято" : ""}
                          </option>
                        );
                      })}
                    </select>
                    <p className="field__error" id="time-error">
                      {errors.time}
                    </p>
                  </div>

                  <ul className="legend" aria-hidden="true">
                    <li className="legend__part">есть занятое время</li>
                    <li className="legend__full">день занят</li>
                  </ul>
                </div>
              </div>
              <p className="field__error">{errors.date}</p>
            </motion.div>

            {/* ── Для кого ── */}
            <motion.div
              role="group"
              aria-labelledby="form-what"
              className="form-patch"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ type: "spring", stiffness: 160, damping: 20 }}
            >
              <h3 className="form-patch__title" id="form-what">
                Какой праздник
              </h3>

              <Choice label="Повод" options={OCCASIONS} value={data.occasion ?? ""} onChange={(occasion) => update({ occasion })} />
              <Choice label="Возраст детей" options={AGES} value={data.age ?? ""} onChange={(age) => update({ age })} />

              <div className="choice">
                <label className="choice__label" htmlFor="kids">
                  Сколько детей
                </label>
                <div className={`stepper${errors.kids ? " is-invalid" : ""}`}>
                  <button
                    type="button"
                    aria-label="Меньше детей"
                    disabled={!data.kids || Number(data.kids) <= 1}
                    onClick={() => bumpKids(-1)}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M3 8h10" />
                    </svg>
                  </button>
                  <input
                    ref={kidsRef}
                    id="kids"
                    name="kids"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="12"
                    value={data.kids}
                    onChange={(e) => update({ kids: e.target.value.replace(/\D/g, "").slice(0, 3) })}
                    aria-invalid={Boolean(errors.kids)}
                    aria-describedby="kids-error"
                  />
                  <button type="button" aria-label="Больше детей" onClick={() => bumpKids(1)}>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M3 8h10M8 3v10" />
                    </svg>
                  </button>
                </div>
                <p className="field__error" id="kids-error">
                  {errors.kids}
                </p>
              </div>

              <Choice label="Площадка" options={PLACES} value={data.place ?? ""} onChange={(place) => update({ place })} />
            </motion.div>

            {/* ── Пожелания ── */}
            <motion.div
              className="form-patch"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ type: "spring", stiffness: 160, damping: 20 }}
            >
              <h3 className="form-patch__title">
                <label htmlFor="comment">Пожелания</label>
              </h3>
              <div className="field">
                <textarea
                  id="comment"
                  name="comment"
                  rows={3}
                  placeholder="Любимые герои, сценарий, вопрос менеджеру"
                  value={data.comment}
                  onChange={(e) => update({ comment: e.target.value })}
                  aria-invalid={Boolean(errors.comment)}
                  aria-describedby="comment-help comment-error"
                />
                <p className="field__help" id="comment-help">
                  <span>Имя ребёнка и точный адрес лучше назвать менеджеру лично.</span>
                  <span className={commentLength > 500 ? "is-over" : undefined}>{commentLength} / 500</span>
                </p>
                <p className="field__error" id="comment-error">
                  {errors.comment}
                </p>
              </div>
            </motion.div>
          </div>

          <motion.aside
            className="summary felt"
            aria-labelledby="summary-title"
            initial={{ opacity: 0, rotate: 5, y: 30 }}
            whileInView={{ opacity: 1, rotate: 0, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ type: "spring", stiffness: 110, damping: 11 }}
          >
            <span className="summary__hole" aria-hidden="true" />
            <h3 id="summary-title">Ваш праздник</h3>
            <p className="summary__when">{when}</p>

            <ul className="summary__list">
              <AnimatePresence initial={false}>
                {items.length === 0 && (
                  <motion.li
                    key="empty"
                    className="summary__empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    Здесь появятся герои и программы. <a href="#heroes">Выбрать героев</a> — или
                    отправьте заявку пустой, и менеджер поможет с выбором.
                  </motion.li>
                )}
                {items.map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    className="summary__item"
                    initial={{ opacity: 0, x: -24, height: 0 }}
                    animate={{ opacity: 1, x: 0, height: "auto" }}
                    exit={{ opacity: 0, x: 24, height: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 28 }}
                  >
                    <span className="summary__name">{item.title}</span>
                    <span className="summary__price">
                      {item.price === null ? "по запросу" : formatPrice(item.price)}
                    </span>
                    <button
                      type="button"
                      className="summary__remove"
                      aria-label={`Убрать из праздника: ${item.title}`}
                      onClick={() => remove(item.id)}
                    >
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path d="M3 3l10 10M13 3 3 13" />
                      </svg>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>

            <div className="summary__total">
              <span>Предварительно</span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.strong
                  key={priceSummary(items)}
                  initial={{ y: 14, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -14, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {priceSummary(items)}
                </motion.strong>
              </AnimatePresence>
            </div>
            <p className="summary__note">Итог зависит от даты, места и состава. Его подтвердит менеджер.</p>

            <button className="btn btn--red btn--wide" type="submit">
              Собрать заявку
            </button>
            <p className="summary__status" role="status">
              {status}
            </p>
          </motion.aside>
        </form>

        <AnimatePresence>
          {message && (
            <motion.section
              className="letter"
              aria-labelledby="letter-title"
              initial={{ opacity: 0, y: 30, rotate: -1.5 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 160, damping: 18 }}
            >
              <motion.span
                className="letter__stamp"
                aria-hidden="true"
                initial={{ scale: 2.4, rotate: -40, opacity: 0 }}
                animate={{ scale: 1, rotate: -12, opacity: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.35 }}
              >
                Готово
              </motion.span>
              <div className="letter__head">
                <h3 id="letter-title" ref={headingRef} tabIndex={-1}>
                  Заявка собрана
                </h3>
                <p>
                  Проверьте текст и отправьте его менеджеру. Дата бронируется после ответа в
                  WhatsApp.
                </p>
              </div>
              <label className="sr-only" htmlFor="letter-text">
                Текст заявки
              </label>
              <textarea id="letter-text" readOnly rows={12} value={message} />
              <div className="letter__actions">
                {isWhatsappNumber(settings.whatsapp) && (
                  <a
                    className="btn btn--whatsapp"
                    href={whatsappUrl(settings.whatsapp, message)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        className="wa-bubble"
                        d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.6 21.4l4.8-1.200A9.500 9.500 0 1 0 12 2.500Z"
                      />
                      <path d="M9.200 7.300 8 8.200c-.5 1.300.4 3.500 2.200 5.300s4 2.700 5.300 2.200l.9-1.200-2.300-1.400-1 .9c-1-.5-2.200-1.700-2.700-2.700l.9-1-2.100-3Z" />
                    </svg>
                    Отправить в WhatsApp
                  </a>
                )}
                <button className="btn btn--line-dark" type="button" onClick={copy}>
                  Скопировать текст
                </button>
              </div>
              <p className="letter__status" role="status">
                {copyStatus}
              </p>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
