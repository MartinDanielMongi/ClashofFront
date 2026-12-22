import React, { useState } from 'react';
import { request } from './auth.jsx';
import './discord-reminders.css';

export default function DiscordReminders({ data, clan, members, pending, canManage, refresh }) {
  const [webhook, setWebhook] = useState('');
  const [tag, setTag] = useState('');
  const [userId, setUserId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const path = 'reminders/discord/' + encodeURIComponent(clan.tag) + '/';
  const byTag = new Map(data.members.map(m => [m.tag, m.discordId]));
  const wars = new Map();
  for (const member of pending) {
    if (!wars.has(member.warId)) wars.set(member.warId, []);
    wars.get(member.warId).push(member);
  }

  async function change(route, method, body, success) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await request(path + route, body, method);
      setNotice(typeof success === 'function' ? success(response) : success);
      if (route === 'channel') setWebhook('');
      if (route.startsWith('members/')) select('');
    } catch (err) {
      setError(err.message);
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  function select(value) {
    setTag(value);
    setUserId(byTag.get(value) ?? '');
  }
  function send(warId, opponent, count) {
    const recipients = count === 1 ? '1 cuenta' : count + ' cuentas';
    if (window.confirm(`¿Enviar el aviso de la guerra contra ${opponent} al canal de Discord? Se mencionará a ${recipients} si siguen sin atacar.`))
      change('send', 'POST', { warId, channelId: data.channelId }, ({ mentions }) =>
        `Discord confirmó el mensaje con ${mentions === 1 ? '1 mención' : mentions + ' menciones'}.`);
  }

  return (
    <div className="discord-reminders">
      {notice && <div className="reminder-banner has-reminders" role="status">{notice}</div>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="discord-head">
        <div>
          <b>{data.channelId ? 'Canal conectado' : 'Conectá un canal de Discord'}</b>
          {data.channelId && <small>ID del canal · {data.channelId}</small>}
        </div>
        {data.channelId && canManage && <button className="text-button" disabled={busy} onClick={() => {
          if (window.confirm('¿Desconectar el canal y desactivar los avisos automáticos? Los IDs se conservan.'))
            change('channel', 'DELETE', undefined, 'Canal desconectado.');
        }}>Desconectar</button>}
      </div>
      {!data.channelId && (canManage ? <>
        <p>En Discord, andá a Ajustes del servidor → Integraciones → Webhooks. Elegí un canal de texto y copiá la URL del webhook.</p>
        <form onSubmit={event => {
          event.preventDefault();
          change('channel', 'PUT', { webhook: webhook.trim() }, 'Canal verificado. El envío automático está desactivado.');
        }}>
          <label>URL privada del webhook
            <input type="password" autoComplete="new-password" required value={webhook} disabled={busy}
              placeholder="https://discord.com/api/webhooks/…" onChange={e => setWebhook(e.target.value)} />
          </label>
          <button disabled={busy || !webhook.trim()}>Conectar canal</button>
        </form>
      </> : <p>El líder tiene que conectar el canal. Ya podés asociar los IDs de los jugadores.</p>)}
      {data.channelId && (canManage ?
        <label className="reminder-toggle">
          <input type="checkbox" checked={data.automatic} disabled={busy} onChange={e => {
            const enabled = e.target.checked;
            if (enabled && !window.confirm('¿Publicar un aviso por guerra o ronda de CWL cuando falten 2 horas? Si ya faltan menos, puede enviarse en la próxima revisión.')) return;
            change('automatic', 'PUT', { enabled }, enabled ? 'Aviso automático activado.' : 'Aviso automático desactivado.');
          }} />
          Enviar un aviso automático cuando falten 2 horas
        </label> : <p>Aviso automático cuando faltan 2 horas · {data.automatic ? 'Activado' : 'Desactivado'}</p>)}

      {!wars.size && <p>Sin jugadores pendientes en las guerras activas registradas.</p>}
      {[...wars].map(([warId, players]) => {
        const first = players[0];
        const linked = players.filter(m => byTag.has(m.memberTag));
        const missing = players.filter(m => !byTag.has(m.memberTag));
        const count = new Set(linked.map(m => byTag.get(m.memberTag))).size;
        const last = data.alerts.find(a => a.warId === warId);
        return (
          <section className="discord-war" key={warId}>
            <div className="discord-head">
              <div>
                <b>{first.kind === 'cwl' ? 'CWL · Ronda ' + first.round : 'Guerra normal'} · {first.opponentName}</b>
                <small>Quedan {first.remaining} · {players.length} sin atacar</small>
              </div>
              {count > 0 && <button disabled={busy || !data.channelId}
                onClick={() => send(warId, first.opponentName, count)}>
                {last?.sentAt ? 'Volver a enviar' : 'Enviar a Discord'} · {count}
              </button>}
            </div>
            {count > 0 && <div className="discord-mentions" aria-label="Aldeas con ID de Discord">{linked.map(m =>
              <span key={m.memberTag}>@{m.memberName}</span>)}</div>}
            {missing.length > 0 && <p>Sin ID de Discord · {missing.map(m => m.memberName).join(', ')}</p>}
            {last?.sentAt && <small>Último aviso confirmado · {new Date(last.sentAt).toLocaleString('es-AR')}</small>}
            {last?.error && <p className="error">{last.error}</p>}
          </section>
        );
      })}
      <details className="reminder-contacts" open={!data.members.length}>
        <summary>Jugadores con Discord ({data.members.length})</summary>
        <p>En Discord, activá Ajustes de usuario → Avanzado → Modo desarrollador. Abrí el menú del jugador y elegí «Copiar ID de usuario».</p>
        <form onSubmit={event => {
          event.preventDefault();
          change('members/' + encodeURIComponent(tag), 'PUT', { discordId: userId.trim() }, 'ID de Discord guardado.');
        }}>
          <label>Miembro
            <select required value={tag} disabled={busy} onChange={e => select(e.target.value)}>
              <option value="">Seleccionar miembro</option>
              {members.map(m => <option key={m.tag} value={m.tag}>{m.name} · {m.tag}</option>)}
            </select>
          </label>
          <label>ID de usuario de Discord
            <input required inputMode="numeric" autoComplete="off" value={userId} disabled={busy}
              placeholder="Ej. 123456789012345678" onChange={e => setUserId(e.target.value)} />
          </label>
          <button disabled={busy}>Guardar ID</button>
        </form>
        {data.members.map(m => {
          const member = members.find(player => player.tag === m.tag);
          return (
            <div className="discord-person" key={m.tag}>
              <div>{member?.name ?? m.tag}<small>{m.discordId}</small></div>
              <button className="text-button" disabled={busy || !member} onClick={() => select(m.tag)}>Editar</button>
              <button className="text-button" disabled={busy} onClick={() =>
                change('members/' + encodeURIComponent(m.tag), 'DELETE', undefined, 'ID de Discord eliminado.')}>Quitar</button>
            </div>
          );
        })}
      </details>
    </div>
  );
}
