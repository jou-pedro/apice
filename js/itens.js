/* Desenho e correção de itens e blocos. "est" é o estado da corrida: { resp, fim, sot, max, toques, usados } */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const linha = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*([^*\n]+?)\*/g, '<i>$1</i>').replace(/\n/g, '<br>');
  const rico = t => String(t ?? '').split(/\n\n+/).map(p => `<p>${linha(p)}</p>`).join('');
  const letra = n => String.fromCharCode(65 + n);
  const ic = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const sons = new Map();

  const juntar = (i, v) => (Array.isArray(v) ? [i.antes, ...v.map(n => i.pecas[n]), i.depois].filter(Boolean).join(' ').replace(/\s+([.,?!])/g, '$1') : v);
  const valor = (i, v) => (i.tipo === 'ordem' ? juntar(i, v || []) : v);
  const corrige = (i, v, max) => N.corrigir(i, valor(i, v), max);
  const vazio = v => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);

  function tocador(id, falas, est, titulo = 'Áudio') {
    sons.set(id, { falas, sot: est.sot }); est.toques ||= {};
    const usados = est.toques[id] || 0, resta = est.fim ? Infinity : Math.max(0, est.limite - usados);
    return `<div class="toca" id="toca-${esc(id)}"><button class="toca-b" data-a="tocar" data-id="${esc(id)}" ${resta ? '' : 'disabled'} aria-label="Ouvir">${ic('play')}</button>
      <div class="toca-m"><b>${esc(titulo)}</b><div class="barra"><i></i></div><small>${est.fim ? 'Ouça quantas vezes quiser' : resta ? `${resta === 1 ? 'Resta 1 escuta' : `Restam ${resta} escutas`}, como na prova` : 'Escutas esgotadas'}</small></div>
      ${est.fim ? `<button class="mini" data-a="tocar" data-id="${esc(id)}" data-r="0.8">0,8x</button>` : ''}</div>
      ${est.fim ? `<details class="roteiro"><summary>Ver o texto do áudio</summary>${falas.map(f => `<p><b class="voz ${f.v[0]}">${f.v}</b> ${linha(f.t)}</p>`).join('')}</details>` : ''}`;
  }

  function retorno(i, k, est) {
    if (!est.fim && !est.vistos?.[k]) return '';
    const r = corrige(i, est.resp[k], est.max), certo = r.p === r.m, meio = r.p > 0 && !certo;
    const v = est.resp[k], pq = i.tipo === 'mc' && !certo && Number.isInteger(v) ? i.porque?.[v] : '';
    const lic = i.licao && App.licao(i.licao);
    return `<div class="fb ${certo ? 'bom' : meio ? 'meio' : 'ruim'}" role="status"><p class="fb-t">${ic(certo ? 'ok' : 'x')}<b>${certo ? 'Certo' : meio ? 'Metade certa' : vazio(v) ? 'Sem resposta' : 'Errado'}</b>${certo ? '' : `<span>Resposta: <b>${esc(i.tipo === 'mc' ? `${letra(i.c)}) ${N.mostrar(i)}` : N.mostrar(i))}</b></span>`}</p>
      ${r.obs ? `<p>${esc(r.obs)}</p>` : ''}${r.p && ['kwt', 'gap'].includes(i.tipo) && /\w['’](t|ve|re|ll|d|m)\b/i.test(String(valor(i, v))) ? '<p><b>Na prova:</b> escreva a forma inteira (<i>did not</i>, não <i>didn\'t</i>). O manual do C1 diz que contração não vale.</p>' : ''}${pq ? `<p><b>Por que não ${letra(v)}:</b> ${linha(pq)}</p>` : ''}<p>${linha(i.exp)}</p>
      ${i.tipo === 'mc' && i.porque ? `<details><summary>Por que as outras estão erradas</summary><ul>${i.o.map((o, n) => (n === i.c || n === v ? '' : `<li><b>${letra(n)}) ${esc(o)}</b> ${linha(i.porque[n])}</li>`)).join('')}</ul></details>` : ''}
      ${!certo && lic ? `<a class="vai" href="#/licao/${i.licao}">Estudar: ${esc(lic.titulo)}${N.e.lic[i.licao]?.pulado ? ' (você pulou esta lição)' : ''}</a>` : ''}</div>`;
  }

  const campo = (k, est, cls = '', larg = 12, ph = '') => `<input class="lac ${cls}" data-k="${esc(k)}" value="${esc(est.resp[k] || '')}" style="--l:${larg}" placeholder="${ph}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${est.fim || est.vistos?.[k] ? 'disabled' : ''} aria-label="Resposta">`;
  const selo = (i, k, est) => { if (!est.fim) return ''; const r = corrige(i, est.resp[k], est.max); return r.p === r.m ? 'certa' : 'errada'; };

  function controle(i, k, est, letras) {
    const v = est.resp[k], trava = est.fim || est.vistos?.[k];
    if (i.tipo === 'mc') return `<div class="ops ${i.o.every(o => o.length < 22) && !i.q && !i.audio ? 'duas' : ''}" role="radiogroup">${i.o.map((o, n) => `<button class="op ${v === n ? 'sel' : ''} ${trava ? (n === i.c ? 'certa' : v === n ? 'errada' : '') : ''}" role="radio" aria-checked="${v === n}" data-a="op" data-k="${esc(k)}" data-v="${n}" ${trava ? 'disabled' : ''}><b>${letra(n)}</b><span>${linha(o)}</span></button>`).join('')}</div>`;
    if (i.tipo === 'match') return `<div class="letras" role="radiogroup">${letras.map(l => `<button class="${v === l ? 'sel' : ''} ${trava ? (l === i.c ? 'certa' : v === l ? 'errada' : '') : ''}" role="radio" aria-checked="${v === l}" data-a="op" data-k="${esc(k)}" data-v="${esc(l)}" data-s="1" ${trava ? 'disabled' : ''}>${esc(l)}</button>`).join('')}</div>`;
    if (i.tipo === 'ordem') { const a = v || [];
      return `<p class="ctx">${linha(i.ctx || '')}</p><div class="monta"><span>${esc(i.antes || '')}</span>${a.map((n, x) => `<button data-a="tirar" data-k="${esc(k)}" data-v="${x}" ${trava ? 'disabled' : ''}>${esc(i.pecas[n])}</button>`).join('')}<em></em><span>${esc(i.depois || '')}</span></div><div class="banco">${i.pecas.map((p, n) => (a.includes(n) ? `<button disabled class="foi">${esc(p)}</button>` : `<button data-a="por" data-k="${esc(k)}" data-v="${n}" ${trava ? 'disabled' : ''}>${esc(p)}</button>`)).join('')}</div>${i.sobra ? '<small class="nota">Uma peça sobra.</small>' : ''}`; }
    return '';
  }

  /* Um item sozinho: exercício de lição, teste e caderno de erros. trecho = contexto quando a lacuna mora num texto */
  function item(i, k, est, { num = '', trecho = '', letras = [], semFb = false } = {}) {
    const lacuna = c => campo(k, est, `${c} ${selo(i, k, est)}`, Math.max(8, Math.max(...(i.a || ['']).map(a => a.length)) + 3));
    let q = '';
    if (i.audio) q += tocador(k, i.audio, est);
    if (trecho) q += `<div class="trecho">${trecho}</div>`;
    if (i.tipo === 'kwt') q += `<p class="orig">${linha(i.q)}</p><p class="chave">${esc(i.chave)}</p><p class="alvo">${linha(i.antes)} ${campo(k, est, 'longa ' + selo(i, k, est), 26)} ${linha(i.depois)}</p>`;
    else if ((i.tipo === 'gap' || i.tipo === 'wf') && i.q?.includes('___')) q += `<p class="enun">${linha(i.q).replace('___', lacuna(''))}${i.tipo === 'wf' ? ` <b class="base">${esc(i.base)}</b>` : ''}</p>`;
    else if ((i.tipo === 'gap' || i.tipo === 'wf') && trecho) q += `<p class="enun">${lacuna('')}${i.tipo === 'wf' ? ` <b class="base">${esc(i.base)}</b>` : ''}</p>`;
    else if (i.q) q += `<p class="enun">${linha(i.q)}</p>`;
    if (i.dica && !est.fim && !est.vistos?.[k] && est.dicas) q += `<details class="dica"><summary>Dica</summary>${linha(i.dica)}</details>`;
    return `<div class="q" data-q="${esc(k)}">${num ? `<span class="q-n">${num}</span>` : ''}<div class="q-c">${q}${controle(i, k, est, letras)}${semFb ? '' : retorno(i, k, est)}</div></div>`;
  }

  /* Texto com lacunas {{n}} */
  function texto(t, b, base, est, parte) {
    return rico(t).replace(/([A-Za-z'’-]*)\{\{(\d+)\}\}/g, (_, ini, n) => {
      const q = b.itens.findIndex(i => i.n === +n), i = b.itens[q], k = `${base}.${q}`, v = est.resp[k], c = selo(i, k, est);
      if (i.tipo === 'mc') return `${ini}<button class="lac-b ${c}" data-a="ir" data-q="${esc(k)}"><sup>${n}</sup>${Number.isInteger(v) ? esc(i.o[v]) : '&nbsp;&nbsp;&nbsp;&nbsp;'}</button>`;
      if (i.tipo === 'match') return `<span class="furo ${c}"><b>${n}</b><select data-k="${esc(k)}" ${est.fim ? 'disabled' : ''} aria-label="Parágrafo da lacuna ${n}"><option value="">escolher</option>${b.op.map(o => `<option ${v === o.r ? 'selected' : ''}>${o.r}</option>`).join('')}</select>${est.fim && c === 'errada' ? `<em>certo: ${i.c}</em>` : ''}</span>`;
      if (parte === 'toefl-ctw') return `<span class="ctw">${ini}${campo(k, est, 'ctw-i ' + c, i.a[0].length, '_'.repeat(i.a[0].length))}</span>`;
      return `${ini}<span class="lac-w"><sup>${n}</sup>${campo(k, est, c, 11)}${i.base ? `<b class="base">${esc(i.base)}</b>` : ''}</span>`;
    });
  }

  function bloco(conj, bi, est) {
    const parte = P.parteDe(conj.id), b = conj.blocos[bi], base = `${conj.id}#${bi}`, noTexto = /\{\{1\}\}/.test(b.textos?.[0]?.t || '');
    const paragrafos = parte === 'cae-rue7' || parte === 'cpe-rue6', l4 = !!b.op2;
    const longo = /rue[5678]$/.test(parte) && !paragrafos || paragrafos;
    const letras = i => (i.t2 ? b.op2 : b.op || b.textos || []).map(o => o.r);
    const listaOp = (l, t) => `<div class="lista-op">${t ? `<b>${linha(t)}</b>` : ''}${l.map(o => `<p><b>${esc(o.r)}</b><span>${linha(o.t)}</span></p>`).join('')}</div>`;
    let esq = '';
    if (b.ctx && !l4) esq += `<h3 class="ctx-t">${linha(b.ctx)}</h3>`;
    if (b.audio) esq += tocador(base, l4 ? b.audio.map((a, n) => ({ ...a, antes: `Speaker ${n + 1}.` })) : b.audio, est, b.audio.length > 1 && conj.blocos.length > 1 ? `Extract ${bi + 1}` : 'Áudio');
    if (b.textos) esq += b.textos.map(t => `<article class="leitura">${t.r ? `<h4>${esc(t.r)}</h4>` : ''}${texto(t.t, b, base, est, parte)}</article>`).join('');
    let dir = '';
    if (paragrafos) dir = `<div class="lista-op pars">${b.op.map(o => `<p><b>${o.r}</b><span>${linha(o.t)}</span></p>`).join('')}</div>${est.fim ? b.itens.map((i, q) => item(i, `${base}.${q}`, est, { num: i.n })).join('') : ''}`;
    else if (l4) { const [e1, e2] = (b.ctx || '').split('\n').filter(Boolean); dir = [[b.itens.slice(0, 5), b.op, e1, 0], [b.itens.slice(5), b.op2, e2, 5]].map(([its, op, e, d], t) => `<section class="tarefa"><h4>Task ${t + 1}</h4>${listaOp(op, e)}${its.map((i, q) => item(i, `${base}.${q + d}`, est, { num: q + d + 1, letras: letras(i) })).join('')}</section>`).join(''); }
    else if (noTexto) { const mc = b.itens[0].tipo === 'mc'; dir = mc || est.fim ? b.itens.map((i, q) => (mc ? item(i, `${base}.${q}`, est, { num: i.n }) : `<div class="q"><span class="q-n">${i.n}</span><div class="q-c">${retorno(i, `${base}.${q}`, est)}</div></div>`)).join('') : ''; }
    else { const ini = conj.blocos.slice(0, bi).reduce((n, x) => n + x.itens.length, 0); dir = (b.op ? listaOp(b.op) : '') + b.itens.map((i, q) => item(i, `${base}.${q}`, est, { num: ini + q + 1, letras: letras(i) })).join(''); }
    if (!dir) return `<div class="bloco">${esq}</div>`;
    if (!esq) return `<div class="bloco">${dir}</div>`;
    return `<div class="bloco dupla ${longo ? 'alterna' : ''}" data-vista="${est.vista?.[base] || 't'}" data-b="${esc(base)}">${longo ? `<div class="vistas"><button data-a="vista" data-v="t">Texto</button><button data-a="vista" data-v="q">${paragrafos ? 'Parágrafos' : 'Questões'}</button></div>` : ''}<div class="col-t">${esq}</div><div class="col-q">${dir}</div></div>`;
  }

  /* Trecho em volta da lacuna, para o caderno de erros */
  function trechoDe(b, i) {
    if (!i.n || !b.textos?.length || /\{\{/.test(b.textos[0].t) === false) return '';
    const t = b.textos[0].t, p = t.split('\n\n').find(x => x.includes(`{{${i.n}}}`)) || t, at = p.indexOf(`{{${i.n}}}`);
    const cheio = s => s.replace(/\{\{(\d+)\}\}/g, (_, n) => { const o = b.itens.find(x => x.n === +n); return +n === i.n ? '______' : o.tipo === 'gap' && o.inteira ? o.a[0] : o.tipo === 'match' ? '[...]' : N.mostrar(o).split(' / ')[0]; });
    const a = Math.max(0, p.lastIndexOf('. ', at - 60) + 1), z = p.indexOf('. ', at + 40);
    return linha(cheio(p.slice(a, z < 0 ? undefined : z + 1)));
  }
  function pontuar(conj, est, { registrar = true } = {}) {
    const parte = P.PARTES[P.parteDe(conj.id)]; let p = 0, m = 0; const erros = {};
    conj.blocos.forEach((b, bi) => b.itens.forEach((i, q) => {
      const k = `${conj.id}#${bi}.${q}`, r = corrige(i, est.resp[k], est.max);
      p += r.p * parte.peso; m += r.m * parte.peso; const certo = r.p === r.m;
      if (!certo) erros[i.licao] = (erros[i.licao] || 0) + 1;
      if (registrar) N.responder(k, i.licao, certo);
    }));
    return { p, m, erros };
  }
  window.I = { esc, linha, rico, ic, item, bloco, retorno, corrige, vazio, tocador, sons, trechoDe, pontuar, letra };
})();
