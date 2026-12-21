export function selectFormation({ players, sizes }, size, overrides) {
  const available = [], excluded = [];
  for (const player of players) {
    const enabled = overrides[player.tag] ?? (player.warPreference !== 'out');
    (enabled ? available : excluded).push(player);
  }
  const target = sizes.includes(size) ? size : (sizes.filter(n => n <= Math.min(15, available.length)).at(-1) ?? sizes[0]);
  const starters = available.slice(0, target);
  const total = (key) => starters.reduce((sum, player) => sum + player[key], 0);
  const attacks = total('attacks');
  const opportunities = total('opportunities');
  return {
    target, starters, reserves: available.slice(target), excluded,
    score: starters.length ? total('score') / starters.length : null,
    stars: attacks ? total('stars') / attacks : null,
    usage: opportunities ? 100 * attacks / opportunities : null,
  };
}
