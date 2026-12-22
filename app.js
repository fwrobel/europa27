'use strict';

let T; // dados da viagem, preenchidos depois de desbloquear
const NOTES_KEY = 'europa27-notas-v1';
const SIM_KEY = 'europa27-simular-dia';
const KEY_KEY = 'europa27-chave-v1';

/* =========================================================
   Utilidades
   ========================================================= */
const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const toDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const isoOf = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
const fmtDay = (iso) => { const d = toDate(iso); return `${d.getDate()} ${MES[d.getMonth()]}`; };
const fmtDayWeek = (iso) => `${SEMANA[toDate(iso).getDay()]}, ${fmtDay(iso)}`;
const brl = (v) => v == null ? '—' :
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const mapsUrl = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const fill = (v, label = 'a preencher') => v ? esc(v) : `<span class="missing">${label}</span>`;

function todayISO() {
  const q = new URLSearchParams(location.search).get('hoje');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  const sim = sessionStorage.getItem(SIM_KEY);
  if (sim) return sim;
  return isoOf(new Date());
}

const STATUS_CLASS = {
  'Pago': 'ok', 'Comprado': 'ok', 'Feito': 'ok',
  'Reservado': 'info', 'Em andamento': 'info',
  'Pesquisando': 'warn', 'Pendente': 'warn', 'A fazer': 'warn',
  'Cancelado': 'bad',
};
const badge = (s) => s ? `<span class="badge ${STATUS_CLASS[s] || 'neutral'}">${esc(s)}</span>` : '';

const CITY_PT = { 'Amsterdam': 'Amsterdã' };
const cityName = (c) => CITY_PT[c] || c;

/* Fuso em relação a Curitiba (UTC−3). Horário de verão europeu começa em 28/03/2027. */
function timezoneLabel(dateISO, country) {
  if (!country) return '';
  const summer = dateISO >= '2027-03-28';
  const h = country === 'Reino Unido' ? (summer ? 4 : 3) : (summer ? 5 : 4);
  return `+${h}h em relação a Curitiba`;
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2200);
}

/* =========================================================
   Notas (ficam só neste aparelho)
   ========================================================= */
function loadNotes() {
  try {
    const n = JSON.parse(localStorage.getItem(NOTES_KEY));
    if (n && Array.isArray(n.gerais) && n.dias) return n;
  } catch (_) { /* ignora */ }
  return { gerais: [], dias: {} };
}
function saveNotes(n) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(n));
}
const dayNote = (iso) => loadNotes().dias[iso] || '';

function exportText() {
  const n = loadNotes();
  const lines = ['Europa 2027 — minhas notas', `Exportado em ${new Date().toLocaleString('pt-BR')}`, ''];
  lines.push('NOTAS GERAIS');
  if (!n.gerais.length) lines.push('(nenhuma)');
  [...n.gerais].sort((a, b) => a.criada.localeCompare(b.criada)).forEach((g) => {
    lines.push('', `• ${new Date(g.criada).toLocaleDateString('pt-BR')}`, g.texto);
  });
  lines.push('', '', 'DIÁRIO');
  const days = T.dias.filter((d) => (n.dias[d.data] || '').trim());
  if (!days.length) lines.push('(nenhuma)');
  days.forEach((d) => {
    lines.push('', `Dia ${d.n} · ${fmtDayWeek(d.data)} · ${cityName(d.titulo)}`, n.dias[d.data].trim());
  });
  return lines.join('\n');
}

