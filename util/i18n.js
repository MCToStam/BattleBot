const fs = require("node:fs");
const path = require("node:path");
const log = require("../util/module/log");
const config = require("../config");
const Config = require("../util/database/models/Config");

const LOCALES_DIR = path.join(__dirname, "../locales");
const DEFAULT_LANG = config.defaultLanguage;

const locales = new Map();

function loadLocales() {
  for (const file of fs.readdirSync(LOCALES_DIR)) {
    if (!file.endsWith(".json")) continue;
    const lang = path.basename(file, ".json");
    const content = JSON.parse(
      fs.readFileSync(path.join(LOCALES_DIR, file), "utf8"),
    );
    locales.set(lang, content);
  }
}

loadLocales();

function getLocalization(keyPath) {
  const result = {};
  const keys = keyPath.split(".");

  for (const [lang, data] of locales) {
    let value = data;

    for (const key of keys) {
      value = value?.[key];
    }

    if (typeof value === "string" && value.length > 0) {
      result[lang] = value;
    }
  }

  return result;
}

const guildInfoCache = new Map();

async function getGuildInfo(clientLanguage, guild) {
  const guildId = typeof guild === "string" ? guild : guild?.id;
  if (!guildId) {
    return {
      language: DEFAULT_LANG,
    };
  }

  if (guildInfoCache.has(guildId)) {
    return guildInfoCache.get(guildId);
  }

  const config = await Config.findOne({ guildId }).lean();

  const info = {
    language: config?.language || null,
  };

  if (!info.language && (guild?.preferredLocale || clientLanguage)) {
    const base = guild?.preferredLocale.split("-")[0] || clientLanguage;
    if (locales.has(base)) info.language = base;
  }

  if (!info.language || !locales.has(info.language)) {
    info.language = DEFAULT_LANG;
  }

  guildInfoCache.set(guildId, info);
  return info;
}

async function setGuildInfo(guildId, data) {
  const update = {
    $set: {},
  };

  if (data.language !== undefined) {
    update.$set.language = data.language;
  }

  await Config.findOneAndUpdate({ guildId }, update, { upsert: true });

  const existing = guildInfoCache.get(guildId) || {};
  guildInfoCache.set(guildId, {
    ...existing,
    ...data,
  });
}

function invalidateGuildCache(guildId) {
  guildInfoCache.delete(guildId);
}

function resolveKey(obj, key) {
  return key
    .split(".")
    .reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
}

function interpolate(str, params, lang) {
  if (!params) return str;

  str = str.replace(
    /{{\s*#if\s+(\w+)\s*}}([\s\S]*?)(?:{{\s*else\s*}}([\s\S]*?))?{{\s*\/if\s*}}/g,
    (_, name, thenPart, elsePart = "") => (params[name] ? thenPart : elsePart),
  );

  str = str.replace(
    /{{\s*plural:(\w+)\s*\|([^}]*?)\s*}}/g,
    (match, name, rawForms) => {
      const n = Number(params[name]);
      if (Number.isNaN(n)) return match;

      const forms = Object.fromEntries(
        rawForms
          .split("|")
          .filter((f) => f.includes("="))
          .map((f) => {
            const i = f.indexOf("=");
            return [f.slice(0, i).trim(), f.slice(i + 1).trim()];
          }),
      );

      const category = new Intl.PluralRules(lang).select(n);
      return forms[String(n)] ?? forms[category] ?? forms.other ?? match;
    },
  );

  return str.replace(/{{\s*(\w+)\s*}}/g, (_, name) =>
    params[name] !== undefined ? params[name] : `{{${name}}}`,
  );
}

function translate(lang, key, params) {
  const effectiveLang = locales.has(lang) ? lang : DEFAULT_LANG;
  const table = locales.get(effectiveLang);
  let value = resolveKey(table, key);

  if (value === undefined && effectiveLang !== DEFAULT_LANG) {
    value = resolveKey(locales.get(DEFAULT_LANG), key);
  }

  if (value === undefined) return key;

  return typeof value === "string"
    ? interpolate(value, params, effectiveLang)
    : value;
}

function availableLanguages() {
  return [...locales.entries()].map(([code, locale]) => ({
    code,
    label: locale.type?.label || code,
    flag: locale.type?.flag || "",
  }));
}

module.exports = {
  getLocalization,
  getGuildInfo,
  setGuildInfo,
  invalidateGuildCache,
  translate,
  availableLanguages,
};
