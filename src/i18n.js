import english from './en.js';

const preference = 'dark-of-clans.language';
const listeners = new Set();
export function readLanguage() {
  try {
    return localStorage.getItem(preference) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

let language = readLanguage();
export let locale = language === 'en' ? 'en-US' : 'es-AR';
export const getLanguage = () => language;
export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLanguage(next) {
  if (next !== 'en' && next !== 'es') return;
  language = next;
  locale = next === 'en' ? 'en-US' : 'es-AR';
  try {
    localStorage.setItem(preference, next);
  } catch {
    // The selection still works in this tab when storage is blocked.
  }
  for (const listener of listeners) listener();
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
  if (language === 'en') {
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
