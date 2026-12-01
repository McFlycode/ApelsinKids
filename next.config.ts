import type { NextConfig } from "next";

// На GitHub Pages сайт лежит в папке с именем репозитория (/apelsin-kids).
// Адрес этой папки сборка получает из переменной PAGES_BASE_PATH
// (см. .github/workflows/deploy.yml); локально она пустая.
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  // Статический сайт: папка out с готовыми HTML, CSS и JS, сервер не нужен.
  output: "export",
  // /admin/ → admin/index.html — так страницы открываются на любом статическом хостинге.
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
