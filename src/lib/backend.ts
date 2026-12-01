import { blankItem, blankSection, type Item, type Section, type Settings, type Slot, type Snapshot } from "./types";

/** То, что хранилище вернуло: null — там ещё ничего нет. */
export type Loaded = {
  sections: Section[];
  items: Item[];
  slots: Slot[];
  settings: Settings | null;
};

/** Хранилище правок. Две реализации: браузер (демо) и Supabase. */
export interface Backend {
  /** Данные для посетителей: без заметок сотрудников. */
  load(): Promise<Loaded | null>;
  /** Данные для админки: с заметками. Требует входа. */
  loadAdmin(): Promise<Loaded | null>;
  /** Первое наполнение пустой базы стартовым каталогом. */
  seed(data: Snapshot): Promise<void>;

  saveSection(section: Section): Promise<void>;
  removeSection(id: string): Promise<void>;
  saveItem(item: Item): Promise<void>;
  removeItem(id: string): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  saveSlot(slot: Slot): Promise<void>;
  removeSlot(id: string): Promise<void>;
  /** Возвращает адрес загруженного фото. */
  uploadPhoto(photo: Blob): Promise<string>;

  /** Email вошедшего сотрудника или null. */
  session(): Promise<string | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** Сообщает, что вход пропал сам: истёк или был сброшен. Возвращает отписку. */
  onSignedOut(listener: () => void): () => void;
}

/** Вход закончился: изменение не отправлено, нужно войти заново. */
export class SignedOutError extends Error {
  constructor() {
    super("Вход закончился. Войдите снова — после этого изменение сохранится.");
    this.name = "SignedOutError";
  }
}

// Старые записи могут не знать о новых полях — дополняем их значениями по умолчанию.
export const normalizeSection = (raw: Partial<Section>): Section => ({ ...blankSection, ...raw });
export const normalizeItem = (raw: Partial<Item>): Item => ({ ...blankItem, ...raw });

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
