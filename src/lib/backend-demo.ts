import { defaults } from "@/data/catalog";
import { normalizeItem, normalizeSection, type Backend, type Loaded } from "./backend";
import type { Snapshot } from "./types";

// Демо-режим: правки живут в localStorage этого браузера и никуда не отправляются.

const KEY = "apelsin-demo-v1";

function read(): Snapshot | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Snapshot;
    return {
      sections: data.sections.map(normalizeSection),
      items: data.items.map(normalizeItem),
      slots: data.slots ?? [],
      settings: { ...defaults.settings, ...data.settings },
    };
  } catch {
    return null;
  }
}

function write(data: Snapshot) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw new Error(
      "В браузере закончилось место для демо-данных. Удалите пару загруженных фото или подключите базу.",
    );
  }
}

function mutate(change: (data: Snapshot) => void) {
  const data = read() ?? (JSON.parse(JSON.stringify(defaults)) as Snapshot);
  change(data);
  write(data);
}

const upsert = <T extends { id: string }>(list: T[], value: T) =>
  list.some((x) => x.id === value.id) ? list.map((x) => (x.id === value.id ? value : x)) : [...list, value];

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Не удалось прочитать файл."));
    reader.readAsDataURL(blob);
  });

const load = async (): Promise<Loaded | null> => read();

export const demoBackend: Backend = {
  load,
  loadAdmin: load,
  async seed(data) {
    write(data);
  },
  async saveSection(section) {
    mutate((d) => (d.sections = upsert(d.sections, section)));
  },
  async removeSection(id) {
    mutate((d) => {
      d.sections = d.sections.filter((s) => s.id !== id);
      d.items = d.items.filter((i) => i.section !== id);
    });
  },
  async saveItem(item) {
    mutate((d) => (d.items = upsert(d.items, item)));
  },
  async removeItem(id) {
    mutate((d) => (d.items = d.items.filter((i) => i.id !== id)));
  },
  async saveSettings(settings) {
    mutate((d) => (d.settings = settings));
  },
  async saveSlot(slot) {
    mutate((d) => (d.slots = upsert(d.slots, slot)));
  },
  async removeSlot(id) {
    mutate((d) => (d.slots = d.slots.filter((s) => s.id !== id)));
  },
  uploadPhoto: toDataUrl,
  async session() {
    return "демо";
  },
  async signIn() {},
  async signOut() {},
  onSignedOut: () => () => {},
};

export function clearDemo() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // хранилище недоступно — сбрасывать нечего
  }
}