async function shareText(title, text) {
  if (navigator.share) {
    try { await navigator.share({ title, text }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Copiado — cole onde quiser');
  } catch (_) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'notas-europa-2027.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  }
}

/* =========================================================
   Componentes
   ========================================================= */
function stayCard(s, opts = {}) {
  const name = s.hotel || `Hospedagem em ${cityName(s.cidade)}`;
  const addrQuery = [s.hotel, s.endereco, cityName(s.cidade)].filter(Boolean).join(', ');
  const kicker = opts.kicker || `🏨 ${cityName(s.cidade)} · ${s.noites} ${s.noites === 1 ? 'noite' : 'noites'}`;
  return `
  <article class="card">
    <div class="kicker"><span>${kicker}</span>${badge(s.status)}</div>
    <h3>${s.hotel ? esc(name) : `${esc(name)} <span class="missing small">(nome a preencher)</span>`}</h3>
    <dl class="facts">
      <dt>Check-in</dt><dd>${fmtDayWeek(s.chegada)}${s.checkin ? ` · a partir das ${s.checkin}` : ''}</dd>
      <dt>Check-out</dt><dd>${fmtDayWeek(s.saida)}${s.checkout ? ` · até ${s.checkout}` : ''}</dd>
      <dt>Endereço</dt><dd>${fill(s.endereco)}</dd>
      <dt>Reserva</dt><dd>${fill(s.codigo)}</dd>
      ${s.cancelamento ? `<dt>Cancelamento grátis</dt><dd>até ${/^\d{4}-/.test(s.cancelamento) ? fmtDay(s.cancelamento) : esc(s.cancelamento)}</dd>` : ''}
      ${s.totalBRL ? `<dt>Valor</dt><dd>${brl(s.totalBRL)}</dd>` : ''}
    </dl>
    ${s.obs ? `<p class="small muted">${esc(s.obs)}</p>` : ''}
    <div class="actions">
      <a class="btn" href="${mapsUrl(addrQuery)}" target="_blank" rel="noopener">📍 Abrir no mapa</a>
    </div>
  </article>`;
}

function moveCard(m) {
  const icon = { Voo: '✈️', Trem: '🚆', 'Ônibus': '🚌', Balsa: '⛴️', Transfer: '🚐', 'Carro alugado': '🚗' }[m.tipo] || '🧭';
  const trecho = m.trecho.split('→').map((p) => cityName(p.trim())).join(' → ');
  return `
  <article class="card">
    <div class="kicker"><span>${icon} ${esc(m.tipo || 'Transporte')}</span>${badge(m.status)}</div>
    <h3>${esc(trecho)}</h3>
    <dl class="facts">
      <dt>Saída</dt><dd>${fmtDayWeek(m.data)} · ${fill(m.hora, 'horário a preencher')}</dd>
      <dt>De</dt><dd>${fill(m.origem)}</dd>
      <dt>Para</dt><dd>${fill(m.destino)}</dd>
      <dt>Chegada</dt><dd>${m.dataChegada ? fmtDayWeek(m.dataChegada) + (m.horaChegada ? ` · ${m.horaChegada}` : '') : (m.horaChegada || '<span class="missing">a preencher</span>')}</dd>
      <dt>${m.tipo === 'Voo' ? 'Voo' : 'Companhia'}</dt><dd>${fill(m.companhia)}</dd>
      <dt>Reserva</dt><dd>${fill(m.codigo)}</dd>
    </dl>
    ${m.obs ? `<p class="small muted">${esc(m.obs)}</p>` : ''}
    ${m.origem ? `<div class="actions"><a class="btn" href="${mapsUrl(m.origem)}" target="_blank" rel="noopener">📍 Local de embarque</a></div>` : ''}
  </article>`;
}

function activityCard(a) {
  const when = a.inicio ? `${a.inicio}${a.fim ? '–' + a.fim : ''}` : 'horário livre';
  return `
  <article class="card">
    <div class="kicker"><span>🕘 ${when}</span>${badge(a.status)}</div>
    <h3>${esc(a.atividade)}</h3>
    ${a.endereco ? `<p class="small muted">${esc(a.endereco)}</p>` : ''}
    ${a.obs ? `<p class="small">${esc(a.obs)}</p>` : ''}
    ${a.endereco ? `<div class="actions"><a class="btn" href="${mapsUrl(a.endereco + ', ' + (a.cidade || ''))}" target="_blank" rel="noopener">📍 Como chegar</a></div>` : ''}
  </article>`;
}

function dayHero(day, kicker) {
  const stay = day.estadia != null ? T.estadias[day.estadia] : null;
  const title = cityName(day.titulo.split('→').map((p) => cityName(p.trim())).join(' → '));
  return `
  <section class="hero">
    <div class="kicker">${kicker || `Dia ${day.n} de ${T.dias.length}`}</div>
    <h2>${esc(title)}</h2>
    <div class="sub">${fmtDayWeek(day.data)}${stay ? ` · ${esc(stay.pais)}` : ''}</div>
    ${stay ? `<div class="meta"><span class="pill">🕐 ${timezoneLabel(day.data, stay.pais)}</span><span class="pill">💶 ${esc(stay.moeda === 'GBP' ? 'Libra (GBP)' : stay.moeda === 'CHF' ? 'Franco suíço (CHF)' : 'Euro (EUR)')}</span></div>` : ''}
  </section>`;
}

function dayBody(day) {
  const parts = [];
  if (day.transportes.length) {
    parts.push(`<div class="section"><h2>Deslocamento</h2><div class="stack">${day.transportes.map((i) => moveCard(T.transportes[i])).join('')}</div></div>`);
  }
  if (day.checkout != null && day.checkout !== day.estadia) {
    parts.push(`<div class="section"><h2>Check-out</h2>${stayCard(T.estadias[day.checkout], { kicker: `🧳 Saída de ${cityName(T.estadias[day.checkout].cidade)}` })}</div>`);
  }
  if (day.estadia != null) {
    const s = T.estadias[day.estadia];
    const label = day.checkin === day.estadia ? 'Check-in hoje' : 'Onde vocês dormem';
    parts.push(`<div class="section"><h2>${label}</h2>${stayCard(s)}</div>`);
  }
  const acts = day.agenda.map((i) => T.agenda[i]);
  parts.push(`<div class="section"><h2>Programação</h2>${acts.length
    ? `<div class="stack">${acts.map(activityCard).join('')}</div>`
    : '<div class="card empty">Nenhuma atividade planejada para este dia.</div>'}</div>`);
  parts.push(`
    <div class="section"><h2>Minhas notas do dia</h2>
      <div class="card">
        <textarea id="daynote" placeholder="Anote o que quiser sobre este dia… (fica só neste celular)">${esc(dayNote(day.data))}</textarea>
        <div class="saved" id="saved"></div>
      </div>
    </div>`);
  return parts.join('');
}

function bindDayNote(day) {
  return () => {
    const ta = $('#daynote');
    if (!ta) return;
    let t;
    ta.addEventListener('input', () => {
      clearTimeout(t);
      $('#saved').textContent = 'Salvando…';
      t = setTimeout(() => {
        const n = loadNotes();
        const v = ta.value;
        if (v.trim()) n.dias[day.data] = v; else delete n.dias[day.data];
        saveNotes(n);
        $('#saved').textContent = 'Salvo ✓';
      }, 400);
    });
  };
}

/* O desenho de vocês três, com o beagle "falando" a mensagem do dia. */
function buddyCard(msg, kicker = 'O copiloto de quatro patas diz') {
  if (!T.foto) return '';
  return `
  <section class="buddy">
    <img src="${T.foto}" alt="Desenho de vocês dois com o beagle">
    <div class="bubble">
      <div class="kicker">🐾 ${esc(kicker)}</div>
      <p>${esc(msg)}</p>
    </div>
  </section>`;
}

function buddyLineForDay(day) {
  const last = day.n === T.dias.length;
  if (last) return 'Último dia… já estou com saudade da viagem. Boa volta pra casa! 🏡';
  if (day.transportes.length) {
    const m = T.transportes[day.transportes[0]];
    const trecho = m.trecho.split('→').map((p) => cityName(p.trim())).join(' → ');
    const tipo = (m.tipo || 'viagem').toLowerCase();
    return `Hoje é dia de ${tipo}: ${trecho}. Passaporte à mão e lanchinho na mochila! 🎒`;
  }
  const city = cityName(day.titulo);
  if (day.agenda.length) {
    const first = T.agenda[day.agenda[0]];
    return `Dia ${day.n} em ${city}! Primeira parada: ${first.atividade}. Sapato confortável, hein? 👟`;
  }
  return `Dia ${day.n} em ${city}. Dia livre: explorem sem pressa e me contem tudo nas notas! 📝`;
}

/* =========================================================
   Telas
   ========================================================= */
function viewHoje() {
  const today = todayISO();
  const { inicio, fim } = T.viagem;
  const cities = T.estadias.map((s) => cityName(s.cidade));
  const sim = today !== isoOf(new Date()) ? `<p class="notice">Prévia: mostrando o app como se hoje fosse ${fmtDayWeek(today)}. <a href="#/mais">Alterar em Mais</a></p>` : '';

  if (today < inicio) {
    const left = diffDays(today, inicio);
    const pending = T.checklist.filter((c) => c.status !== 'Feito');
    return {
      title: 'Europa 2027', tab: 'hoje',
      html: `${sim}
      <section class="hero">
        <div class="kicker">Faltam</div>
        <div class="big">${left}</div>
        <div class="sub">${left === 1 ? 'dia' : 'dias'} para a viagem</div>
        <div class="route">Curitiba <span class="arrow">→</span> ${cities.map(esc).join(' <span class="arrow">→</span> ')} <span class="arrow">→</span> Curitiba</div>
        <div class="meta">
          <span class="pill">${fmtDayWeek(inicio)} – ${fmtDayWeek(fim)}</span>
          <span class="pill">${T.dias.length} dias</span>
          <span class="pill">${cities.length} cidades</span>
        </div>
      </section>
      ${buddyCard((T.dicas && T.dicas[today]) || `Faltam ${left} dias e eu já estou contando junto com vocês! 🐶`, 'Dica do dia do copiloto')}
      <div class="section"><h2>Primeiro dia</h2>
        <a class="card" href="#/dia/${inicio}">
          <div class="kicker"><span>Dia 1 · ${fmtDayWeek(inicio)}</span><span class="chev">›</span></div>
          <h3>${esc(T.dias[0].titulo)}</h3>
          <p class="small muted">Ver deslocamento e detalhes</p>
        </a>
      </div>
      ${pending.length ? `<div class="section"><h2>Antes de viajar</h2>
        <a class="card" href="#/checklist">
          <div class="kicker"><span>✅ Checklist</span><span class="chev">›</span></div>
          <h3>${pending.length} ${pending.length === 1 ? 'tarefa pendente' : 'tarefas pendentes'}</h3>
          <p class="small muted">Próxima: ${esc(pending[0].tarefa)}${pending[0].limite ? ` · até ${fmtDay(pending[0].limite)}` : ''}</p>
        </a></div>` : ''}`,
    };
  }
  if (today > fim) {
    return {
      title: 'Europa 2027', tab: 'hoje',
      html: `${sim}
      <section class="hero"><div class="kicker">Viagem concluída</div><h2>Bem-vindos de volta!</h2>
      <div class="sub">${fmtDayWeek(inicio)} – ${fmtDayWeek(fim)} · ${cities.length} cidades</div></section>
      ${buddyCard('Que viagem! Agora é hora de relembrar tudo no diário. Eu quero ouvir cada história! 🐶')}
      <div class="section"><a class="btn primary block" href="#/notas">Ver o diário da viagem</a></div>`,
    };
  }
  const day = T.dias.find((d) => d.data === today);
  return { title: 'Hoje', tab: 'hoje', html: sim + dayHero(day) + buddyCard(buddyLineForDay(day)) + dayBody(day), after: bindDayNote(day) };
}

function viewRoteiro() {
  const today = todayISO();
  const notes = loadNotes().dias;
  const groups = [];
  T.dias.forEach((d) => {
    const key = d.estadia != null ? 's' + d.estadia : 't' + d.n;
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) { g = { key, days: [] }; groups.push(g); }
    g.days.push(d);
  });
  const html = groups.map((g) => {
    const first = g.days[0];
    let head;
    if (first.estadia != null) {
      const s = T.estadias[first.estadia];
      head = `<div class="group-head"><h3>${esc(cityName(s.cidade))}</h3>
        <div class="muted">${esc(s.pais)} · ${fmtDay(s.chegada)} – ${fmtDay(s.saida)} · ${s.noites} ${s.noites === 1 ? 'noite' : 'noites'}</div></div>`;
    } else {
      head = `<div class="group-head"><h3>Em trânsito</h3></div>`;
    }
    const rows = g.days.map((d) => {
      const dt = toDate(d.data);
      const icons = [
        ...d.transportes.map((i) => ({ Voo: '✈️', Trem: '🚆' }[T.transportes[i].tipo] || '🧭')),
        d.agenda.length ? '🎟️' : '',
        (notes[d.data] || '').trim() ? '📝' : '',
      ].join('');
      const sub = d.transportes.length
        ? d.transportes.map((i) => T.transportes[i].trecho.split('→').map((p) => cityName(p.trim())).join(' → ')).join(' · ')
        : (d.agenda.length ? `${d.agenda.length} atividade(s)` : 'Dia livre');
      return `<a class="row${d.data === today ? ' today' : ''}" href="#/dia/${d.data}">
        <div class="date"><b>${dt.getDate()}</b><span>${SEMANA[dt.getDay()]}</span></div>
        <div class="body"><div class="t">Dia ${d.n}${d.data === today ? ' · hoje' : ''}</div><div class="s">${esc(sub)}</div></div>
        <div class="icons">${icons}</div><div class="chev">›</div></a>`;
    }).join('');
    return `<div class="group">${head}${rows}</div>`;
  }).join('');
  return { title: 'Roteiro', tab: 'roteiro', html: `<div class="stack">${html}</div>` };
}

function viewDia(iso) {
  const idx = T.dias.findIndex((d) => d.data === iso);
  if (idx < 0) return viewRoteiro();
  const day = T.dias[idx];
  const prev = T.dias[idx - 1], next = T.dias[idx + 1];
  const nav = `<div class="daynav">
    <a class="btn" href="#/dia/${prev ? prev.data : ''}" aria-disabled="${!prev}">‹ Dia ${prev ? prev.n : ''}</a>
    <a class="btn" href="#/dia/${next ? next.data : ''}" aria-disabled="${!next}">Dia ${next ? next.n : ''} ›</a></div>`;
  return {
    title: `Dia ${day.n} · ${fmtDayWeek(day.data)}`, tab: 'roteiro', back: '#/roteiro',
    html: dayHero(day) + nav + dayBody(day), after: bindDayNote(day),
  };
}

function viewReservas(kind) {
  const isMoves = kind === 'transportes';
  const items = isMoves ? T.transportes : T.estadias;
  const fields = isMoves ? ['hora', 'origem', 'destino', 'companhia', 'codigo'] : ['hotel', 'endereco', 'codigo'];
  const gaps = items.reduce((n, it) => n + fields.filter((f) => !it[f]).length, 0);
  return {
    title: 'Reservas', tab: 'reservas',
    html: `
    <nav class="seg">
      <a href="#/reservas" class="${isMoves ? '' : 'active'}">🏨 Hospedagens</a>
      <a href="#/reservas/transportes" class="${isMoves ? 'active' : ''}">🚆 Transportes</a>
    </nav>
    ${gaps ? `<p class="notice" style="margin-top:12px">${gaps} ${gaps === 1 ? 'informação ainda falta' : 'informações ainda faltam'} na planilha (nomes, endereços, horários ou códigos).</p>` : ''}
    <div class="stack" style="margin-top:12px">
      ${isMoves ? T.transportes.map(moveCard).join('') : T.estadias.map((s) => stayCard(s)).join('')}
    </div>`,
  };
}

function viewNotas() {
  const n = loadNotes();
  const gerais = [...n.gerais].sort((a, b) => b.atualizada.localeCompare(a.atualizada));
  const diario = T.dias.filter((d) => (n.dias[d.data] || '').trim());
  return {
    title: 'Notas', tab: 'notas',
    html: `
    <div class="actions" style="margin-top:0">
      <a class="btn primary" href="#/nota/nova">＋ Nova nota</a>
      <button class="btn" type="button" id="export">⇪ Exportar tudo</button>
    </div>
    <p class="small muted">As notas ficam guardadas só neste celular. Use “Exportar tudo” de vez em quando para ter uma cópia.</p>
    <div class="section"><h2>Notas gerais</h2>
      ${gerais.length ? `<div class="stack">${gerais.map((g) => `
        <article class="card">
          <div class="kicker"><span>${new Date(g.atualizada).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>
          <div class="note-text">${esc(g.texto)}</div>
          <div class="actions">
            <a class="btn" href="#/nota/${g.id}">Editar</a>
            <button class="btn" type="button" data-share="${g.id}">Compartilhar</button>
          </div>
        </article>`).join('')}</div>` : '<div class="card empty">Nenhuma nota ainda.</div>'}
    </div>
    <div class="section"><h2>Diário (notas por dia)</h2>
      ${diario.length ? `<div class="group">${diario.map((d) => `
        <a class="row" href="#/dia/${d.data}">
          <div class="date"><b>${toDate(d.data).getDate()}</b><span>${SEMANA[toDate(d.data).getDay()]}</span></div>
          <div class="body"><div class="t">Dia ${d.n} · ${esc(cityName(d.titulo))}</div>
          <div class="s">${esc(n.dias[d.data].trim().slice(0, 90))}${n.dias[d.data].trim().length > 90 ? '…' : ''}</div></div>
          <div class="chev">›</div></a>`).join('')}</div>`
        : '<div class="card empty">Abra um dia no Roteiro para escrever a nota daquele dia.</div>'}
    </div>`,
    after: () => {
      $('#export').addEventListener('click', () => shareText('Notas — Europa 2027', exportText()));
      document.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', () => {
        const g = loadNotes().gerais.find((x) => x.id === b.dataset.share);
        if (g) shareText('Nota — Europa 2027', g.texto);
      }));
    },
  };
}

