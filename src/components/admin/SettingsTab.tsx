"use client";

import { useState } from "react";
import { useAdmin } from "./context";
import { byPosition, isWhatsappNumber } from "@/lib/core";
import { mode, resetDemo, saveSettings, useStore } from "@/lib/store";
import type { Settings } from "@/lib/types";

const SLOTS = ["Большое фото", "Слева внизу", "Справа внизу"];

export function SettingsTab() {
  const { data } = useStore();
  const { run, busy } = useAdmin();
  const [draft, setDraft] = useState<Settings>(data.settings);
  const [error, setError] = useState("");
  const patch = (change: Partial<Settings>) => {
    setDraft((d) => ({ ...d, ...change }));
    setError("");
  };

  const withPhoto = data.items.filter((i) => i.image && !i.hidden).sort(byPosition);
  const changed = JSON.stringify(draft) !== JSON.stringify(data.settings);

  const save = () => {
    if (!isWhatsappNumber(draft.whatsapp))
      return setError("Номер WhatsApp — только цифры с кодом страны, например 77071050005.");
    const faq = draft.faq
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question && f.answer);
    const next = { ...draft, phoneDisplay: draft.phoneDisplay.trim(), faq };
    return run(async () => {
      await saveSettings(next);
      setDraft(next);
    }, "Настройки сохранены.");
  };

  const setFaq = (index: number, change: Partial<Settings["faq"][number]>) =>
    patch({ faq: draft.faq.map((f, i) => (i === index ? { ...f, ...change } : f)) });

  const moveFaq = (index: number, delta: number) => {
    const faq = [...draft.faq];
    const [moved] = faq.splice(index, 1);
    faq.splice(index + delta, 0, moved);
    patch({ faq });
  };

  return (
    <div className="settings">
      <section className="panel">
        <h2>Контакты</h2>
        <div className="afield-row">
          <div className="afield">
            <label htmlFor="set-whatsapp">Номер WhatsApp</label>
            <input
              id="set-whatsapp"
              inputMode="numeric"
              value={draft.whatsapp}
              onChange={(e) => patch({ whatsapp: e.target.value.replace(/\D/g, "").slice(0, 15) })}
            />
            <p className="afield__help">Цифрами, с кодом страны. На этот номер уходят заявки с сайта.</p>
          </div>
          <div className="afield">
            <label htmlFor="set-phone">Как показывать телефон</label>
            <input
              id="set-phone"
              maxLength={24}
              value={draft.phoneDisplay}
              onChange={(e) => patch({ phoneDisplay: e.target.value })}
            />
          </div>
        </div>

        {draft.instagram.map((link, i) => (
          <div className="afield-row" key={i}>
            <div className="afield">
              <label htmlFor={`set-ig-label-${i}`}>Instagram, {link.city}</label>
              <input
                id={`set-ig-label-${i}`}
                maxLength={40}
                value={link.label}
                onChange={(e) =>
                  patch({ instagram: draft.instagram.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })
                }
              />
            </div>
            <div className="afield">
              <label htmlFor={`set-ig-href-${i}`}>Ссылка</label>
              <input
                id={`set-ig-href-${i}`}
                type="url"
                value={link.href}
                onChange={(e) =>
                  patch({ instagram: draft.instagram.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)) })
                }
              />
            </div>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Фото на первом экране</h2>
        <p className="panel__lead">Три карточки, фотографии которых встречают посетителя.</p>
        <div className="afield-row afield-row--3">
          {SLOTS.map((label, i) => (
            <div className="afield" key={label}>
              <label htmlFor={`set-show-${i}`}>{label}</label>
              <select
                id={`set-show-${i}`}
                value={draft.showcase[i] ?? ""}
                onChange={(e) => {
                  const showcase = [...draft.showcase];
                  showcase[i] = e.target.value;
                  patch({ showcase });
                }}
              >
                {!withPhoto.some((item) => item.id === draft.showcase[i]) && <option value="">Выберите карточку</option>}
                {withPhoto.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Вопросы и ответы</h2>
        <ul className="faq-edit">
          {draft.faq.map((f, i) => (
            <li key={i}>
              <div className="afield">
                <label htmlFor={`set-q-${i}`}>Вопрос {i + 1}</label>
                <input
                  id={`set-q-${i}`}
                  maxLength={140}
                  value={f.question}
                  onChange={(e) => setFaq(i, { question: e.target.value })}
                />
              </div>
              <div className="afield">
                <label htmlFor={`set-a-${i}`}>Ответ</label>
                <textarea
                  id={`set-a-${i}`}
                  rows={3}
                  maxLength={600}
                  value={f.answer}
                  onChange={(e) => setFaq(i, { answer: e.target.value })}
                />
              </div>
              <div className="faq-edit__actions">
                <button type="button" className="abtn abtn--ghost abtn--small" disabled={i === 0} onClick={() => moveFaq(i, -1)}>
                  Выше
                </button>
                <button
                  type="button"
                  className="abtn abtn--ghost abtn--small"
                  disabled={i === draft.faq.length - 1}
                  onClick={() => moveFaq(i, 1)}
                >
                  Ниже
                </button>
                <button
                  type="button"
                  className="abtn abtn--danger abtn--small"
                  onClick={() => patch({ faq: draft.faq.filter((_, j) => j !== i) })}
                >
                  Убрать вопрос
                </button>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="abtn abtn--ghost"
          onClick={() => patch({ faq: [...draft.faq, { question: "", answer: "" }] })}
        >
          Добавить вопрос
        </button>
      </section>

      <div className="settings__save">
        <p className="afield__error" role="alert">
          {error}
        </p>
        <button type="button" className="abtn abtn--primary" disabled={busy || !changed} onClick={save}>
          {changed ? "Сохранить настройки" : "Изменений нет"}
        </button>
      </div>

      {mode === "demo" && (
        <section className="panel panel--quiet">
          <h2>Демо-данные</h2>
          <p className="panel__lead">
            Вернуть каталог, календарь и настройки к исходному виду. Затронет только этот браузер.
          </p>
          <button
            type="button"
            className="abtn abtn--danger"
            disabled={busy}
            onClick={() => {
              if (!window.confirm("Сбросить все демо-правки в этом браузере?")) return;
              void run(async () => {
                await resetDemo();
                window.location.reload();
              });
            }}
          >
            Сбросить демо-правки
          </button>
        </section>
      )}
    </div>
  );
}
