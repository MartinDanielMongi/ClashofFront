import english from './en.js';

const preference = 'dark-of-clans.language';
const listeners = new Set();
const supported = value => value === 'en' || value === 'es';

export function browserLanguage(browser) {
  if (!browser) return 'es';
  const languages = browser.languages?.length ? browser.languages : [browser.language];
  for (const tag of languages) {
    const code = tag?.split(/[-_]/)[0].toLowerCase();
    if (supported(code)) return code;
  }
  return 'en';
}

function readPreference() {
  try {
    const saved = localStorage.getItem(preference);
    return supported(saved) ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

let regionalLanguage;
function resolveLanguage(mode) {
  return mode === 'auto' ? regionalLanguage ?? browserLanguage(globalThis.window?.navigator) : mode;
}

export const readLanguage = () => resolveLanguage(readPreference());
const initialMode = readPreference();
let state = { mode: initialMode, language: resolveLanguage(initialMode) };
export let locale = state.language === 'en' ? 'en-US' : 'es-AR';
export const getLanguage = () => state.language;
export const getLanguageState = () => state;
export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function updateLanguage(mode) {
  const language = resolveLanguage(mode);
  if (language === state.language && mode === state.mode) return;
  state = { mode, language };
  locale = language === 'en' ? 'en-US' : 'es-AR';
  for (const listener of listeners) listener();
}

// La sugerencia solo dura esta visita. Una respuesta tardía no cambia una elección manual.
export function setRegionalLanguage(hint) {
  regionalLanguage = supported(hint) ? hint : undefined;
  if (state.mode === 'auto') updateLanguage('auto');
}

export function setLanguage(next) {
  if (!supported(next) && next !== 'auto') return;
  try {
    if (next === 'auto') localStorage.removeItem(preference);
    else localStorage.setItem(preference, next);
  } catch {
    // The selection still works in this tab when storage is blocked.
  }
  updateLanguage(next);
}

export function formatNumber(value, digits) {
  if (value == null) return '—';
  return value.toLocaleString(locale, digits === undefined ? {} : {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
}

// Some API responses include a variable rather than a fixed message.
const patterns = [
  [/^Edificio #(\d+)$/, 'Building #$1'],
  [/^No se pudo comprobar la cantera (#[A-Z0-9]+)\.$/, 'Could not verify feeder clan $1.'],
  [/^(.+) necesita al menos 5 miembros para formar un equipo\.$/, '$1 needs at least 5 members to form a team.'],
  [/^Ingresá un nombre de hasta (\d+) caracteres\.$/, 'Enter a name of up to $1 characters.'],
  [/^Escribí un mensaje de hasta (\d+) caracteres\.$/, 'Write a message of up to $1 characters.'],
  [/^Lista inválida en (\w+)\.$/, 'Invalid list in $1.'],
  [/^Registro inválido en (\w+)\.$/, 'Invalid entry in $1.'],
  [/^Datos inválidos en (\w+)\.$/, 'Invalid data in $1.'],
];

// Spanish source strings double as the fallback. Interpolate only after lookup
// so names, tags and user-authored text never become translation keys.
export function t(source, ...values) {
  if (typeof source !== 'string') return source;
  let translated = source;
  if (state.language === 'en') {
    const key = source.trim();
    if (Object.hasOwn(english, key)) {
      translated = source.replace(key, () => english[key]);
    } else {
      for (const [pattern, replacement] of patterns) {
        if (pattern.test(source)) return source.replace(pattern, replacement);
      }
    }
  }
  if (!values.length) return translated;
  let index = 0;
  return translated.replace(/\{\}/g, () => String(values[index++]));
}