function viewNota(id) {
  const isNew = id === 'nova';
  const note = isNew ? null : loadNotes().gerais.find((g) => g.id === id);
  if (!isNew && !note) return viewNotas();
  return {
    title: isNew ? 'Nova nota' : 'Editar nota', tab: 'notas', back: '#/notas',
    html: `
    <div class="card">
      <textarea id="notetext" style="min-height:220px" placeholder="Escreva sua nota…">${esc(note ? note.texto : '')}</textarea>
      <div class="actions">
        <button class="btn primary" type="button" id="save">Salvar</button>
        ${isNew ? '' : '<button class="btn danger" type="button" id="del">Apagar</button>'}
      </div>
    </div>`,
    after: () => {
      const ta = $('#notetext');
      ta.focus();
      $('#save').addEventListener('click', () => {
        const text = ta.value.trim();
        const n = loadNotes();
        const now = new Date().toISOString();
        if (isNew) {
          if (text) n.gerais.push({ id: Date.now().toString(36), texto: text, criada: now, atualizada: now });
        } else {
          const g = n.gerais.find((x) => x.id === id);
          if (text) { g.texto = text; g.atualizada = now; } else n.gerais = n.gerais.filter((x) => x.id !== id);
        }
        saveNotes(n);
        toast('Nota salva');
        location.hash = '#/notas';
      });
      const del = $('#del');
      if (del) del.addEventListener('click', () => {
        if (!confirm('Apagar esta nota? Não dá para desfazer.')) return;
        const n = loadNotes();
        n.gerais = n.gerais.filter((x) => x.id !== id);
        saveNotes(n);
        toast('Nota apagada');
        location.hash = '#/notas';
      });
    },
  };
}

