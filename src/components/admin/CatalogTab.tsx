"use client";

import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HeroCard, ProgramRow } from "../Catalog";
import { Photo } from "../Photo";
import { toLines, useAdmin } from "./context";
import { newId } from "@/lib/backend";
import { byPosition, formatPrice, plural } from "@/lib/core";
import {
  mode,
  removeItem,
  removeSection,
  saveItem,
  saveSection,
  swapItems,
  swapSections,
  uploadPhoto,
  useStore,
} from "@/lib/store";
import { KIND_LABEL, blankItem, blankSection, type Item, type Section, type SectionKind } from "@/lib/types";

const SAVED = mode === "cloud" ? "Сохранено. Изменение уже на сайте." : "Сохранено в этом браузере.";

const KIND_HINT: Record<SectionKind, string> = {
  cards: "Сетка карточек с фото — для героев и персонажей.",
  list: "Вкладка в блоке программ: строки с ценой и составом.",
  spotlight: "Большая витрина одного героя с переключателем вариантов — как Дед Мороз в разных костюмах.",
};

type Editing =
  | { kind: "item"; draft: Item; isNew: boolean }
  | { kind: "section"; draft: Section; isNew: boolean }
  | null;

const nextPosition = (list: { position: number }[]) => list.reduce((max, x) => Math.max(max, x.position), -1) + 1;

