"use client";

import { useMemo, useSyncExternalStore } from "react";
import { backendConfig } from "@/data/backend";
import { defaults } from "@/data/catalog";
import type { Backend, Loaded } from "./backend";
import { byPosition } from "./core";
import type { Item, Section, Settings, Slot, Snapshot } from "./types";

/**
 * Данные сайта в одном месте.
 *
 * Страница сразу показывает стартовый каталог из src/data/catalog.ts,
 * затем подтягивает правки из хранилища: Supabase, если он подключён
 * в src/data/backend.ts, иначе — localStorage браузера (демо-режим).
 */

export const mode: "demo" | "cloud" =
  backendConfig.supabaseUrl && backendConfig.supabaseKey ? "cloud" : "demo";

type State = {
  data: Snapshot;
  /** Хранилище ответило (успешно или с ошибкой) */
  ready: boolean;
  error: string;
};

const initial: State = { data: defaults, ready: false, error: "" };
let state = initial;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((notify) => notify());
}
const setData = (change: (data: Snapshot) => Snapshot) => set({ data: change(state.data) });

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

export function useStore() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}

/* ───────── Загрузка ───────── */

let backendPromise: Promise<Backend> | null = null;
export function getBackend() {
  backendPromise ??=
    mode === "cloud"
      ? import("./backend-cloud").then((m) => m.createCloudBackend(backendConfig))
      : import("./backend-demo").then((m) => m.demoBackend);
  return backendPromise;
}

const merge = (loaded: Loaded): Snapshot => ({
  sections: loaded.sections,
  items: loaded.items,
  slots: loaded.slots,
  settings: { ...defaults.settings, ...loaded.settings },
});

// Последний ответ базы: повторный визит не начинается со стартового каталога.
const CACHE = "apelsin-cache-v1";
function readCache(): Loaded | null {
  try {
    return JSON.parse(localStorage.getItem(CACHE) ?? "null") as Loaded | null;
  } catch {
    return null;
  }
}
function writeCache(loaded: Loaded) {
  try {
    localStorage.setItem(CACHE, JSON.stringify(loaded));
  } catch {
    // кэш необязателен
  }
}

let started = false;
/** Запускается один раз после загрузки страницы. */
export function startSync() {
  if (started) return;
  started = true;
  void refresh();
}

export async function refresh() {
  try {
    if (mode === "cloud" && !state.ready) {
      const cached = readCache();
      if (cached?.sections?.length) set({ data: merge(cached) });
    }
    const backend = await getBackend();
    const loaded = await backend.load();
    if (loaded) {
      set({ data: merge(loaded), ready: true, error: "" });
      if (mode === "cloud") writeCache(loaded);
    } else {
      set({ data: defaults, ready: true, error: "" });
    }
  } catch (error) {
    console.error(error);
    set({ ready: true, error: "Не удалось загрузить свежие данные. Показан сохранённый каталог." });
  }
}

/**
 * Данные для админки. Пустую базу сначала наполняет стартовым каталогом:
 * иначе первая же правка оставила бы на сайте одну карточку.
 */
export async function loadAdmin() {
  const backend = await getBackend();
  let loaded = await backend.loadAdmin();
  if (!loaded && mode === "cloud") {
    await backend.seed(defaults);
    loaded = await backend.loadAdmin();
  }
  set({ data: loaded ? merge(loaded) : defaults, ready: true, error: "" });
}

/* ───────── Правки ───────── */

const upsert = <T extends { id: string }>(list: T[], value: T) =>
  list.some((x) => x.id === value.id) ? list.map((x) => (x.id === value.id ? value : x)) : [...list, value];

export async function saveSection(section: Section) {
  await (await getBackend()).saveSection(section);
  setData((d) => ({ ...d, sections: upsert(d.sections, section) }));
}

export async function removeSection(id: string) {
  await (await getBackend()).removeSection(id);
  setData((d) => ({
    ...d,
    sections: d.sections.filter((s) => s.id !== id),
    items: d.items.filter((i) => i.section !== id),
  }));
}

export async function saveItem(item: Item) {
  await (await getBackend()).saveItem(item);
  setData((d) => ({ ...d, items: upsert(d.items, item) }));
}

export async function removeItem(id: string) {
  await (await getBackend()).removeItem(id);
  setData((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) }));
}

/** Меняет местами две соседние записи: позиции хранятся в самих записях. */
export async function swapSections(a: Section, b: Section) {
  await saveSection({ ...a, position: b.position });
  await saveSection({ ...b, position: a.position });
}
export async function swapItems(a: Item, b: Item) {
  await saveItem({ ...a, position: b.position });
  await saveItem({ ...b, position: a.position });
}

export async function saveSettings(settings: Settings) {
  await (await getBackend()).saveSettings(settings);
  setData((d) => ({ ...d, settings }));
}

export async function saveSlot(slot: Slot) {
  await (await getBackend()).saveSlot(slot);
  setData((d) => ({ ...d, slots: upsert(d.slots, slot) }));
}

export async function removeSlot(id: string) {
  await (await getBackend()).removeSlot(id);
  setData((d) => ({ ...d, slots: d.slots.filter((s) => s.id !== id) }));
}

/** Сжимает фото в браузере и отдаёт хранилищу. Возвращает адрес картинки. */
export async function uploadPhoto(file: File) {
  const { toWebp } = await import("./image");
  // В демо-режиме фото лежит в localStorage, поэтому оно меньше.
  const photo = await toWebp(file, mode === "demo" ? 900 : 1500);
  return (await getBackend()).uploadPhoto(photo);
}

export async function resetDemo() {
  const { clearDemo } = await import("./backend-demo");
  clearDemo();
  set({ data: defaults });
}

/* ───────── Что видит посетитель ───────── */

export function useCatalog() {
  const { data } = useStore();
  return useMemo(() => {
    const sections = data.sections.filter((s) => !s.hidden).sort(byPosition);
    const visible = new Set(sections.map((s) => s.id));
    const items = data.items.filter((i) => !i.hidden && visible.has(i.section)).sort(byPosition);
    return {
      sections,
      items,
      inSection: (id: string) => items.filter((i) => i.section === id),
      settings: data.settings,
      slots: data.slots,
    };
  }, [data]);
}