function viewMais() {
  const today = todayISO();
  const real = isoOf(new Date());
  const options = [`<option value="">Data real (${fmtDay(real)})</option>`,
    `<option value="${T.dias[0].data.slice(0, 8)}01">Antes da viagem</option>`,
    ...T.dias.map((d) => `<option value="${d.data}">Dia ${d.n} · ${fmtDayWeek(d.data)} · ${esc(cityName(d.titulo))}</option>`)];
  const link = (href, icon, t, s) => `<a class="row" href="${href}"><div class="date" style="font-size:22px">${icon}</div>
    <div class="body"><div class="t">${t}</div><div class="s">${s}</div></div><div class="chev">›</div></a>`;
  return {
    title: 'Mais', tab: 'mais',
    html: `
    ${T.foto ? `<section class="team">
      <img src="${T.foto}" alt="Desenho de vocês dois com o beagle">
      <div><div class="team-title">Equipe Europa 27</div>
      <div class="muted small">2 viajantes + 1 copiloto de quatro patas</div></div>
    </section>` : ''}
    <div class="group">
      ${link('#/orcamento', '💰', 'Orçamento', 'Planejado por categoria e por cidade, câmbio')}
      ${link('#/checklist', '✅', 'Checklist', 'Tarefas antes da viagem')}
      ${link('#/uteis', '🆘', 'Informações úteis', 'Emergência, fuso horário, tomadas')}
      ${link('#/documentos', '📄', 'Documentos', 'Passagens, ingressos e seguro')}
    </div>
    <div class="section"><h2>Prévia</h2>
      <div class="card">
        <div class="small">Ver a tela “Hoje” como se fosse um dia da viagem:</div>
        <select id="sim">${options.join('')}</select>
      </div>
    </div>
    <p class="small muted" style="margin-top:20px;text-align:center">Dados da planilha “${esc(T.planilha)}”<br>atualizados em ${esc(T.geradoEm)}</p>
    <div style="text-align:center"><button class="btn" type="button" id="forget">🔒 Esquecer senha neste celular</button></div>`,
    after: () => {
      $('#forget').addEventListener('click', forgetKey);
      const sel = $('#sim');
      sel.value = sessionStorage.getItem(SIM_KEY) || '';
      if (sel.value !== (sessionStorage.getItem(SIM_KEY) || '')) sel.value = '';
      sel.addEventListener('change', () => {
        if (sel.value) sessionStorage.setItem(SIM_KEY, sel.value); else sessionStorage.removeItem(SIM_KEY);
        location.hash = '#/hoje';
      });
      void today;
    },
  };
}

