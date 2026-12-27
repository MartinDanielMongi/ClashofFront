export function lookupType(value) {
  const input = value.trim();
  if (input.startsWith('#')) return 'tag';
  // Una cadena como PUG puede ser tanto un nombre como un tag sin prefijo.
  return /^[0289PYLQGRJCUV]{3,15}$/i.test(input) ? 'either' : 'name';
}

export function mergeClans(previous, page, name) {
  const key = name.trim().toLowerCase();
  const unique = new Map([...previous, ...page].map(clan => [clan.tag, clan]));
  return [...unique.values()]
    .map(clan => ({ ...clan, exact: clan.name.trim().toLowerCase() === key }))
    .sort((a, b) => Number(b.exact) - Number(a.exact) || b.clanLevel - a.clanLevel || b.clanPoints - a.clanPoints);
}
