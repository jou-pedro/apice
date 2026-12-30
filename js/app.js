/* Navegação, conteúdo e telas de estudo. provas.js e producao.js completam o objeto T (telas) e A (ações). */
(function () {
  const $ = s => document.querySelector(s), { esc, linha, rico, ic } = I;
  let ind = { arquivos: {}, licoes: {}, treino: {}, vocab: [], simulados: [] }, mapa = { blocos: [] }, LIC = {}, guarda = new Map();
  const T = {}, A = {};
  let C = null; // corrida em curso

  /* ---- base ---- */
  let tAviso; const aviso = m => { const a = $('#aviso'); a.textContent = m; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3400); };
  async function json(arq) {
    if (guarda.has(arq)) return guarda.get(arq);
    const r = await fetch(`content/${arq}?v=${ind.arquivos[arq]?.h || 0}`); if (!r.ok) throw new Error(`Não achei ${arq}`);
    const j = await r.json(); guarda.set(arq, j); if (guarda.size > 60) guarda.delete(guarda.keys().next().value); return j;
  }
  const pegaLicao = id => json(`licoes/${id}.json`);
  async function conj(id) { const c = (ind.treino[P.parteDe(id)] || []).find(x => x.id === id); if (!c) throw new Error('Conjunto não encontrado'); return (await json(c.arq)).conjuntos.find(x => x.id === id); }
  const treinos = parte => (ind.treino[parte] || []).filter(c => !c.sim);
  const temLicao = id => !!ind.licoes[id];
  function tela(html, { foco = false, largo = false, pe = '' } = {}) {
    const m = $('#app'); m.className = `entra ${foco ? 'foco' : ''} ${largo ? 'largo' : ''}`; m.innerHTML = html; document.body.classList.toggle('foco', foco);
    $('#pe').innerHTML = pe ? `<div class="pe"><div>${pe}</div></div>` : ''; scrollTo(0, 0);
  }
  const pe = h => { $('#pe').innerHTML = h ? `<div class="pe"><div>${h}</div></div>` : ''; };
  const topo = (t, volta, sub = '', extra = '') => `<header class="topo"><a class="volta" href="${volta}" aria-label="Voltar">${ic('volta')}</a><h1>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</h1>${extra}</header>`;
  const tag = s => `<span class="tag ${s}">${N.ROTULO[s]}</span>`;
  const barra = (x, corte = false, c = '') => `<div class="barra ${corte ? 'corte' : ''}" style="--p:${x || 0}%${c ? `;--c:${c}` : ''}"><i></i></div>`;
  const passoL = (o) => `<a class="passo ${o.feito ? 'feito' : ''}" href="${o.href}"><span class="bola">${ic(o.feito ? 'ok' : o.ic)}</span><span><b>${esc(o.t)}</b><small>${esc(o.s)}</small></span>${o.fim || `<span class="seta">${ic('seta')}</span>`}</a>`;
  const cor = x => (x >= 90 ? 'var(--ok)' : x >= 80 ? 'var(--ok)' : x >= 60 ? 'var(--cume)' : 'var(--erro)');
  function perguntar(titulo, texto, sim, nao = 'Voltar', perigo = false) {
    return new Promise(ok => { const d = $('#dlg'); d.innerHTML = `<div><h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="acoes"><button class="bt ${perigo === 'pular' ? 'sec' : perigo ? 'perigo' : ''}" value="s">${esc(sim)}</button><button class="bt ${perigo === 'pular' ? '' : 'sec'}" value="n">${esc(nao)}</button></div></div>`;
      d.onclick = x => { const v = x.target.closest('button')?.value; if (v) { d.close(v); } }; d.onclose = () => ok(d.returnValue === 's'); d.returnValue = 'n'; d.showModal(); });
  }
  const btPular = (tipo, id, volta) => `<button class="bt lim" data-a="pular" data-t="${tipo}" data-id="${esc(id)}" data-volta="${volta}">Pular</button>`;
  A.pular = async el => {
    const { t, id, volta } = el.dataset;
    if (!await perguntar('Pular esta parte?', 'Você tem ciência de que pular isso pode afetar diretamente o seu desempenho nos testes?', 'Sim, pular', 'Voltar', 'pular')) return;
    N.pular(t, id); parar(); aviso('Marcado como pulado. Está na lista Pulados.'); ir(volta);
  };
  function parar() { Voz.calar(); clearInterval(C?.rel); C = null; }
  const ir = h => { if (location.hash === h) rota(); else location.hash = h; };
  let travado = null; // função que confirma a saída de um simulado
  async function rota() {
    const h = location.hash || '#/hoje', [, nome, ...arg] = h.split('/');
    if (travado && !travado(h)) return;
    parar(); if (Voz.gravando()) Voz.parar();
    const f = T[nome] || T.hoje;
    const ABA = { hoje: 'hoje', aprender: 'aprender', bloco: 'aprender', licao: 'aprender', vocab: 'aprender', treinar: 'treinar', parte: 'treinar', provas: 'provas', progresso: 'progresso' };
    $('#abas').innerHTML = [['hoje', 'hoje', 'Hoje'], ['aprender', 'livro', 'Aprender'], ['treinar', 'alvo', 'Treinar'], ['provas', 'prova', 'Provas'], ['progresso', 'graf', 'Progresso']].map(([r, i, t]) => `<a href="#/${r}" class="${ABA[nome || 'hoje'] === r ? 'on' : ''}">${ic(i)}<span>${t}</span></a>`).join('');
    try { await f(...arg.map(decodeURIComponent)); }
    catch (x) { console.error(x); tela(`${topo('Não abriu', '#/hoje')}<div class="card"><p>Este conteúdo não carregou. Se você está sem internet, baixe tudo em Ajustes quando tiver conexão.</p><p class="nota">${esc(x.message)}</p><a class="bt" href="#/hoje">Ir para Hoje</a></div>`); }
  }

  /* ---- medidas ---- */
  const provaAtual = () => N.e.cfg.prova;
  function mediaParte(id) { // só primeiras tentativas; as três últimas
    const l = Object.entries(N.e.conj).filter(([k, r]) => P.parteDe(k) === id && r.primeira).map(([, r]) => r.primeira).sort((a, b) => b.d - a.d).slice(0, 3);
    if (!l.length) return null; return { pct: Math.round((100 * l.reduce((s, r) => s + r.p, 0)) / l.reduce((s, r) => s + r.m, 0)), n: l.length };
  }
  function estimativa(prova) {
    const r = {}; let falta = 0;
    for (const hab of prova === 'TOEFL' ? ['leitura', 'escuta', 'escrita', 'fala'] : ['leitura', 'uso', 'escuta', 'escrita', 'fala']) {
      const ps = P.da(prova, hab).map(p => [p, mediaParte(p.id)]), com = ps.filter(([, m]) => m);
      if (!com.length) { r[hab] = null; falta++; continue; }
      const peso = ([p]) => p.min, x = com.reduce((s, q) => s + q[1].pct * peso(q), 0) / com.reduce((s, q) => s + peso(q), 0);
      r[hab] = { pct: Math.round(x), nota: N.escala(prova, hab, x), parcial: com.length < ps.length };
    }
    const v = Object.values(r).filter(Boolean); let geral = null;
    if (!falta) { const m = v.reduce((s, x) => s + x.nota, 0) / v.length; geral = prova === 'TOEFL' ? Math.round(m * 2) / 2 : Math.round(m); }
    return { hab: r, geral, falta, parcial: v.some(x => x.parcial) };
  }
  const licoesDe = prova => mapa.blocos.flatMap(b => b.licoes.filter(l => l.provas.includes(prova) && (prova !== 'CAE' || l.nivel === 'C1') && temLicao(l.id)));
  function gaps(prova) { // lições mais fracas primeiro
    return Object.entries(N.e.tags).filter(([id]) => LIC[id] && (!prova || LIC[id].provas.includes(prova))).map(([id, t]) => ({ id, f: N.forca(id), err: t.err, n: t.ok + t.err }))
      .filter(x => x.f !== null && x.f < N.CORTE).sort((a, b) => a.f - b.f || b.err - a.err);
  }
  const partePior = (prova, habs) => P.da(prova).filter(p => (!habs || habs.includes(p.hab)) && treinos(p.id).length).map(p => ({ p, m: mediaParte(p.id) })).sort((a, b) => (a.m?.pct ?? 55) - (b.m?.pct ?? 55) || (a.m?.n || 0) - (b.m?.n || 0))[0]?.p;
  const proximoConj = parte => treinos(parte).find(c => !N.e.conj[c.id]?.primeira && !N.e.conj[c.id]?.pulado) || treinos(parte).slice().sort((a, b) => (N.e.conj[a.id]?.melhor || 0) - (N.e.conj[b.id]?.melhor || 0))[0];
  function proximaLicao(prova) {
    const g = gaps(prova).find(x => !['ok', 'dominio', 'pulado'].includes(N.situacao(N.e.lic[x.id])) && temLicao(x.id)); if (g) return LIC[g.id];
    const ab = licoesDe(prova).filter(l => ['nova', 'andamento'].includes(N.situacao(N.e.lic[l.id]))); if (!ab.length) return null;
    // alterna os blocos para não passar semanas só em gramática
    const cont = {}; for (const l of licoesDe(prova)) if (['ok', 'dominio'].includes(N.situacao(N.e.lic[l.id]))) cont[l.bloco] = (cont[l.bloco] || 0) + 1;
    const tot = b => licoesDe(prova).filter(l => l.bloco === b).length;
    return ab.slice().sort((a, b) => (cont[a.bloco] || 0) / tot(a.bloco) - (cont[b.bloco] || 0) / tot(b.bloco) || mapa.blocos.findIndex(x => x.id === a.bloco) - mapa.blocos.findIndex(x => x.id === b.bloco) || a.ordem - b.ordem)[0];
  }
  const diasAte = d => Math.ceil((new Date(d + 'T12:00') - new Date()) / 86400000);
  function plano() { // fixa o plano no começo do dia para as tarefas não mudarem depois de feitas
    const h = N.hoje(), prova = provaAtual(), min = N.e.cfg.minutos;
    if (h.plano?.prova === prova && h.plano.min === min) return h.plano.l;
    const l = [], nRev = N.vencidos(N.e.erros).length, nVoc = N.vencidos(N.e.voc).length; let resta = min;
    const por = (o, m) => { l.push({ ...o, m }); resta -= m; };
    if (nRev) por({ ic: 'rev', t: 'Revisar erros', s: `${Math.min(nRev, 15)} questões do caderno`, href: '#/erros/rever' }, Math.min(12, 3 + nRev));
    por({ ic: 'carta', t: 'Vocabulário', s: nVoc ? `${nVoc} para revisar e palavras novas` : 'Palavras novas do nível', href: '#/vocab/sessao' }, min < 40 ? 8 : 12);
    const lic = proximaLicao(prova); if (lic) por({ ic: 'livro', t: lic.titulo, s: 'Lição, exercícios e teste', href: `#/licao/${lic.id}` }, 30);
    const usados = new Set(); for (const habs of [['leitura', 'uso'], ['escuta'], new Date().getDay() % 2 ? ['escrita'] : ['fala'], ['leitura', 'uso', 'escuta']]) {
      if (resta < 6) break;
      const p = P.da(prova).filter(p => habs.includes(p.hab) && !usados.has(p.id) && treinos(p.id).length).map(p => ({ p, m: mediaParte(p.id)?.pct ?? 55 })).sort((a, b) => a.m - b.m)[0]?.p; if (!p) continue;
      const c = proximoConj(p.id); usados.add(p.id); por({ ic: { escuta: 'ouvido', escrita: 'caneta', fala: 'mic' }[p.hab] || 'alvo', t: `${P.HAB[p.hab]} ${p.nome}`, s: `${p.desc}, ${p.min} min`, href: `#/conj/${c.id}` }, p.min);
    }
    if (ind.vocab.length + Object.keys(ind.licoes).length) { h.plano = { prova, min, l }; N.salvar(); }
    return l;
  }
  const marcarFeito = href => { (N.hoje().feitos ||= {})[href] = 1; N.salvar(); };
  function ritmo(prova) { // honestidade sobre o prazo
    const faltam = licoesDe(prova).filter(l => !['ok', 'dominio'].includes(N.situacao(N.e.lic[l.id]))).length, conjs = P.da(prova).reduce((s, p) => s + treinos(p.id).filter(c => !N.e.conj[c.id]?.primeira).length * p.min * 1.4, 0);
    const horas = Math.round((faltam * 35 + conjs) / 60), porDia = N.e.cfg.minutos * N.e.cfg.meta / 7, dias = Math.ceil((horas * 60) / porDia);
    return { faltam, horas, dias, ate: N.e.cfg.data ? diasAte(N.e.cfg.data) : null };
  }

  /* ---- Hoje ---- */
  const CRISTA = [[0, 118], [58, 103], [104, 108], [160, 80], [204, 86], [258, 48], [292, 55], [340, 17]];
  const yDe = x => { for (let i = 1; i < CRISTA.length; i++) if (x <= CRISTA[i][0]) { const [a, b] = [CRISTA[i - 1], CRISTA[i]]; return a[1] + ((x - a[0]) * (b[1] - a[1])) / (b[0] - a[0]); } return 17; };
  function montanha(prova, v) {
    const [mi, ma, ps] = { CAE: [142, 205, [[160, 'B2'], [180, 'C1'], [200, 'C2']]], CPE: [162, 225, [[180, 'C1'], [200, 'C2'], [220, 'A']]], TOEFL: [2, 6, [[4, 'B2'], [5, 'C1'], [6, 'C2']]] }[prova];
    const X = n => Math.max(4, Math.min(340, (340 * (n - mi)) / (ma - mi))), alvo = P.PROVAS[prova].alvo;
    return `<svg class="mt" viewBox="0 0 400 150" role="img" aria-label="Posição na escala da prova"><path d="M0 128 70 92l50 22 62-46 54 34 60-52 104 66v64H0Z" fill="#fff" opacity=".09"/><path d="M${CRISTA.map(p => p.join(' ')).join(' L')} L372 58 L400 74 V150 H0Z" fill="#fff" opacity=".17"/><path d="M${CRISTA.map(p => p.join(' ')).join(' L')}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/>
      ${ps.map(([n, r]) => { const x = X(n), y = yDe(x), m = n === alvo; return `<g><path d="M${x} ${y}V${y - 17}" stroke="${m ? '#ffc24d' : '#fff'}" stroke-width="2"/><path d="M${x} ${y - 17}h13l-4 4.500 4 4.500h-13Z" fill="${m ? '#ffc24d' : '#fff'}"/><text x="${x - 6}" y="${y + 22}" fill="#fff" font-size="13" font-weight="700" text-anchor="middle">${r}</text></g>`; }).join('')}
      ${v ? `<circle cx="${X(v)}" cy="${yDe(X(v))}" r="11" fill="#fff" opacity=".28"/><circle cx="${X(v)}" cy="${yDe(X(v))}" r="6" fill="#fff"/>` : ''}</svg>`;
  }
  T.hoje = async () => {
    const prova = provaAtual(), est = estimativa(prova), pr = P.PROVAS[prova], l = plano(), h = N.hoje(), feitos = h.feitos || {}, r = ritmo(prova), sem = N.semanaAtual(), novo = !Object.keys(N.e.tags).length;
    const dias = N.e.cfg.data ? diasAte(N.e.cfg.data) : null;
    tela(`<section class="hero ${pr.cls}"><div class="linha"><div class="provas" role="group" aria-label="Prova">${Object.keys(P.PROVAS).map(k => `<button class="${k === prova ? 'on' : ''}" data-a="prova" data-v="${k}">${{ CAE: 'C1', CPE: 'C2', TOEFL: 'TOEFL' }[k]}</button>`).join('')}</div><a href="#/ajustes" aria-label="Ajustes" style="color:#fff;width:44px;height:44px;display:grid;place-items:center">${ic('eng')}</a></div>
      <div style="margin-top:8px"><small>${esc(pr.nome)}${dias !== null ? dias >= 0 ? `, faltam ${dias} dias` : ', a data já passou' : ''}</small><p class="alt ${est.geral ? '' : 'nd'}">${est.geral ? String(est.geral).replace('.', ',') : 'sem nota'}</p><small>${est.geral ? `Estimativa, nível ${N.nivelDe(prova, est.geral)}${est.parcial ? '. Faltam partes para fechar a conta' : ''}` : `Faça ao menos um treino em cada habilidade. ${est.falta === 1 ? 'Falta 1' : `Faltam ${est.falta}`}.`}</small></div>${montanha(prova, est.geral)}</section>
      ${N.e.rascunho ? `<a class="faixa azul" href="#/sim/${N.e.rascunho.sim}">Você tem um simulado em andamento. <b>Continuar</b></a>` : ''}
      <div class="lado"><div><section class="card"><div class="linha"><h2>Plano de hoje</h2><span class="nota">${Math.round(h.min)} de ${N.e.cfg.minutos} min</span></div>${barra(Math.min(100, (100 * h.min) / N.e.cfg.minutos), false, 'var(--ok)')}
      <div>${novo ? passoL({ ic: 'alvo', t: 'Teste de entrada', s: 'Opcional, 16 questões, só sugere por onde começar', href: '#/entrada' }) : ''}${l.map(x => passoL({ ...x, feito: feitos[x.href] })).join('')}</div></section></div>
      <div><section class="card"><h2>Sessões prontas</h2><div class="acoes"><a class="bt sec" href="#/rapida">${ic('raio')}10 minutos</a><a class="bt" href="${(l.find(x => !feitos[x.href]) || l[0] || { href: '#/aprender' }).href}">Seguir o plano</a></div></section>
      <section class="card"><div class="linha"><h2>Semana</h2><span class="nota">${sem.filter(d => d.fez).length} de ${N.e.cfg.meta} dias, sequência de ${N.sequencia()}</span></div><div class="sem">${sem.map((d, i) => `<i class="${d.fez ? 'fez' : ''} ${d.hoje ? 'hj' : ''}">${'STQQSSD'[i]}</i>`).join('')}</div>
      <p class="nota">${r.faltam ? `Faltam ${r.faltam} lições e os treinos desta prova: cerca de ${r.horas} h. No seu ritmo, ${r.dias} dias.${r.ate !== null && r.dias > r.ate ? ' <b>Não cabe até a data da prova.</b> Aumente o tempo por dia ou mude a data em Ajustes.' : ''}` : 'Todas as lições desta prova concluídas.'}</p></section></div></div>`);
  };
  A.prova = el => { N.e.cfg.prova = el.dataset.v; N.salvar(); rota(); };

  /* ---- Aprender ---- */
  const feitas = b => b.licoes.filter(l => ['ok', 'dominio'].includes(N.situacao(N.e.lic[l.id]))).length;
  T.aprender = async () => {
    const nv = N.vencidos(N.e.voc).length, tot = ind.vocab.reduce((s, b) => s + b.n, 0);
    tela(`<header class="topo"><h1>Aprender<small>Tudo o que cai, com teste no fim de cada lição</small></h1></header>
      <a class="quadro" href="#/vocab" style="--c:var(--cume)"><div class="linha"><h2>Vocabulário C1 e C2</h2><span class="tag ${nv ? 'andamento' : ''}">${nv} para revisar</span></div><p class="sub">${tot.toLocaleString('pt-BR')} entradas com exemplo, ${Object.keys(N.e.voc).length} em estudo</p></a>
      <div class="grade">${mapa.blocos.map(b => { const t = b.licoes.filter(l => temLicao(l.id)).length, f = feitas(b); return `<a class="quadro" href="#/bloco/${b.id}"><div class="linha"><h2>${esc(b.nome)}</h2>${tag(N.situacao(N.e.bloco[b.id]) === 'nova' ? (f ? 'andamento' : 'nova') : N.situacao(N.e.bloco[b.id]))}</div><p class="sub">${f} de ${t} lições</p>${barra(t ? (100 * f) / t : 0)}</a>`; }).join('')}</div>`);
  };
  T.bloco = async id => {
    const b = mapa.blocos.find(x => x.id === id), r = N.e.bloco[id], ls = b.licoes.filter(l => temLicao(l.id));
    tela(`${topo(b.nome, '#/aprender', `${feitas(b)} de ${ls.length} lições concluídas`)}
      <div class="lista">${ls.map(l => { const s = N.situacao(N.e.lic[l.id]); return passoL({ ic: 'livro', feito: s === 'ok' || s === 'dominio', t: l.titulo, s: `${l.nivel} · ${l.cobre}`.replace(' · ', ', '), href: `#/licao/${l.id}`, fim: tag(s) }); }).join('') || '<p style="padding:16px 0">As lições deste bloco ainda não foram publicadas.</p>'}</div>
      ${ls.length ? `<section class="card"><div class="linha"><h2>Teste do bloco</h2>${tag(N.situacao(r))}</div><p class="sub">20 questões sorteadas das lições deste bloco. Conclui com 80%.${r?.primeira ? ` Primeira tentativa: ${r.primeira.pct}%. Melhor: ${r.melhor ?? 0}%.` : ''}</p><div class="acoes"><a class="bt" href="#/blocoteste/${id}">Fazer o teste</a>${btPular('bloco', id, `#/bloco/${id}`)}</div></section>` : ''}`);
  };
  T.licao = async (id, modo) => {
    if (modo === 'ex') return exercicios(id); if (modo === 'teste') return testeLicao(id);
    const j = await pegaLicao(id), l = LIC[id], r = (N.e.lic[id] ||= {}), s = N.situacao(r); r.lida ||= Date.now(); N.salvar(); const bl = mapa.blocos.find(b => b.id === l.bloco);
    tela(`${topo(l.titulo, `#/bloco/${l.bloco}`, `${bl.nome}, ${l.provas.map(p => P.PROVAS[p].nome).join(', ')}`)}
      <div class="linha">${tag(s)}<span class="nota">${r.primeira ? `Teste: 1ª tentativa ${r.primeira.pct}%, melhor ${r.melhor}%` : 'Conclui com 80% no teste'}</span></div>
      <section class="card licao"><div>${rico(j.intro)}</div></section>
      ${j.secoes.map(x => `<section class="card licao"><h2>${esc(x.t)}</h2><div>${x.p.map(rico).join('')}</div>${x.tab ? `<div class="rola"><table>${x.tab.map((l, i) => `<tr>${l.map(c => (i ? `<td>${linha(c)}</td>` : `<th>${linha(c)}</th>`)).join('')}</tr>`).join('')}</table></div>` : ''}${x.ex?.length ? `<div class="exs">${x.ex.map(e => `<div><p>${linha(e.en)}</p>${e.pt ? `<small>${linha(e.pt)}</small>` : ''}</div>`).join('')}</div>` : ''}</section>`).join('')}
      ${(j.modelos || []).map(m => `<section class="card licao"><h2>Modelo comentado ${esc(m.nivel)}</h2><p class="sub">${linha(m.tarefa)}</p><article class="leitura">${rico(m.texto)}</article><ul class="ponto">${m.notas.map(n => `<li>${linha(n)}</li>`).join('')}</ul></section>`).join('')}
      <section class="card licao"><h2>Erros de brasileiro</h2><div>${j.erros.map(e => `<div class="erro"><del>${linha(e.x)}</del><ins>${linha(e.v)}</ins><span class="sub">${linha(e.pq)}</span></div>`).join('')}</div></section>
      <section class="card licao"><h2>Na prova</h2><ul class="ponto">${j.prova.map(p => `<li>${linha(p)}</li>`).join('')}</ul></section>
      <section class="card"><h2>Agora prove que sabe</h2><p class="sub">Ler não conclui a lição. Faça os ${j.exercicios.length} exercícios e passe no teste.</p><div class="acoes"><a class="bt sec" href="#/licao/${id}/ex">Exercícios${r.ex ? ` (${r.ex.pct}%)` : ''}</a><a class="bt" href="#/licao/${id}/teste">Fazer o teste</a>${treinaLicao(id, 'sec')}${btPular('lic', id, `#/bloco/${l.bloco}`)}</div></section>`);
  };
  async function exercicios(id) {
    const j = await pegaLicao(id), l = LIC[id], its = j.exercicios.map((i, n) => ({ i: { ...i, licao: null }, k: `${id}#e${n}` }));
    C = { id, its, n: 0, p: 0, m: 0, est: { resp: {}, vistos: {}, sot: l.provas[0] === 'TOEFL' ? 'us' : 'gb', max: l.nivel === 'C2' ? 8 : 6, limite: P.PROVAS[l.provas[0]]?.toques || 2, dicas: true }, titulo: l.titulo, volta: `#/licao/${id}`, licao: id,
      fim() { const pct = N.pct(C.p, C.m); N.e.lic[id] = { ...N.e.lic[id], ex: { p: C.p, m: C.m, pct, d: Date.now() } }; N.salvar(); resultado({ titulo: 'Exercícios concluídos', p: C.p, m: C.m, texto: pct >= 80 ? 'Base firme. Vá para o teste.' : 'Reveja a explicação antes do teste: abaixo de 80% nos exercícios o teste costuma reprovar.', botoes: `<a class="bt" href="#/licao/${id}/teste">Fazer o teste</a><a class="bt sec" href="#/licao/${id}">Rever a lição</a>` }); } };
    umAUm();
  }
  /* Um item por vez, com correção na hora */
  function umAUm() {
    const { i, k, trecho, letras } = C.its[C.n], visto = C.est.vistos[k];
    tela(`${topo(C.titulo, C.volta, `${C.n + 1} de ${C.its.length}`)}${barra((100 * (C.n + (visto ? 1 : 0))) / C.its.length)}<section class="card" id="um">${I.item(i, k, C.est, { trecho, letras })}</section>`, { foco: true, pe: visto ? `<button class="bt" data-a="proximo">${C.n + 1 < C.its.length ? 'Próxima' : 'Ver resultado'}</button>` : `<button class="bt lim" data-a="naosei">Não sei</button><button class="bt" data-a="conferir">Conferir</button>` });
    if (!visto) $('#um .lac')?.focus({ preventScroll: true });
  }
  A.conferir = (el, forca) => {
    const { i, k } = C.its[C.n]; if (forca !== true && I.vazio(C.est.resp[k])) return aviso('Responda antes de conferir, ou toque em Não sei.');
    const r = I.corrige(i, C.est.resp[k], C.est.max); C.p += r.p; C.m += r.m; C.est.vistos[k] = true; Voz.calar();
    C.revisao ? N.revisarErro(k, r.p === r.m) : N.responder(k, C.licao || i.licao, r.p === r.m); N.salvar(); umAUm(); scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };
  A.naosei = () => A.conferir(null, true);
  A.proximo = () => { if (++C.n < C.its.length) umAUm(); else C.fim(); };
  function resultado({ titulo, p, m, texto = '', erros = null, botoes = '', extra = '', volta = '#/hoje' }) {
    const x = N.pct(p, m);
    tela(`${topo(titulo, volta)}<section class="card"><p class="nota-g ${x >= 80 ? 'bom' : 'ruim'}">${x}%</p><p>${p} de ${m} pontos. ${x >= 90 ? '<b>Domínio.</b>' : x >= 80 ? '<b>Concluído.</b> Mire 90%.' : '<b>Ainda não.</b> O mínimo é 80%.'}</p>${barra(x, true, cor(x))}${texto ? `<p class="sub">${texto}</p>` : ''}${extra}<div class="acoes">${botoes}</div></section>${erros ? estude(erros) : ''}`, {});
  }
  const estude = erros => { const l = Object.entries(erros).filter(([id]) => LIC[id]).sort((a, b) => b[1] - a[1]); return l.length ? `<section class="card"><h2>O que estudar agora</h2><div>${l.map(([id, n]) => passoL({ ic: 'livro', t: LIC[id].titulo, s: `${n} ${n === 1 ? 'erro' : 'erros'} neste conteúdo${N.e.lic[id]?.pulado ? '. Você pulou esta lição' : ''}`, href: `#/licao/${id}` })).join('')}</div><p class="nota">As questões erradas foram para o caderno e voltam em dias espaçados.</p></section>` : ''; };

  /* Lista de itens corrigida no fim: teste de lição, de bloco e de entrada */
  /* Limite de palavras da transformação: 6 no C1, 8 no C2, também quando os níveis se misturam */
  const limDe = k => { const a = k.split('#')[0]; return LIC[a] ? (LIC[a].nivel === 'C2' ? 8 : 6) : P.PROVAS[P.PARTES[P.parteDe(a)]?.prova]?.limite || 8; };
  const comLim = its => its.map(x => ({ ...x, i: { ...x.i, lim: limDe(x.k) } }));
  /* Da lição de volta ao treino: a parte que mais cobra este conteúdo, primeiro a da prova escolhida */
  const HABLIC = { g: ['uso'], u: ['uso', 'leitura'], r: ['leitura'], l: ['escuta'], w: ['escrita'], s: ['fala'] };
  const treinaLicao = (id, cls) => [...new Set([...Object.values(P.PARTES).filter(p => p.licao === id).map(p => p.id), ...(ind.cobra?.[id] || []), `${LIC[id].nivel === 'C2' ? 'cpe' : 'cae'}-${{ g: 'rue4', u: 'rue1', r: 'rue5', l: 'l3', w: 'w1', s: 's1' }[id[0]]}`])].filter(p => treinos(p).length && HABLIC[id[0]].includes(P.PARTES[p].hab))
    .sort((a, b) => (P.PARTES[b].prova === provaAtual()) - (P.PARTES[a].prova === provaAtual())).slice(0, 1).map(p => `<a class="bt ${cls}" href="#/conj/${proximoConj(p).id}">Treinar: ${esc(P.PARTES[p].nome)}</a>`).join('');
  function prova(o) { C = o; C.its = comLim(C.its); C.est ||= { resp: {}, sot: 'gb', max: 8, limite: 2 }; C.ini = Date.now();
    tela(`${topo(C.titulo, C.volta, C.sub)}<section class="card">${C.its.map(({ i, k }, n) => I.item(i, k, C.est, { num: n + 1 })).join('')}</section>`, { foco: true, pe: `${C.pular || ''}<button class="bt" data-a="corrigirProva">Corrigir</button>` }); }
  A.corrigirProva = async () => {
    const vaz = C.its.filter(({ k }) => I.vazio(C.est.resp[k])).length; if (vaz && !await perguntar('Corrigir agora?', `${vaz} ${vaz === 1 ? 'questão está' : 'questões estão'} sem resposta e ${vaz === 1 ? 'contará' : 'contarão'} como erro.`, 'Corrigir')) return;
    let p = 0, m = 0; const erros = {}, porLic = {}; C.est.fim = true;
    for (const { i, k } of C.its) { const r = I.corrige(i, C.est.resp[k], C.est.max); p += r.p; m += r.m; const ok = r.p === r.m; N.responder(k, i.licao, ok); if (!ok) erros[i.licao] = (erros[i.licao] || 0) + 1; (porLic[i.licao] ||= []).push(ok); }
    Voz.calar(); C.fim(p, m, erros, porLic); const corr = `<section class="card"><h2>Correção</h2>${C.its.map(({ i, k }, n) => I.item(i, k, C.est, { num: n + 1 })).join('')}</section>`; $('#app').insertAdjacentHTML('beforeend', corr);
  };
  async function testeLicao(id) {
    const j = await pegaLicao(id), l = LIC[id], its = N.embaralhar(j.teste.map((i, n) => ({ i: { ...i, licao: id }, k: `${id}#t${n}` }))).slice(0, 10);
    prova({ titulo: 'Teste da lição', sub: l.titulo, volta: `#/licao/${id}`, its, est: { resp: {}, sot: l.provas[0] === 'TOEFL' ? 'us' : 'gb', max: l.nivel === 'C2' ? 8 : 6, limite: P.PROVAS[l.provas[0]]?.toques || 2 }, pular: btPular('lic', id, `#/bloco/${l.bloco}`),
      fim(p, m) { const ant = N.e.lic[id]?.ultima, livre = ant && ant.pct < 80 && !(N.e.lic[id].melhor >= 80) ? ant.d + 36e5 : 0; // refazer na hora mede memória, não domínio
        if (Date.now() < livre) return resultado({ titulo: l.titulo, volta: `#/bloco/${l.bloco}`, p, m, texto: `Valeu como treino. Para concluir a lição, refaça depois das ${new Date(livre).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}: repetir na hora mede memória, não domínio.`, botoes: `<a class="bt" href="#/licao/${id}">Rever a lição</a>${treinaLicao(id, 'sec')}` });
        const r = N.nota(N.e.lic, id, p, m), x = N.pct(p, m); if (x >= 80) { if (r.n === 1 || r.melhor === x) N.hoje().lic++; marcarFeito(`#/licao/${id}`); } const prox = proximaLicao(provaAtual());
        resultado({ titulo: l.titulo, volta: `#/bloco/${l.bloco}`, p, m, texto: r.n > 1 ? `Primeira tentativa: ${r.primeira.pct}%. É ela que vale no diagnóstico.` : 'Primeira tentativa registrada.', botoes: x >= 80 ? `${treinaLicao(id, '')}${prox ? `<a class="bt sec" href="#/licao/${prox.id}">Próxima: ${esc(prox.titulo)}</a>` : ''}<a class="bt sec" href="#/hoje">Hoje</a>` : `<a class="bt" href="#/licao/${id}">Rever a lição</a><button class="bt sec" data-a="refazer">Refazer o teste</button>` }); } });
  }
  A.refazer = () => rota();
  T.blocoteste = async id => {
    const b = mapa.blocos.find(x => x.id === id), ls = N.embaralhar(b.licoes.filter(l => temLicao(l.id))); let its = [];
    for (const l of ls) { const j = await pegaLicao(l.id); its.push(...N.embaralhar(j.teste.map((i, n) => ({ i: { ...i, licao: l.id }, k: `${l.id}#t${n}` }))).slice(0, Math.max(1, Math.ceil(20 / ls.length)))); }
    prova({ titulo: 'Teste do bloco', sub: b.nome, volta: `#/bloco/${id}`, its: N.embaralhar(its).slice(0, 20), pular: btPular('bloco', id, `#/bloco/${id}`), fim(p, m, erros) { N.nota(N.e.bloco, id, p, m); resultado({ titulo: b.nome, volta: `#/bloco/${id}`, p, m, erros, botoes: `<a class="bt" href="#/bloco/${id}">Voltar ao bloco</a>` }); } });
  };
  T.entrada = async () => {
    const pega = (id, n) => { const b = mapa.blocos.find(x => x.id === id); return N.embaralhar((b?.licoes || []).filter(l => temLicao(l.id))).slice(0, n); }; const its = [];
    for (const l of [...pega('g1', 5), ...pega('u1', 3), ...pega('g2', 5), ...pega('u2', 3)]) { const j = await pegaLicao(l.id), n = Math.floor(Math.random() * j.teste.length); its.push({ i: { ...j.teste[n], licao: l.id }, k: `${l.id}#t${n}` }); }
    prova({ titulo: 'Teste de entrada', sub: 'Opcional. Todo o conteúdo continua aberto', volta: '#/hoje', its, fim(p, m, erros) { const c = { C1: [0, 0], C2: [0, 0] }; for (const { i, k } of C.its) { const r = I.corrige(i, C.est.resp[k], C.est.max), v = c[LIC[i.licao].nivel]; v[0] += r.p; v[1] += r.m; }
      const c1 = N.pct(...c.C1), c2 = N.pct(...c.C2); delete N.hoje().plano; N.salvar(); resultado({ titulo: 'Por onde começar', p, m, erros, texto: `Nas questões de C1 você fez ${c1}%${c.C2[1] ? ` e nas de C2, ${c2}%` : ''}. ${c1 < 80 ? 'Comece pelas lições de C1 em que errou.' : c.C2[1] && c2 < 80 ? 'Base de C1 boa nesta amostra. Alterne revisão de C1 com lições de C2.' : 'Vá direto para o treino por parte e os simulados.'} São poucas questões: é uma sugestão, não um nivelamento.`, botoes: '<a class="bt" href="#/hoje">Ver o plano</a>' }); } });
  };

  /* ---- Treinar por parte ---- */
  T.treinar = async () => {
    const pr = provaAtual(), habs = [...new Set(P.da(pr).map(p => p.hab))];
    tela(`<header class="topo"><h1>Treinar<small>${esc(P.PROVAS[pr].nome)}, parte por parte</small></h1></header><div class="abas2">${Object.entries(P.PROVAS).map(([k, v]) => `<button class="mini ${k === pr ? 'on' : ''}" data-a="prova" data-v="${k}">${esc(v.nome)}</button>`).join('')}</div>
      ${habs.map(h => `<section class="lista"><h2 style="padding:16px 0 4px">${P.HAB[h]}</h2>${pr !== 'TOEFL' && h === 'leitura' ? '<p class="nota">Na prova, leitura e Use of English são um caderno só. As Parts 2, 3 e 4 estão logo abaixo, em Use of English, porque a nota delas é separada.</p>' : ''}${P.da(pr, h).map(p => { const m = mediaParte(p.id), t = treinos(p.id), f = t.filter(c => (N.e.conj[c.id]?.melhor || 0) >= 80).length; return passoL({ ic: { escuta: 'ouvido', escrita: 'caneta', fala: 'mic' }[h] || 'alvo', t: pr === 'TOEFL' ? p.nome : `${p.nome}: ${p.desc}`, s: t.length ? `${f} de ${t.length} conjuntos concluídos` : 'Ainda sem conjuntos', href: `#/parte/${p.id}`, fim: m ? `<b style="color:${cor(m.pct)}">${m.pct}%</b>` : '' }); }).join('')}</section>`).join('')}`);
  };
  T.parte = async id => {
    const p = P.PARTES[id], t = treinos(id), m = mediaParte(id), dupla = /^(cae-s[234]|cpe-s[23])$/.test(id);
    tela(`${topo(`${p.nome}${p.prova === 'TOEFL' ? '' : `: ${p.desc}`}`, '#/treinar', `${P.PROVAS[p.prova].nome}, ${P.HAB[p.hab]}`)}
      <section class="card"><p>${esc(p.instr)}</p><div class="linha"><span class="sub">Tempo sugerido: ${p.min} min</span>${m ? `<span class="sub">Primeiras tentativas: <b>${m.pct}%</b></span>` : ''}</div><div class="acoes">${temLicao(p.licao) ? `<a class="bt sec" href="#/licao/${p.licao}">Aprender a estratégia</a>` : ''}${t.length ? `<a class="bt" href="#/conj/${proximoConj(id).id}">Próximo treino</a>` : ''}${dupla && t.length ? `<a class="bt sec" href="#/dupla/${id}">${ic('dupla')}Modo dupla</a>` : ''}</div>${p.hab === 'escuta' ? '<p class="nota">O áudio é a voz sintética do seu aparelho: mais limpa que a da prova, sem hesitação nem ruído. Nota alta aqui não garante a mesma nota lá. Ouça inglês real toda semana e meça com as provas oficiais.</p>' : /^c.e-s2$/.test(id) ? '<p class="nota">Aqui as fotos vêm descritas em texto. Na prova você só vê a imagem: treine também com fotos de verdade, especulando sobre quem são, o que sentem e por quê.</p>' : ''}</section>
      <div class="lista">${t.map((c, n) => { const r = N.e.conj[c.id], s = N.situacao(r); return passoL({ ic: 'alvo', feito: s === 'ok' || s === 'dominio', t: `${n + 1}. ${c.titulo}`, s: r?.primeira ? `1ª tentativa ${r.primeira.pct}%, melhor ${r.melhor}%` : 'Ainda não feito', href: `#/conj/${c.id}`, fim: tag(s) }); }).join('') || '<p style="padding:16px 0">Nenhum conjunto publicado ainda.</p>'}</div>`);
  };
  const relogio = (seg, txt) => `<div class="relogio" id="rel"><span>${esc(txt)}</span><b data-ini="${Date.now()}" data-seg="${seg}">${mmss(seg)}</b></div>`;
  const mmss = s => `${s < 0 ? '+' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;
  function correr(aoFim) { clearInterval(C.rel); const c = C; C.rel = setInterval(() => { const b = $('#rel b'); if (!b || C !== c) return clearInterval(c.rel); const s = Math.round(+b.dataset.seg - (Date.now() - b.dataset.ini) / 1000); b.textContent = mmss(s); $('#rel').classList.toggle('fim', s < 60); if (s <= 0 && aoFim) { clearInterval(c.rel); aoFim(); } }, 500); }
  T.conj = async id => {
    const p = P.PARTES[P.parteDe(id)], j = await conj(id), pr = P.PROVAS[p.prova];
    if (p.hab === 'fala' || (p.hab === 'escrita' && p.id !== 'toefl-frase')) return T.producao(id, j, p);
    C = { conjunto: j, ini: Date.now(), volta: `#/parte/${p.id}`, est: { resp: {}, sot: pr.sot, max: pr.limite, limite: pr.toques } };
    tela(`${topo(j.titulo, C.volta, `${pr.nome}, ${p.nome}`)}${relogio(p.min * 60, 'Tempo sugerido')}<p class="sub">${esc(p.instr)}</p>${j.blocos.map((_, b) => I.bloco(j, b, C.est)).join('')}`, { foco: true, largo: true, pe: `${btPular('conj', id, C.volta)}<button class="bt" data-a="corrigirConj">Corrigir</button>` });
    correr();
  };
  A.corrigirConj = async () => {
    const j = C.conjunto, vaz = j.blocos.flatMap((b, bi) => b.itens.map((_, q) => `${j.id}#${bi}.${q}`)).filter(k => I.vazio(C.est.resp[k])).length;
    if (vaz && !await perguntar('Corrigir agora?', `${vaz} sem resposta. Na prova, resposta errada não desconta: chute antes de entregar.`, 'Corrigir')) return;
    Voz.calar(); clearInterval(C.rel); C.est.fim = true; const seg = Math.round((Date.now() - C.ini) / 1000), { p, m, erros } = I.pontuar(j, C.est), r = N.nota(N.e.conj, j.id, p, m, { seg }), x = N.pct(p, m), part = P.PARTES[P.parteDe(j.id)];
    N.hoje().conj++; marcarFeito(`#/conj/${j.id}`); const prox = proximoConj(part.id);
    tela(`${topo(j.titulo, C.volta, 'Correção')}<section class="card"><p class="nota-g ${x >= 80 ? 'bom' : 'ruim'}">${x}%</p><p>${p} de ${m} pontos em ${mmss(seg)} (sugerido ${part.min}:00). ${x >= 90 ? '<b>Domínio.</b>' : x >= 80 ? '<b>Concluído.</b>' : '<b>Abaixo dos 80%.</b>'}</p>${barra(x, true, cor(x))}<p class="nota">${r.n === 1 ? 'Primeira tentativa: é a que conta na estimativa.' : `Tentativa ${r.n}. Na estimativa vale a primeira: ${r.primeira.pct}%.`}</p></section>${estude(erros)}${j.blocos.map((_, b) => I.bloco(j, b, C.est)).join('')}`, { foco: true, largo: true, pe: `<a class="bt lim" href="${C.volta}">Voltar</a><a class="bt" href="${prox && prox.id !== j.id ? `#/conj/${prox.id}` : '#/hoje'}">${prox && prox.id !== j.id ? 'Próximo treino' : 'Hoje'}</a>` });
  };

  /* ---- Caderno de erros e sessão rápida ---- */
  async function itemDe(k) {
    const [a, b] = k.split('#');
    if (/^[et]\d+$/.test(b)) { const j = await pegaLicao(a), i = (b[0] === 'e' ? j.exercicios : j.teste)[+b.slice(1)]; return i && { i: { ...i, licao: a }, k }; }
    const j = await conj(a), [bi, q] = b.split('.').map(Number), bl = j.blocos[bi], i = bl?.itens[q]; if (!i) return null;
    const trecho = I.trechoDe(bl, i), letras = (i.t2 ? bl.op2 : bl.op || bl.textos || []).map(o => o.r); let ctx = trecho;
    if (!trecho && bl.textos) ctx = `<details><summary>Ver o texto</summary>${bl.textos.map(t => `<p><b>${esc(t.r)}</b> ${linha(t.t)}</p>`).join('')}</details>`;
    if (i.tipo === 'match' && bl.op) ctx += `<details open><summary>Opções</summary>${(i.t2 ? bl.op2 : bl.op).map(o => `<p><b>${o.r}</b> ${linha(o.t)}</p>`).join('')}</details>`;
    return { i: bl.audio ? { ...i, audio: i.tipo === 'match' && /l4$/.test(P.parteDe(a)) ? [bl.audio[q % 5]] : bl.audio } : i, k, trecho: ctx, letras };
  }
  async function rever(ks, fim) { const its = []; for (const k of ks) { try { const x = await itemDe(k); if (x) its.push(x); else delete N.e.erros[k]; } catch { /* arquivo fora do aparelho: tenta outro dia */ } }
    if (!its.length) return fim(0, 0); C = { its: comLim(its), n: 0, p: 0, m: 0, revisao: true, titulo: 'Revisar erros', volta: '#/hoje', est: { resp: {}, vistos: {}, sot: provaAtual() === 'TOEFL' ? 'us' : 'gb', max: 8, limite: 2 }, fim() { const { p, m } = C; fim(p, m); } }; umAUm(); }
  T.erros = async modo => {
    const t = Object.entries(N.e.erros), v = N.vencidos(N.e.erros);
    if (modo === 'rever') return rever((v.length ? v : t.map(([k]) => k)).slice(0, 15), (p, m) => { marcarFeito('#/erros/rever'); m ? resultado({ titulo: 'Revisão concluída', p, m, botoes: '<a class="bt" href="#/hoje">Hoje</a>' }) : ir('#/erros'); });
    const por = {}; for (const [, c] of t) por[c.licao] = (por[c.licao] || 0) + 1;
    tela(`${topo('Caderno de erros', '#/progresso', `${t.length} questões, ${v.length} para hoje`)}${t.length ? `<section class="card"><p>Cada questão sai do caderno depois de quatro acertos em dias espaçados.</p><a class="bt" href="#/erros/rever">Revisar ${Math.min(15, v.length || t.length)} agora</a></section>${estude(por)}` : '<section class="card"><p>Nada aqui ainda. As questões que você errar entram sozinhas.</p><a class="bt" href="#/treinar">Treinar</a></section>'}`);
  };
  T.rapida = async () => rever(N.vencidos(N.e.erros).slice(0, 6), () => sessaoVoc('', 12));

  /* ---- Vocabulário ---- */
  const TIPOS = { collocations: 'Collocations', phrasal: 'Phrasal verbs', idioms: 'Idioms', academic: 'Acadêmico', formacao: 'Formação de palavras', geral: 'Geral' };
  let filtro = { tipo: '', nivel: '' };
  T.vocab = async (modo, id) => {
    if (modo === 'sessao') return sessaoVoc(id || '', 24);
    const l = ind.vocab.filter(b => (!filtro.tipo || b.tipo === filtro.tipo) && (!filtro.nivel || b.nivel === filtro.nivel)), v = N.vencidos(N.e.voc).length, est = b => Object.keys(N.e.voc).filter(k => k.startsWith(b + ':')).length;
    const chip = (c, val, t) => `<button class="mini ${filtro[c] === val ? 'on' : ''}" data-a="filtro" data-c="${c}" data-v="${val}">${t}</button>`;
    tela(`${topo('Vocabulário', '#/aprender', `${v} para revisar hoje`)}<section class="card"><p>Revisão espaçada: o que você erra volta logo, o que acerta demora.</p><a class="bt" href="#/vocab/sessao">Estudar agora</a></section>
      <div class="abas2">${chip('nivel', '', 'C1 e C2')}${chip('nivel', 'C1', 'C1')}${chip('nivel', 'C2', 'C2')}</div><div class="abas2">${chip('tipo', '', 'Todos')}${Object.entries(TIPOS).map(([k, t]) => chip('tipo', k, t)).join('')}</div>
      <div class="lista">${l.map(b => passoL({ ic: 'carta', t: b.nome, s: `${b.nivel}, ${est(b.baralho)} de ${b.n} em estudo`, href: `#/vocab/sessao/${b.baralho}` })).join('') || '<p style="padding:16px 0">Nenhum baralho com este filtro.</p>'}</div>`);
  };
  A.filtro = el => { filtro[el.dataset.c] = el.dataset.v; rota(); };
  async function sessaoVoc(bar, max) {
    const alvo = bar ? ind.vocab.filter(b => b.baralho === bar) : ind.vocab, porId = Object.fromEntries(ind.vocab.map(b => [b.baralho, b])), fila = [], itens = async b => (await json(b.arq)).itens;
    for (const k of N.vencidos(N.e.voc)) { if (fila.length >= max) break; const [b, ...t] = k.split(':'); if ((bar && b !== bar) || !porId[b]) continue; const i = (await itens(porId[b])).find(x => x.t === t.join(':')); if (i) fila.push({ k, i }); }
    const nivel = provaAtual() === 'CAE' ? 'C1' : 'C2', ordem = bar ? alvo : N.embaralhar(alvo).sort((a, b) => (b.nivel === nivel) - (a.nivel === nivel)); let novas = Math.min(10, max - fila.length);
    for (const b of ordem) { if (novas <= 0) break; const n = (await itens(b)).filter(x => !N.e.voc[`${b.baralho}:${x.t}`]).slice(0, bar ? novas : Math.min(4, novas)); fila.push(...n.map(i => ({ k: `${b.baralho}:${i.t}`, i, nova: true }))); novas -= n.length; }
    if (!fila.length) { marcarFeito('#/vocab/sessao'); return tela(`${topo('Vocabulário', '#/vocab')}<section class="card"><h2>Nada para revisar agora</h2><p>Volte amanhã ou escolha outro baralho.</p><a class="bt" href="#/vocab">Ver baralhos</a></section>`); }
    C = { fila, n: 0, ok: 0, tot: fila.length }; carta();
  }
  function carta(virada = false) {
    const { k, i, nova } = C.fila[C.n], c = N.e.voc[k], produz = (c?.reps || 0) > 0, prev = n => { const d = N.passo(c || {}, n).int; return n === 0 ? '10 min' : d < 1.5 ? '1 dia' : `${Math.round(d)} dias`; };
    const ex = linha(i.ex), buraco = linha(i.ex.replace(/\*\*(.+?)\*\*/g, '______'));
    tela(`${topo('Vocabulário', '#/vocab', `${C.n + 1} de ${C.fila.length}`)}${barra((100 * C.n) / C.fila.length)}<section class="card carta">${nova ? '<span class="tag andamento">nova</span>' : ''}
      ${virada ? `<p class="t">${esc(i.t)}</p><p><b>${esc(i.pt)}</b></p><p class="sub">${esc(i.def)}</p><p class="ex">${ex}</p>${i.n ? `<p class="nota">${linha(i.n)}</p>` : ''}<button class="mini" data-a="ouvirCarta">${ic('play')}Ouvir</button>` : produz ? `<p class="ex">${buraco}</p><p class="sub">${esc(i.pt)}</p><p class="nota">Diga a expressão em voz alta antes de virar.</p>` : `<p class="t">${esc(i.t)}</p><p class="nota">O que significa? Pense num exemplo.</p>`}</section>`,
      { foco: true, pe: virada ? `<div class="notas4">${[['Errei', 0], ['Difícil', 1], ['Bom', 2], ['Fácil', 3]].map(([t, n]) => `<button class="n${n}" data-a="notaCarta" data-v="${n}">${t}<small>${prev(n)}</small></button>`).join('')}</div>` : '<button class="bt" data-a="virar">Mostrar</button>' });
  }
  A.virar = () => carta(true);
  A.ouvirCarta = () => { const { i } = C.fila[C.n]; Voz.tocar([{ v: 'F1', t: i.t.replace(/\bsb\b/g, 'somebody').replace(/\bsth\b/g, 'something') }, { v: 'F1', t: i.ex }], P.PROVAS[provaAtual()].sot); };
  A.notaCarta = el => { Voz.calar(); const x = C.fila[C.n], n = +el.dataset.v; N.e.voc[x.k] = N.passo(N.e.voc[x.k] || {}, n); N.hoje().voc++; if (n) C.ok++; else if (!x.rep) C.fila.push({ ...x, rep: true, nova: false }); N.salvar(); if (++C.n < C.fila.length) return carta(); marcarFeito('#/vocab/sessao');
    tela(`${topo('Vocabulário', '#/vocab')}<section class="card"><h2>Sessão concluída</h2><p>${C.tot} cartões, ${C.ok} lembrados.</p><div class="acoes"><a class="bt" href="#/hoje">Hoje</a><a class="bt sec" href="#/vocab/sessao">Mais uma sessão</a></div></section>`); };

  /* ---- ações das questões ---- */
  const grava = (k, v) => { C.est.resp[k] = v; C.aoResponder?.(); };
  function redesenha(k) { // troca só o item tocado
    const el = document.querySelector(`[data-q="${CSS.escape(k)}"].q`); if (!el) return; const it = C.its?.find(x => x.k === k); let i = it?.i, letras = it?.letras, num = el.querySelector('.q-n')?.textContent || '';
    if (!i) { const [cid, r] = k.split('#'), [b, q] = r.split('.').map(Number), bl = (C.conjuntos?.[cid] || C.conjunto).blocos[b]; i = bl.itens[q]; letras = (i.t2 ? bl.op2 : bl.op || bl.textos || []).map(o => o.r); }
    el.outerHTML = I.item(i, k, C.est, { num, trecho: it?.trecho, letras });
  }
  A.op = el => { const { k, v, s } = el.dataset; grava(k, s ? v : +v); for (const b of el.parentElement.children) { const on = b === el; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); } const inl = document.querySelector(`.lac-b[data-q="${CSS.escape(k)}"]`); if (inl) inl.lastChild.textContent = el.querySelector('span').textContent; };
  A.por = el => { const { k, v } = el.dataset; grava(k, [...(C.est.resp[k] || []), +v]); redesenha(k); };
  A.tirar = el => { const { k, v } = el.dataset; grava(k, (C.est.resp[k] || []).filter((_, n) => n !== +v)); redesenha(k); };
  A.ir = el => { const q = document.querySelector(`.q[data-q="${CSS.escape(el.dataset.q)}"]`); q?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  A.vista = el => { const b = el.closest('.bloco'); b.dataset.vista = el.dataset.v; (C.est.vista ||= {})[b.dataset.b] = el.dataset.v; if (b.getBoundingClientRect().top < 0) b.scrollIntoView({ block: 'start' }); };
  A.tocar = async el => {
    const id = el.dataset.id, s = I.sons.get(id), cx = document.getElementById(`toca-${id}`), c = C;
    if (cx.classList.contains('on')) { if (!c.est.fim && !c.est.vistos?.[id]) return aviso('Na prova o áudio não para. Deixe tocar até o fim.'); Voz.calar(); return; }
    if (document.querySelector('.toca.on')) return aviso('Espere o áudio atual terminar.');
    if (!Voz.tem || !Voz.lista().length) aviso('Este aparelho não informou voz em inglês. Veja Ajustes, Testar aparelho.');
    const conta = !c.est.fim; cx.classList.add('on'); cx.querySelector('.toca-b').innerHTML = ic('stop'); const bar = cx.querySelector('.barra i'); bar.style.width = '0';
    const r = await Voz.tocar(s.falas, s.sot, { ritmo: +el.dataset.r || 1, aoAvancar: x => { bar.style.width = `${x * 100}%`; } });
    if (r === 'mudo') aviso('O aparelho não falou. A escuta não foi descontada.'); else if (conta) c.est.toques[id] = (c.est.toques[id] || 0) + 1;
    if (C !== c || !cx.isConnected) return; const tmp = document.createElement('div'); tmp.innerHTML = I.tocador(id, s.falas, c.est, cx.querySelector('b').textContent); cx.replaceWith(tmp.firstElementChild); c.aoResponder?.();
  };

  document.addEventListener('click', x => { N.pulso(); const el = x.target.closest('[data-a]'); if (el && !el.disabled && A[el.dataset.a]) { x.preventDefault(); A[el.dataset.a](el); } });
  document.addEventListener('input', x => { const k = x.target.dataset?.k; N.pulso(); if (k && C?.est) grava(k, x.target.value); });
  document.addEventListener('keydown', x => { if (x.key === 'Enter' && x.target.matches('.lac')) { x.preventDefault(); if (C?.its && C.n !== undefined) (C.est.vistos[C.its[C.n].k] ? A.proximo : A.conferir)(); else { const l = [...document.querySelectorAll('.lac:not(:disabled)')], n = l[l.indexOf(x.target) + 1]; n ? n.focus() : x.target.blur(); } } });
  addEventListener('hashchange', rota);
  document.addEventListener('visibilitychange', () => { if (document.hidden) N.salvar(); });

  async function iniciar() {
    try {
      const v = await fetch('content/indice.json'); ind = await v.json(); mapa = await (await fetch(`content/mapa.json?v=${ind.arquivos['mapa.json']?.h || 0}`)).json();
      for (const b of mapa.blocos) for (const l of b.licoes) { l.bloco = b.id; LIC[l.id] = l; }
    } catch (x) { console.error(x); return tela('<section class="card"><h1>Sem conteúdo</h1><p>Na primeira vez o app precisa de internet. Conecte e abra de novo.</p><button class="bt" onclick="location.reload()">Tentar de novo</button></section>'); }
    navigator.storage?.persist?.(); rota(); App.offline?.registrar();
  }
  window.App = { $, T, A, iniciar, aviso, tela, pe, topo, tag, barra, passoL, cor, perguntar, btPular, ir, rota, json, conj, treinos, temLicao, licao: id => LIC[id], mediaParte, estimativa, licoesDe, gaps, partePior, proximoConj, marcarFeito, resultado, estude, relogio, mmss, correr, diasAte, provaAtual, get C() { return C; }, set C(v) { C = v; }, get ind() { return ind; }, get mapa() { return mapa; }, travar: f => { travado = f; } };
})();