function viewOrcamento() {
  const o = T.orcamento;
  const meta = T.viagem.meta;
  const pct = meta ? Math.round((o.total / meta) * 100) : 0;
  const maxCat = Math.max(...o.categorias.map((c) => c.planejado || 0));
  const p = T.viagem.viajantes;
  return {
    title: 'Orçamento', tab: 'mais', back: '#/mais',
    html: `
    <div class="card">
      <div class="kicker"><span>Total planejado</span></div>
      <h3 style="font-size:28px">${brl(o.total)}</h3>
      <div class="bar ${o.total > meta ? 'over' : ''}"><i style="width:${Math.min(pct, 100)}%"></i></div>
      <div class="kv small" style="margin-top:8px"><span class="muted">Meta ${brl(meta)}</span>
        <span class="v" style="color:${o.total > meta ? 'var(--terra)' : 'var(--ok)'}">${o.total > meta ? `${brl(o.total - meta)} acima` : `${brl(meta - o.total)} abaixo`}</span></div>
      <dl class="facts">
        <dt>Por pessoa</dt><dd>${brl(o.total / p)}</dd>
        <dt>Por dia de viagem</dt><dd>${brl(o.total / T.dias.length)}</dd>
      </dl>
    </div>
    <div class="section"><h2>Por categoria</h2><div class="card">
      ${o.categorias.map((c) => `<div class="kv"><span>${esc(c.categoria)}</span><span class="v">${brl(c.planejado)}</span></div>
        <div class="bar"><i style="width:${maxCat ? (c.planejado / maxCat) * 100 : 0}%"></i></div>`).join('')}
    </div></div>
    <div class="section"><h2>Por cidade</h2><div class="card">
      <table class="tbl"><thead><tr><th>Cidade</th><th class="r">Comida/dia*</th><th class="r">Total</th></tr></thead><tbody>
      ${o.porCidade.map((c) => `<tr><td>${esc(cityName(c.cidade))} <span class="muted small">· ${c.noites}n</span></td><td class="r">${brl(c.alimentacaoDia)}</td><td class="r">${brl(c.total)}</td></tr>`).join('')}
      </tbody></table>
      <p class="small muted">* alimentação por pessoa por dia. Os totais por cidade não incluem passagens nem os extras abaixo.</p>
    </div></div>
    <div class="section"><h2>Extras da viagem</h2><div class="card">
      ${o.extras.map((e) => `<div class="kv"><span>${esc(e.item)}</span><span class="v">${brl(e.valor)}</span></div>`).join('')}
    </div></div>
    <div class="section"><h2>Câmbio usado no planejamento</h2><div class="card">
      <table class="tbl"><thead><tr><th>Moeda</th><th class="r">Cotação</th><th class="r">Com IOF/spread</th></tr></thead><tbody>
      ${T.cambio.filter((c) => c.moeda !== 'BRL').map((c) => `<tr><td>${esc(c.moeda)}</td><td class="r">R$ ${c.cotacao.toFixed(2).replace('.', ',')}</td><td class="r">R$ ${c.efetiva.toFixed(2).replace('.', ',')}</td></tr>`).join('')}
      </tbody></table>
      <p class="small muted">Cotações de referência da planilha, não são em tempo real.</p>
    </div></div>`,
  };
}