export function CatalogTab() {
  const { data } = useStore();
  const { run, busy } = useAdmin();
  const [picked, setPicked] = useState("");
  const [editing, setEditing] = useState<Editing>(null);

  const sections = [...data.sections].sort(byPosition);
  const section = sections.find((s) => s.id === picked) ?? sections[0];
  const itemsOf = (id: string) => data.items.filter((i) => i.section === id).sort(byPosition);
  const items = section ? itemsOf(section.id) : [];

  const addSection = () =>
    setEditing({
      kind: "section",
      draft: { ...blankSection, id: newId("s"), position: nextPosition(sections) },
      isNew: true,
    });

  const addItem = () =>
    section &&
    setEditing({
      kind: "item",
      draft: { ...blankItem, id: newId("i"), section: section.id, position: nextPosition(data.items) },
      isNew: true,
    });

  return (
    <div className="cat">
      <div className="cat__sections">
        <h2 className="cat__label">Разделы</h2>
        <ul>
          {sections.map((s, i) => {
            const count = itemsOf(s.id).length;
            return (
              <motion.li layout key={s.id} className={`cat__section${s.id === section?.id ? " is-on" : ""}`}>
                <button type="button" className="cat__section-main" onClick={() => setPicked(s.id)}>
                  <strong>{s.title || "Без названия"}</strong>
                  <span>
                    {KIND_LABEL[s.kind]}, {count} {plural(count, ["карточка", "карточки", "карточек"])}
                    {s.hidden ? ", скрыт" : ""}
                  </span>
                </button>
                <span className="order">
                  <button
                    type="button"
                    aria-label={`Поднять раздел «${s.title}»`}
                    disabled={i === 0 || busy}
                    onClick={() => run(() => swapSections(s, sections[i - 1]))}
                  >
                    <Arrow dir="up" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Опустить раздел «${s.title}»`}
                    disabled={i === sections.length - 1 || busy}
                    onClick={() => run(() => swapSections(s, sections[i + 1]))}
                  >
                    <Arrow dir="down" />
                  </button>
                </span>
              </motion.li>
            );
          })}
        </ul>
        <button type="button" className="abtn abtn--ghost abtn--wide" onClick={addSection}>
          Новый раздел
        </button>
      </div>

      <div className="cat__items">
        {section ? (
          <>
            <div className="cat__bar">
              <div>
                <h2>{section.title}</h2>
                <p>{KIND_HINT[section.kind]}</p>
              </div>
              <div className="cat__actions">
                <button
                  type="button"
                  className="abtn abtn--ghost"
                  onClick={() => setEditing({ kind: "section", draft: section, isNew: false })}
                >
                  Настроить раздел
                </button>
                <button type="button" className="abtn abtn--primary" onClick={addItem}>
                  Добавить карточку
                </button>
              </div>
            </div>

            {items.length === 0 ? (
              <p className="adm-empty">В разделе пока нет карточек. Добавьте первую — она сразу появится на сайте.</p>
            ) : (
              <ul className="tiles">
                {items.map((item, i) => (
                  <motion.li
                    layout
                    key={item.id}
                    className={`tile${item.hidden ? " is-hidden" : ""}`}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  >
                    <button
                      type="button"
                      className="tile__main"
                      onClick={() => setEditing({ kind: "item", draft: item, isNew: false })}
                    >
                      <span className="tile__photo">
                        <Photo src={item.image} alt="" focus={item.focus} />
                        {item.hidden && <span className="tile__flag">Скрыта</span>}
                      </span>
                      <strong>{item.title || "Без названия"}</strong>
                      <span className="tile__price">
                        {item.price === null ? "По запросу" : formatPrice(item.price)}
                      </span>
                    </button>
                    <span className="order order--row">
                      <button
                        type="button"
                        aria-label={`Передвинуть раньше: ${item.title}`}
                        disabled={i === 0 || busy}
                        onClick={() => run(() => swapItems(item, items[i - 1]))}
                      >
                        <Arrow dir="left" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Передвинуть позже: ${item.title}`}
                        disabled={i === items.length - 1 || busy}
                        onClick={() => run(() => swapItems(item, items[i + 1]))}
                      >
                        <Arrow dir="right" />
                      </button>
                    </span>
                  </motion.li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="adm-empty">Разделов пока нет. Создайте первый — например, «Спектакли».</p>
        )}
      </div>

      <AnimatePresence>
        {editing?.kind === "item" && (
          <ItemEditor
            key={editing.draft.id}
            initial={editing.draft}
            isNew={editing.isNew}
            sections={sections}
            onClose={() => setEditing(null)}
          />
        )}
        {editing?.kind === "section" && (
          <SectionEditor
            key={editing.draft.id}
            initial={editing.draft}
            isNew={editing.isNew}
            count={itemsOf(editing.draft.id).length}
            onClose={() => setEditing(null)}
            onSaved={(id) => setPicked(id)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Arrow({ dir }: { dir: "up" | "down" | "left" | "right" }) {
  const rotate = { up: -90, right: 0, down: 90, left: 180 }[dir];
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" style={{ rotate: `${rotate}deg` }}>
      <path d="m6 3 5 5-5 5" />
    </svg>
  );
}

/* ───────── Выезжающая панель редактора ───────── */

function Drawer({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);

  // Панель получает фокус один раз при открытии; Escape закрывает её.
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="drawer">
      <motion.div
        className="drawer__shade"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.div
        ref={panel}
        className="drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 320, damping: 34 }}
      >
        <header className="drawer__head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="drawer__close" onClick={onClose} aria-label="Закрыть без сохранения">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 3l10 10M13 3 3 13" />
            </svg>
          </button>
        </header>
        <div className="drawer__body">{children}</div>
        <footer className="drawer__foot">{footer}</footer>
      </motion.div>
    </div>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch__track" aria-hidden="true" />
      <span className="switch__text">
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

/** Кнопка удаления с подтверждением на месте */
function DeleteButton({ label, warning, onConfirm }: { label: string; warning: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  const { busy } = useAdmin();
  if (!asking)
    return (
      <button type="button" className="abtn abtn--danger" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  return (
    <span className="confirm" role="alert">
      <span>{warning}</span>
      <button type="button" className="abtn abtn--danger-solid" disabled={busy} onClick={onConfirm}>
        Да, удалить
      </button>
      <button type="button" className="abtn abtn--ghost" onClick={() => setAsking(false)}>
        Оставить
      </button>
    </span>
  );
}

/* ───────── Редактор карточки ───────── */

const parseFocus = (focus: string) => {
  const [x, y] = focus.split(" ").map((v) => parseFloat(v));
  return { x: Number.isFinite(x) ? x : 50, y: Number.isFinite(y) ? y : 30 };
};

function ItemEditor({
  initial,
  isNew,
  sections,
  onClose,
}: {
  initial: Item;
  isNew: boolean;
  sections: Section[];
  onClose: () => void;
}) {
  const { run, busy } = useAdmin();
  const [draft, setDraft] = useState(initial);
  const [price, setPrice] = useState(initial.price === null ? "" : String(initial.price));
  const [onRequest, setOnRequest] = useState(!isNew && initial.price === null);
  const [includes, setIncludes] = useState(initial.includes.join("\n"));
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const section = sections.find((s) => s.id === draft.section);
  const kind = section?.kind ?? "list";
  const focus = parseFocus(draft.focus);
  const patch = (change: Partial<Item>) => setDraft((d) => ({ ...d, ...change }));
  const setFocus = (x: number, y: number) => patch({ focus: `${Math.round(x)}% ${Math.round(y)}%` });

  const result: Item = {
    ...draft,
    title: draft.title.trim(),
    desc: draft.desc.trim(),
    unit: draft.unit.trim(),
    price: onRequest ? null : Number(price) || 0,
    includes: toLines(includes),
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    setUploading(true);
    await run(async () => patch({ image: await uploadPhoto(picked) }));
    setUploading(false);
  };

  const save = async () => {
    if (!result.title) return setError("Введите название — без него карточку не узнать в заявке.");
    if (!onRequest && !/^\d+$/.test(price)) return setError("Укажите цену цифрами или включите «Цена по запросу».");
    if (await run(() => saveItem(result), SAVED)) onClose();
  };

  return (
    <Drawer
      title={isNew ? "Новая карточка" : "Карточка"}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <DeleteButton
              label="Удалить"
              warning="Карточка исчезнет с сайта."
              onConfirm={async () => {
                if (await run(() => removeItem(draft.id), "Карточка удалена.")) onClose();
              }}
            />
          )}
          <span className="drawer__spacer" />
          <button type="button" className="abtn abtn--ghost" onClick={onClose}>
            Отмена
          </button>
          <button type="button" className="abtn abtn--primary" disabled={busy} onClick={save}>
            Сохранить
          </button>
        </>
      }
    >
      {/* Как карточка выглядит на сайте */}
      {kind === "cards" && (
        <div className="preview preview--card" aria-label="Так карточка выглядит на сайте">
          <HeroCard item={result} preview />
        </div>
      )}
      {kind === "list" && (
        <div className="preview preview--list felt" aria-label="Так строка выглядит на сайте">
          <div className="prog">
            <ProgramRow item={result} extra={section?.includes ?? []} preview />
          </div>
        </div>
      )}

      <div className="photo-edit">
        <div className="photo-edit__box">
          {draft.image ? (
            <button
              type="button"
              className="photo-edit__pick"
              aria-label="Выбрать на фото главное место"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setFocus(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
              }}
            >
              <Photo src={draft.image} alt="" />
              <span className="photo-edit__dot" style={{ left: `${focus.x}%`, top: `${focus.y}%` }} />
            </button>
          ) : (
            <p className="photo-edit__none">Фото пока нет</p>
          )}
        </div>
        <div className="photo-edit__side">
          <input ref={file} type="file" accept="image/*" hidden onChange={onFile} />
          <button
            type="button"
            className="abtn abtn--ghost"
            disabled={uploading}
            onClick={() => file.current?.click()}
          >
            {uploading ? "Загружаю…" : draft.image ? "Заменить фото" : "Загрузить фото"}
          </button>
          <p className="afield__help">
            Подойдёт JPG, PNG или WebP — сайт сам уменьшит фото. Нажмите на снимок там, где лица
            героев: эта часть останется в кадре.
          </p>
          {draft.image && (
            <>
              <label className="range">
                <span>Кадр по горизонтали</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focus.x}
                  onChange={(e) => setFocus(Number(e.target.value), focus.y)}
                />
              </label>
              <label className="range">
                <span>Кадр по вертикали</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focus.y}
                  onChange={(e) => setFocus(focus.x, Number(e.target.value))}
                />
              </label>
            </>
          )}
        </div>
      </div>

      <div className="afield">
        <label htmlFor="item-title">Название</label>
        <input
          id="item-title"
          value={draft.title}
          maxLength={80}
          onChange={(e) => {
            patch({ title: e.target.value });
            setError("");
          }}
        />
      </div>

      <div className="afield">
        <label htmlFor="item-desc">Описание</label>
        <textarea id="item-desc" rows={3} maxLength={400} value={draft.desc} onChange={(e) => patch({ desc: e.target.value })} />
      </div>

      <div className="afield-row">
        <div className="afield">
          <label htmlFor="item-price">Цена, ₸</label>
          <input
            id="item-price"
            inputMode="numeric"
            placeholder="33000"
            disabled={onRequest}
            value={onRequest ? "" : price}
            onChange={(e) => {
              setPrice(e.target.value.replace(/\D/g, "").slice(0, 8));
              setError("");
            }}
          />
        </div>
        <div className="afield">
          <label htmlFor="item-unit">Подпись под ценой</label>
          <input
            id="item-unit"
            placeholder="60 минут"
            maxLength={60}
            value={draft.unit}
            onChange={(e) => patch({ unit: e.target.value })}
          />
        </div>
      </div>
      <Switch
        label="Цена по запросу"
        hint="Вместо суммы на сайте будет «По запросу», а в заявке — «стоимость уточнить»."
        checked={onRequest}
        onChange={(value) => {
          setOnRequest(value);
          setError("");
        }}
      />

      {kind !== "list" && (
        <div className="afield-row">
          <div className="afield">
            <label htmlFor="item-cast">Сколько героев приходит</label>
            <input
              id="item-cast"
              inputMode="numeric"
              placeholder="не показывать"
              value={draft.cast ?? ""}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, "").slice(0, 2));
                patch({ cast: n || null });
              }}
            />
          </div>
          {kind === "cards" && (
            <Switch
              label="Широкая карточка"
              hint="На две колонки — для групповых фото."
              checked={draft.wide}
              onChange={(wide) => patch({ wide })}
            />
          )}
        </div>
      )}

      {kind === "spotlight" && (
        <div className="afield-row afield-row--3">
          <div className="afield">
            <label htmlFor="item-variant">Имя варианта</label>
            <input
              id="item-variant"
              placeholder="Красный"
              maxLength={24}
              value={draft.variant}
              onChange={(e) => patch({ variant: e.target.value })}
            />
          </div>
          <div className="afield">
            <label htmlFor="item-swatch">Цвет кружка</label>
            <input id="item-swatch" type="color" value={draft.swatch} onChange={(e) => patch({ swatch: e.target.value })} />
          </div>
          <div className="afield">
            <label htmlFor="item-felt">Цвет фона</label>
            <input id="item-felt" type="color" value={draft.felt} onChange={(e) => patch({ felt: e.target.value })} />
          </div>
        </div>
      )}

      {kind === "list" && (
        <div className="afield">
          <label htmlFor="item-includes">Что входит</label>
          <textarea
            id="item-includes"
            rows={4}
            placeholder={"2 аниматора на выбор\n30 минут шоу подушек"}
            value={includes}
            onChange={(e) => setIncludes(e.target.value)}
          />
          <p className="afield__help">Каждый пункт — с новой строки.</p>
        </div>
      )}

      <div className="afield">
        <label htmlFor="item-section">Раздел</label>
        <select id="item-section" value={draft.section} onChange={(e) => patch({ section: e.target.value })}>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </div>

      <Switch
        label="Скрыть с сайта"
        hint="Карточка останется в админке, но посетители её не увидят."
        checked={draft.hidden}
        onChange={(hidden) => patch({ hidden })}
      />

      <p className="afield__error" role="alert">
        {error}
      </p>
    </Drawer>
  );
}

