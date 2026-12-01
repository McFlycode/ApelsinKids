import { createClient } from "@supabase/supabase-js";
import { localDate, shiftDay } from "./core";
import { newId, normalizeItem, normalizeSection, type Backend, type Loaded } from "./backend";
import type { Item, Section, Settings, Slot } from "./types";

// Supabase: таблицы и правила доступа описаны в supabase/schema.sql.

type Row = { id: string; position: number; data: Record<string, unknown> };
type ItemRow = Row & { section_id: string };
type SlotRow = {
  id: string;
  day: string;
  time_from: string;
  time_to: string;
  all_day: boolean;
  city: string;
  note?: string;
};

const toSection = (row: Row): Section => normalizeSection({ ...row.data, id: row.id, position: row.position });
const toItem = (row: ItemRow): Item =>
  normalizeItem({ ...row.data, id: row.id, section: row.section_id, position: row.position });
const toSlot = (row: SlotRow): Slot => ({
  id: row.id,
  day: row.day,
  from: row.time_from,
  to: row.time_to,
  allDay: row.all_day,
  city: row.city,
  note: row.note ?? "",
});

const sectionRow = ({ id, position, ...data }: Section) => ({ id, position, data });
const itemRow = ({ id, position, section, ...data }: Item) => ({ id, position, section_id: section, data });
const slotRow = (s: Slot) => ({
  id: s.id,
  day: s.day,
  time_from: s.from,
  time_to: s.to,
  all_day: s.allDay,
  city: s.city,
  note: s.note,
});

type DbError = { message: string; code?: string } | null;

function check(error: DbError) {
  if (!error) return;
  if (error.code === "42501" || /row-level security|permission denied/i.test(error.message))
    throw new Error(
      "База отклонила изменение: у этого аккаунта нет прав. Добавьте его email в таблицу staff в Supabase.",
    );
  throw new Error(`База ответила ошибкой: ${error.message}`);
}

export function createCloudBackend(config: { supabaseUrl: string; supabaseKey: string }): Backend {
  const sb = createClient(config.supabaseUrl, config.supabaseKey);

  async function read(admin: boolean): Promise<Loaded | null> {
    // Посетителям — только будущие слоты и без заметок; сотрудникам — всё за последние два месяца.
    const since = admin ? shiftDay(localDate(), -62) : localDate();
    const slotColumns = `id, day, time_from, time_to, all_day, city${admin ? ", note" : ""}`;
    const [sections, items, settings, slots] = await Promise.all([
      sb.from("sections").select("id, position, data").order("position"),
      sb.from("items").select("id, section_id, position, data").order("position"),
      sb.from("settings").select("data").eq("id", "site").maybeSingle(),
      sb.from("busy_slots").select(slotColumns).gte("day", since).order("day"),
    ]);
    check(sections.error);
    check(items.error);
    check(settings.error);
    check(slots.error);
    if (!sections.data?.length) return null;
    return {
      sections: (sections.data as Row[]).map(toSection),
      items: (items.data as ItemRow[]).map(toItem),
      slots: ((slots.data ?? []) as unknown as SlotRow[]).map(toSlot),
      settings: (settings.data?.data as Settings | undefined) ?? null,
    };
  }

  return {
    load: () => read(false),
    loadAdmin: () => read(true),

    async seed(data) {
      check((await sb.from("sections").upsert(data.sections.map(sectionRow))).error);
      check((await sb.from("items").upsert(data.items.map(itemRow))).error);
      check((await sb.from("settings").upsert({ id: "site", data: data.settings })).error);
    },

    async saveSection(section) {
      check((await sb.from("sections").upsert(sectionRow(section))).error);
    },
    async removeSection(id) {
      // Карточки раздела удаляются вместе с ним (on delete cascade).
      check((await sb.from("sections").delete().eq("id", id)).error);
    },
    async saveItem(item) {
      check((await sb.from("items").upsert(itemRow(item))).error);
    },
    async removeItem(id) {
      check((await sb.from("items").delete().eq("id", id)).error);
    },
    async saveSettings(settings) {
      check((await sb.from("settings").upsert({ id: "site", data: settings })).error);
    },
    async saveSlot(slot) {
      check((await sb.from("busy_slots").upsert(slotRow(slot))).error);
    },
    async removeSlot(id) {
      check((await sb.from("busy_slots").delete().eq("id", id)).error);
    },

    async uploadPhoto(photo) {
      const path = `${newId("photo")}.webp`;
      const { error } = await sb.storage
        .from("photos")
        .upload(path, photo, { contentType: "image/webp", cacheControl: "31536000" });
      if (error) check({ message: error.message });
      return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
    },

    async session() {
      const { data } = await sb.auth.getSession();
      return data.session?.user.email ?? null;
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error)
        throw new Error(
          /invalid login/i.test(error.message)
            ? "Неверный email или пароль."
            : `Не удалось войти: ${error.message}`,
        );
    },
    async signOut() {
      await sb.auth.signOut();
    },
  };
}