function viewChecklist() {
  const pending = T.checklist.filter((c) => c.status !== 'Feito');
  const done = T.checklist.filter((c) => c.status === 'Feito');
  const item = (c) => `<article class="card"><div class="kicker"><span>${esc(c.categoria || '')}${c.limite ? ` · até ${fmtDay(c.limite)}` : ''}</span>${badge(c.status)}</div>
    <h3 style="font-size:16px">${esc(c.tarefa)}</h3>${c.obs ? `<p class="small muted">${esc(c.obs)}</p>` : ''}</article>`;
  return {
    title: 'Checklist', tab: 'mais', back: '#/mais',
    html: `
    <div class="section" style="margin-top:0"><h2>Pendentes (${pending.length})</h2>
      ${pending.length ? `<div class="stack">${pending.map(item).join('')}</div>` : '<div class="card empty">Tudo feito! 🎉</div>'}</div>
    <div class="section"><h2>Feitas (${done.length})</h2><div class="stack">${done.map(item).join('')}</div></div>`,
  };
}

function viewUteis() {
  const tel = (n, label) => `<div class="kv"><span>${label}</span><a class="v" href="tel:${n}">${n}</a></div>`;
  return {
    title: 'Informações úteis', tab: 'mais', back: '#/mais',
    html: `
    <div class="section" style="margin-top:0"><h2>Emergência</h2><div class="card">
      ${tel('112', 'Emergência geral (Europa toda, inclusive Reino Unido)')}
      ${tel('999', 'Reino Unido — emergência')}
      ${tel('17', 'França — polícia')}
      ${tel('15', 'França — ambulância (SAMU)')}
      ${tel('117', 'Suíça — polícia')}
      ${tel('144', 'Suíça — ambulância')}
      <p class="small muted">Na dúvida, ligue 112: funciona em todos os países do roteiro, mesmo de celular estrangeiro.</p>
    </div></div>
    <div class="section"><h2>Fuso horário (em relação a Curitiba)</h2><div class="card">
      <div class="kv"><span>Londres · 18–23 mar</span><span class="v">+3h</span></div>
      <div class="kv"><span>Amsterdã, Paris, Suíça · até 27 mar</span><span class="v">+4h</span></div>
      <div class="kv"><span>A partir de 28 mar (horário de verão europeu)</span><span class="v">+5h</span></div>
      <p class="small muted">Na madrugada de 28/03 os relógios na Europa adiantam 1 hora — vocês estarão em Amsterdã. O celular ajusta sozinho.</p>
    </div></div>
    <div class="section"><h2>Tomadas</h2><div class="card">
      <div class="kv"><span>Reino Unido</span><span class="v">tipo G (3 pinos retangulares)</span></div>
      <div class="kv"><span>Holanda e França</span><span class="v">tipos C, E, F</span></div>
      <div class="kv"><span>Suíça</span><span class="v">tipo J</span></div>
      <p class="small muted">A tomada suíça (J) aceita plugue tipo C (2 pinos finos), mas não os plugues grossos E/F. Leve adaptador.</p>
    </div></div>
    <div class="section"><h2>Moedas</h2><div class="card">
      <div class="kv"><span>Reino Unido</span><span class="v">Libra (GBP)</span></div>
      <div class="kv"><span>Holanda e França</span><span class="v">Euro (EUR)</span></div>
      <div class="kv"><span>Suíça</span><span class="v">Franco suíço (CHF)</span></div>
    </div></div>
    <div class="section"><h2>Seguro viagem e contatos</h2><div class="card">
      <p class="muted" style="margin:0">A preencher: seguradora, nº da apólice e telefone de assistência 24h; consulados do Brasil nas cidades do roteiro.</p>
    </div></div>`,
  };
}