/* ───────── Редактор раздела ───────── */

function SectionEditor({
  initial,
  isNew,
  count,
  onClose,
  onSaved,
}: {
  initial: Section;
  isNew: boolean;
  count: number;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const { run, busy } = useAdmin();
  const [draft, setDraft] = useState(initial);
  const [includes, setIncludes] = useState(initial.includes.join("\n"));
  const [error, setError] = useState("");
  const patch = (change: Partial<Section>) => setDraft((d) => ({ ...d, ...change }));

  const save = async () => {
    const title = draft.title.trim();
    if (!title) return setError("Введите название раздела.");
    const section = { ...draft, title, hint: draft.hint.trim(), includes: toLines(includes) };
    if (await run(() => saveSection(section), SAVED)) {
      onSaved(section.id);
      onClose();
    }
  };

  return (
    <Drawer
      title={isNew ? "Новый раздел" : "Раздел"}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <DeleteButton
              label="Удалить раздел"
              warning={
                count
                  ? `Удалится раздел и ${count} ${plural(count, ["карточка", "карточки", "карточек"])} в нём.`
                  : "Раздел исчезнет с сайта."
              }
              onConfirm={async () => {
                if (await run(() => removeSection(draft.id), "Раздел удалён.")) onClose();
              }}
            />
          )}
          <span className="drawer__spacer" />
          <button type="button" className="abtn abtn--ghost" onClick={onClose}>
            Отмена
          </button>
          <button type="button" className="abtn abtn--primary" disabled={busy} onClick={save}>
            Сохранить
          </button>
        </>
      }
    >
      <div className="afield">
        <label htmlFor="section-title">Название</label>
        <input
          id="section-title"
          placeholder="Спектакли"
          maxLength={60}
          value={draft.title}
          onChange={(e) => {
            patch({ title: e.target.value });
            setError("");
          }}
        />
      </div>

      <div className="afield">
        <label htmlFor="section-kind">Как раздел выглядит на сайте</label>
        <select id="section-kind" value={draft.kind} onChange={(e) => patch({ kind: e.target.value as SectionKind })}>
          {(Object.keys(KIND_LABEL) as SectionKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>
        <p className="afield__help">{KIND_HINT[draft.kind]}</p>
      </div>

      <div className="afield">
        <label htmlFor="section-hint">
          {draft.kind === "spotlight" ? "Подпись над вариантами" : "Пояснение под названием"}
        </label>
        <input
          id="section-hint"
          maxLength={120}
          placeholder={draft.kind === "spotlight" ? "Цвет костюмов" : "Добавляются к героям и к любому пакету."}
          value={draft.hint}
          onChange={(e) => patch({ hint: e.target.value })}
        />
      </div>

      {draft.kind === "list" && (
        <div className="afield">
          <label htmlFor="section-includes">Входит в каждую позицию раздела</label>
          <textarea
            id="section-includes"
            rows={4}
            placeholder={"Тематический реквизит\nДиджей с аппаратурой"}
            value={includes}
            onChange={(e) => setIncludes(e.target.value)}
          />
          <p className="afield__help">
            Эти пункты добавятся в «Что входит» у всех позиций раздела. Каждый — с новой строки.
          </p>
        </div>
      )}

      <Switch
        label="В заявке только одна позиция из раздела"
        hint="Новый выбор заменяет прежний — так работают готовые пакеты и костюмы Деда Мороза."
        checked={draft.exclusive}
        onChange={(exclusive) => patch({ exclusive })}
      />
      <Switch
        label="Скрыть раздел с сайта"
        hint="Вместе со всеми карточками. Удобно для сезонных разделов."
        checked={draft.hidden}
        onChange={(hidden) => patch({ hidden })}
      />

      <p className="afield__error" role="alert">
        {error}
      </p>
    </Drawer>
  );
}
