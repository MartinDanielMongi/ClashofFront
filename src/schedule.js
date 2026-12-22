import { t } from './i18n.js';
export function schedule(alerts, now) {
  const sorted = [...alerts].sort((a, b) => a.due - b.due);
  const active = sorted.filter((a) => a.due > now);
  const finished = sorted.filter((a) => a.due <= now);
  const builders = active.filter((a) => a.kind === 'Constructor');
  const lab = active.find((a) => a.kind === 'Laboratorio');
  return { builders, lab, active, finished };
}

export function remaining(ms) {
  if (ms <= 0) return t('Finalizada');
  if (ms < 60000) return t('Menos de 1 min');
  const n = Math.ceil(ms / 60000);
  return [
    n >= 1440 ? Math.floor(n / 1440) + ' d' : '',
    n >= 60 ? Math.floor((n % 1440) / 60) + ' h' : '',
    n % 60 ? (n % 60) + ' min' : '',
  ]
    .filter(Boolean)
    .join(' ');
}