function viewDocumentos() {
  return {
    title: 'Documentos', tab: 'mais', back: '#/mais',
    html: `<div class="card empty">
      <div style="font-size:34px">📄</div>
      <p><b>Ainda não há documentos.</b></p>
      <p class="small">Perto da viagem, os PDFs e QR codes de passagens, ingressos e seguro entram aqui e ficam disponíveis sem internet.</p>
    </div>`,
  };
}

/* =========================================================
   Roteamento
   ========================================================= */
const ROUTES = {
  hoje: viewHoje, roteiro: viewRoteiro, dia: viewDia, reservas: viewReservas,
  notas: viewNotas, nota: viewNota, mais: viewMais,
  orcamento: viewOrcamento, checklist: viewChecklist, uteis: viewUteis, documentos: viewDocumentos,
};

function render() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const view = (ROUTES[name] || viewHoje)(arg);
  $('#title').textContent = view.title;
  document.title = view.title === 'Europa 2027' ? 'Europa 2027' : `${view.title} — Europa 2027`;
  const back = $('#back');
  back.hidden = !view.back;
  back.onclick = () => { location.hash = view.back; };
  $('#view').innerHTML = view.html;
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === view.tab));
  if (view.after) view.after();
  window.scrollTo(0, 0);
  renderedDay = todayISO();
}

