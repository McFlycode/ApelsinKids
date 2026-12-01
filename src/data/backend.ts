/**
 * Подключение базы Supabase.
 *
 * Пока обе строки пустые, админка работает в демо-режиме: правки сохраняются
 * только в браузере того, кто их внёс. Чтобы правки видели все посетители,
 * вставьте сюда данные проекта Supabase (Project Settings → API Keys):
 *
 *   supabaseUrl — Project URL, вида https://abcdefgh.supabase.co
 *   supabaseKey — Publishable key (sb_publishable_…) или старый anon key
 *
 * Этот ключ публичный: он и так виден в браузере каждого посетителя,
 * а данные защищают правила доступа из supabase/schema.sql.
 * НИКОГДА не вставляйте сюда secret key или service_role key.
 */
export const backendConfig = {
  supabaseUrl: "https://zwhhmnllbbtygesmkucr.supabase.co",
  supabaseKey: "sb_publishable_5jbZlGFrtGeUqxJ-c3u2Ng_zRQPxMxG",
};