/* =========================================================
   Desbloqueio: os dados vêm criptografados (data.enc.js).
   A senha é pedida uma vez; a chave fica guardada neste aparelho para funcionar offline.
   ========================================================= */
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));

async function decryptWith(key, enc) {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(enc.iv) }, key, unb64(enc.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}

async function tryStoredKey(enc) {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY_KEY));
    if (!stored || stored.salt !== enc.salt) return null;
    const key = await crypto.subtle.importKey('raw', unb64(stored.key), 'AES-GCM', false, ['decrypt']);
    return await decryptWith(key, enc);
  } catch (_) { return null; }
}

function askPassword(enc) {
  document.body.classList.add('locked');
  $('#title').textContent = 'Europa 2027';
  $('#back').hidden = true;
  $('#view').innerHTML = `
    <section class="hero" style="margin-top:8px">
      <div class="kicker">Acesso protegido</div>
      <h2>Europa 2027</h2>
      <div class="sub">Digite a senha da viagem. Ela é pedida só uma vez neste celular.</div>
    </section>
    <form id="unlock" class="card" style="margin-top:16px" autocomplete="off">
      <input id="pass" type="password" placeholder="Senha" autocomplete="current-password"
        style="width:100%;font:inherit;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--ink)">
      <button class="btn primary block" style="margin-top:12px" type="submit">Entrar</button>
      <div class="saved" id="msg"></div>
    </form>`;
  $('#pass').focus();
  return new Promise((resolve) => {
    $('#unlock').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('#msg').textContent = 'Verificando…';
      try {
        const base = await crypto.subtle.importKey('raw', new TextEncoder().encode($('#pass').value), 'PBKDF2', false, ['deriveKey']);
        const key = await crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: unb64(enc.salt), iterations: enc.iter, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
        const data = await decryptWith(key, enc);
        localStorage.setItem(KEY_KEY, JSON.stringify({ salt: enc.salt, key: b64(await crypto.subtle.exportKey('raw', key)) }));
        resolve(data);
      } catch (_) {
        $('#msg').textContent = 'Senha incorreta.';
      }
    });
  });
}

async function unlock() {
  const enc = window.TRIP_ENC;
  if (!enc) throw new Error('Dados da viagem não encontrados.');
  return (await tryStoredKey(enc)) || askPassword(enc);
}

function forgetKey() {
  if (!confirm('Esquecer a senha neste celular? Vai ser preciso digitá-la de novo (com internet ou não). As notas não são apagadas.')) return;
  localStorage.removeItem(KEY_KEY);
  location.hash = '#/hoje';
  location.reload();
}

/* Se o dia mudou enquanto o app estava aberto ou em segundo plano, redesenha as telas que dependem da data. */
let renderedDay = null;
const DATE_VIEWS = ['', 'hoje', 'roteiro', 'mais'];
function refreshIfDayChanged() {
  if (!T || document.visibilityState === 'hidden') return;
  const day = todayISO();
  if (day === renderedDay) return;
  renderedDay = day;
  const name = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (DATE_VIEWS.includes(name)) render();
}

unlock().then((data) => {
  T = data;
  document.body.classList.remove('locked');
  window.addEventListener('hashchange', render);
  render();
  document.addEventListener('visibilitychange', refreshIfDayChanged);
  window.addEventListener('pageshow', refreshIfDayChanged);
  window.addEventListener('focus', refreshIfDayChanged);
  setInterval(refreshIfDayChanged, 60 * 1000);
}).catch((e) => {
  $('#view').innerHTML = `<div class="card empty">${esc(e.message)}</div>`;
});

if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
