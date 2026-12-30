/* Escrita, fala, pacote de correção e modo dupla. Nada aqui usa IA paga: o app monta o texto, a pessoa cola no chat dela. */
(function () {
  const { T, A, $, tela, topo, aviso, relogio, mmss } = App, { esc, linha, rico, ic } = I;
  const palavras = t => (String(t || '').trim().match(/\S+/g) || []).length;
  let P0 = null; // tarefa em curso: { conj, parte, bi, falas, texto }
  const rascunhoK = (id, bi) => `apice.rasc.${id}.${bi}`;
  const ler = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, por = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };

  T.producao = async (id, j, p) => {
    const ja = N.e.prod.filter(x => x.conj === id), hist = ja.length ? `<section class="card"><h2>Suas respostas</h2>${ja.map(x => App.passoL({ ic: x.pct === undefined ? 'caneta' : 'ok', t: new Date(x.d).toLocaleDateString('pt-BR'), s: x.pct === undefined ? 'Falta colar a correção' : `${x.pct}%`, href: `#/correcao/${x.id}` })).join('')}</section>` : '';
    if (p.hab === 'escrita' && j.blocos.length > 1) return tela(`${topo(j.titulo, `#/parte/${p.id}`, 'Escolha uma tarefa, como na prova')}${j.blocos.map((b, n) => `<section class="card"><span class="tag">${esc(b.itens[0].genero)}</span><div>${rico(b.ctx)}</div><a class="bt" href="#/escrever/${id}/${n}">Escrever esta</a></section>`).join('')}${hist}<div>${App.btPular('conj', id, `#/parte/${p.id}`)}</div>`);
    if (p.hab === 'escrita') return escrever(id, 0, hist);
    falar(id, j, p, hist);
  };
  T.escrever = (id, bi) => escrever(id, +bi);
  const enunciado = b => `<section class="card licao"><div>${rico(b.ctx)}</div>${(b.textos || []).map(t => `<article class="leitura">${t.r ? `<p class="sub"><b>${esc(t.r)}</b></p>` : ''}${rico(t.t)}</article>`).join('')}</section>`;
  async function escrever(id, bi, hist = '') {
    const j = await App.conj(id), p = P.PARTES[P.parteDe(id)], b = j.blocos[bi], i = b.itens[0]; App.C = { ini: Date.now(), est: { resp: {} } };
    P0 = { conj: j, parte: p, bi, item: i, ini: Date.now() };
    tela(`${topo(j.titulo, `#/parte/${p.id}`, `${P.PROVAS[p.prova].nome}, ${i.genero}`)}${relogio(i.tempo * 60, i.max ? `${i.min} a ${i.max} palavras` : `mínimo de ${i.min} palavras`)}${enunciado(b)}<section class="card"><textarea id="txt" lang="en" spellcheck="false" autocorrect="off" autocapitalize="sentences" placeholder="Write your answer here" aria-label="Sua resposta">${esc(ler(rascunhoK(id, bi)))}</textarea><p class="nota" id="cont"></p></section>${hist}`, { foco: true, pe: `${App.btPular('conj', id, `#/parte/${p.id}`)}<button class="bt" data-a="entregarTexto">Entregar</button>` });
    const t = $('#txt'), c = () => { const n = palavras(t.value); $('#cont').textContent = `${n} palavras. O corretor do aparelho está desligado, como na prova.`; por(rascunhoK(id, bi), t.value); }; t.oninput = c; c(); App.correr();
  }
  const novoId = () => Date.now().toString(36);
  function registrar(o) { const r = { id: novoId(), d: Date.now(), primeira: !N.e.prod.some(x => x.conj === o.conj), ...o }; N.e.prod.unshift(r); N.hoje().itens++; N.salvar(); App.marcarFeito(`#/conj/${o.conj}`); return r; }
  A.entregarTexto = async () => {
    const t = $('#txt').value.trim(), n = palavras(t), i = P0.item; if (!n) return aviso('Escreva a resposta antes de entregar.');
    if (n < i.min && !await App.perguntar('Entregar assim?', `Seu texto tem ${n} palavras e a tarefa pede ${i.min}${i.max ? ` a ${i.max}` : ' ou mais'}.`, 'Entregar')) return;
    const r = registrar({ conj: P0.conj.id, bi: P0.bi, texto: t, seg: Math.round((Date.now() - P0.ini) / 1000) }); por(rascunhoK(P0.conj.id, P0.bi), ''); App.ir(`#/correcao/${r.id}`);
  };

  /* Fala: um gravador por pergunta. Reconhecimento é só um atalho para a transcrição. */
  function falar(id, j, p, hist) {
    const its = j.blocos.flatMap((b, bi) => b.itens.map((i, q) => ({ i, k: `${id}#${bi}.${q}` }))), pr = P.PROVAS[p.prova]; App.C = { ini: Date.now(), est: { resp: {}, sot: pr.sot, limite: 1, max: 6 } };
    P0 = { conj: j, parte: p, its, n: 0, falas: [], uid: novoId() }; const fotos = /s2$/.test(p.id);
    tela(`${topo(j.titulo, `#/parte/${p.id}`, `${pr.nome}, ${p.nome}`)}<p class="sub">${esc(p.instr)}</p>${fotos ? '<p class="faixa">Na prova são fotos. Aqui a cena vem descrita em texto: imagine-a, compare e especule, sem ler a descrição em voz alta.</p>' : ''}${j.blocos.map(b => (b.ctx || b.textos ? enunciado(b) : '')).join('')}<section class="card" id="fala"></section>${hist}`, { foco: true, pe: App.btPular('conj', id, `#/parte/${p.id}`) }); passo();
  }
  function passo(estado = 'pronto') {
    const { its, n } = P0, { i, k } = its[n], c = App.C.est;
    $('#fala').innerHTML = `<p class="nota">${n + 1} de ${its.length}, ${i.tempo} segundos${i.prep ? `, ${i.prep} s para pensar` : ', sem preparo'}</p>${i.audio ? I.tocador(k, i.audio, c, 'Ouça uma vez') : ''}${i.q ? `<p class="enun"><b>${linha(i.q)}</b></p>` : ''}
      <div class="rec ${estado === 'gravando' ? 'on' : ''}"><button class="bola" data-a="${estado === 'gravando' ? 'pararFala' : 'gravarFala'}" aria-label="${estado === 'gravando' ? 'Parar' : 'Gravar'}">${ic(estado === 'gravando' ? 'stop' : 'mic')}</button><div><b id="cron">${mmss(i.tempo)}</b><p class="nota">${estado === 'gravando' ? 'Gravando. Toque para parar.' : 'Toque para gravar. O áudio fica só no aparelho.'}</p></div></div><button class="mini" data-a="semGravar">Seguir sem gravar</button>`;
  }
  let tFala, sr;
  A.gravarFala = async () => {
    try { await Voz.gravar(); } catch (x) { return aviso(x.name === 'NotAllowedError' ? 'O microfone está bloqueado. Libere nas permissões do site.' : 'Não consegui gravar. Você pode seguir sem gravar e transcrever.'); }
    const { i } = P0.its[P0.n], ini = Date.now(); P0.tr = ''; passo('gravando'); if (!/iPhone|iPad/.test(navigator.userAgent)) sr = Voz.transcrever(P.PROVAS[P0.parte.prova].sot, t => { P0.tr = t; });
    clearInterval(tFala); tFala = setInterval(() => { const s = i.tempo - Math.round((Date.now() - ini) / 1000), c = $('#cron'); if (!c) { clearInterval(tFala); return; } c.textContent = mmss(s); if (s <= 0) A.pararFala(); }, 300);
  };
  A.pararFala = async () => { clearInterval(tFala); sr?.parar(); sr = null; const b = await Voz.parar(); if (!b) return; await Voz.espera(250); const id = `${P0.uid}.${P0.n}`; try { await Voz.som.por(id, b); } catch { aviso('Sem espaço para guardar o áudio.'); } seguir({ som: id, tr: P0.tr || '' }); };
  A.semGravar = () => { if (Voz.gravando()) Voz.parar(); clearInterval(tFala); seguir({ tr: '' }); };
  function seguir(f) { const { i } = P0.its[P0.n]; P0.falas.push({ q: i.q || (i.audio || []).map(x => x.t).join(' '), ...f }); if (++P0.n < P0.its.length) return passo(); const r = registrar({ conj: P0.conj.id, falas: P0.falas }); App.ir(`#/correcao/${r.id}`); }

  /* Pacote de correção */
  const candidatos = p => App.mapa.blocos.flatMap(b => b.licoes.filter(l => l.provas.includes(p.prova) && App.temLicao(l.id)));
  function pacote(r, j, p) {
    const cr = P.CRIT.de(p.id), bl = r.bi !== undefined ? [j.blocos[r.bi]] : j.blocos, i = bl[0].itens[0], fala = !!r.falas;
    return `You are a strict, experienced examiner for ${P.PROVAS[p.prova].nome} (${P.HAB[p.hab]}, ${p.nome}: ${p.desc}). Mark the answer below. Be demanding: 4 is good, 5 is for performance fully at the target level (${p.prova === 'CPE' ? 'C2' : p.prova === 'CAE' ? 'C1' : 'top band of TOEFL iBT 2026'}). Do not inflate.

TASK
${bl.map(b => [b.ctx, ...(b.textos || []).map(t => `${t.r ? t.r + ': ' : ''}${t.t}`)].filter(Boolean).join('\n')).join('\n\n')}
${fala ? '' : `${/^toefl-email/.test(r.conj) ? 'Length: no official word limit; do not lower the score for length alone' : /^toefl/.test(r.conj) ? `Length required: at least ${i.min} words; there is no maximum` : `Length required: ${i.max ? `${i.min} to ${i.max}` : `at least ${i.min}`} words`}. Written: ${palavras(r.texto)}.`}

ANSWER
${fala ? r.falas.map((f, n) => `[${n + 1}] ${f.q}\nTranscript: ${f.tr || '(see attached audio)'}`).join('\n') : r.texto}

CRITERIA (0 to 5 each, half marks allowed; descriptors in Portuguese describe a 5)
${cr.map(c => `- ${c}: ${P.CRIT.texto[c]}`).join('\n')}
${fala ? 'If you cannot listen to the audio, write NA for Pronunciation and Delivery instead of guessing.\n' : ''}
STUDY CODES (choose up to 4 that match the main problems)
${candidatos(p).map(l => `${l.id} = ${l.titulo}`).join('\n')}

REPLY IN EXACTLY THIS FORMAT, nothing before it. Comments in Brazilian Portuguese.
APICE-CORRECAO
${cr.map(c => `${c}: <0-5${/Pron|Deliv/.test(c) ? ' or NA' : ''}>`).join('\n')}
gaps: <code>, <code>
correcao: <original> => <improved> | <motivo>
correcao: (up to 8 lines like this, most important first)
resumo: <2 ou 3 frases: o que segura a nota e o que fazer na próxima>
FIM`;
  }
  function interpretar(txt, p) {
    const t = txt.replace(/\r/g, '').replace(/[*`]/g, ''), cr = P.CRIT.de(p.id), notas = {};
    for (const c of cr) { const m = t.match(new RegExp(`${c}\\s*:\\s*(NA|N/A|\\d(?:[.,]\\d)?)`, 'i')); if (!m) throw new Error(`Não achei a nota de ${c}. Cole a resposta inteira, no formato pedido.`); const v = /N/i.test(m[1]) ? null : parseFloat(m[1].replace(',', '.')); if (v !== null && (v < 0 || v > 5)) throw new Error(`Nota fora de 0 a 5 em ${c}.`); notas[c] = v; }
    const v = Object.values(notas).filter(x => x !== null); if (!v.length) throw new Error('Nenhuma nota numérica.');
    return { notas, pct: Math.round((100 * v.reduce((a, b) => a + b, 0)) / (5 * v.length)), falta: v.length < cr.length, gaps: [...new Set((t.match(/gaps\s*:\s*(.+)/i)?.[1] || '').split(/[,;\s]+/).filter(x => App.licao(x)))],
      corr: [...t.matchAll(/corre[cç][aã]o\s*:\s*(.+?)\s*=>\s*(.+?)(?:\s*\|\s*(.+))?$/gim)].map(m => ({ x: m[1], v: m[2], pq: m[3] || '' })), resumo: t.match(/resumo\s*:\s*([\s\S]+?)(?:\nFIM|$)/i)?.[1]?.trim() || '' };
  }
  T.correcao = async id => {
    const r = N.e.prod.find(x => x.id === id), j = await App.conj(r.conj), p = P.PARTES[P.parteDe(r.conj)], its = r.bi !== undefined ? j.blocos[r.bi].itens : j.blocos.flatMap(b => b.itens); P0 = { r, j, p };
    tela(`${topo(j.titulo, `#/parte/${p.id}`, `${P.PROVAS[p.prova].nome}, ${p.nome}`)}
      ${r.pct !== undefined ? `<section class="card"><p class="nota-g ${r.pct >= 80 ? 'bom' : 'ruim'}">${r.pct}%</p>${App.barra(r.pct, true, App.cor(r.pct))}${Object.entries(r.notas).map(([c, v]) => `<div class="med"><div class="linha"><span>${esc(c)}</span><b>${v === null ? 'não avaliada' : `${v} de 5`}</b></div>${App.barra((v || 0) * 20, true)}</div>`).join('')}${r.falta ? '<p class="faixa">Faltou nota de pronúncia. Para contar como prova de "apto", peça a correção a quem possa ouvir o áudio.</p>' : ''}<p>${linha(r.resumo)}</p></section>${r.corr?.length ? `<section class="card"><h2>Correções</h2><div>${r.corr.map(e => `<div class="erro"><del>${esc(e.x)}</del><ins>${esc(e.v)}</ins><span class="sub">${esc(e.pq)}</span></div>`).join('')}</div></section>` : ''}${App.estude(Object.fromEntries((r.gaps || []).map(g => [g, 1])))}` : ''}
      <section class="card"><h2>Sua resposta</h2>${r.falas ? r.falas.map((f, n) => `<div><p><b>${n + 1}.</b> ${linha(f.q)}</p>${f.som ? `<audio controls preload="none" data-som="${f.som}"></audio>` : '<p class="nota">Sem gravação</p>'}<label class="c">Transcrição (confira ou digite)<textarea data-tr="${n}" lang="en" style="min-height:90px">${esc(f.tr)}</textarea></label></div>`).join('') : `<article class="leitura">${rico(r.texto)}</article><p class="nota">${palavras(r.texto)} palavras em ${mmss(r.seg || 0)}</p>`}</section>
      <section class="card"><h2>${r.pct === undefined ? 'Peça a correção' : 'Corrigir de novo'}</h2><ul class="ponto"><li>Copie o pacote e cole no seu chat (Claude ou outro).</li>${r.falas ? '<li>Se o chat aceitar áudio, anexe as gravações. Sem ouvir, ninguém avalia pronúncia.</li>' : ''}<li>Copie a resposta inteira e cole aqui embaixo.</li></ul><div class="acoes"><button class="bt" data-a="copiarPacote">Copiar pacote</button>${r.falas?.some(f => f.som) ? '<button class="bt sec" data-a="enviarAudio">Compartilhar áudios</button>' : ''}</div><label class="c">Resposta do chat<textarea id="volta" style="min-height:120px" placeholder="APICE-CORRECAO"></textarea></label><button class="bt sec" data-a="lerCorrecao">Registrar correção</button><p class="nota">A nota vem de um chat, não de um examinador. Serve para achar os erros; não prevê a nota oficial.</p></section>
      <section class="card"><h2>Modelo comentado</h2><details><summary>Ver só depois de tentar</summary>${/-s\d/.test(p.id) ? `<p class="nota">O modelo mira a nota máxima. Copie a estrutura e a precisão; humor e frase de efeito não são exigidos.${p.id === 'cae-s4' ? ' Os 60 segundos são o teto: na prova a resposta costuma ser dividida com o parceiro.' : ''}</p>` : ''}${its.map((i, n) => `<div style="margin-top:12px">${its.length > 1 ? `<p><b>${n + 1}.</b> ${linha(i.q || '')}</p>` : ''}<article class="leitura">${rico(i.modelo)}</article><ul class="ponto">${(i.notas || []).map(x => `<li>${linha(x)}</li>`).join('')}</ul></div>`).join('')}</details></section>`);
    document.querySelectorAll('[data-som]').forEach(async a => { const b = await Voz.som.pegar(a.dataset.som).catch(() => null); if (b) a.src = URL.createObjectURL(b); else a.replaceWith('Gravação não encontrada neste aparelho.'); });
    document.querySelectorAll('[data-tr]').forEach(t => { t.oninput = () => { r.falas[+t.dataset.tr].tr = t.value; N.salvar(); }; });
  };
  async function copiar(t) { try { await navigator.clipboard.writeText(t); } catch { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); } }
  A.copiarPacote = async () => { await copiar(pacote(P0.r, P0.j, P0.p)); aviso('Pacote copiado. Cole no seu chat.'); };
  A.enviarAudio = async () => {
    const fs = []; for (const [n, f] of P0.r.falas.entries()) if (f.som) { const b = await Voz.som.pegar(f.som); if (b) fs.push(new File([b], `resposta-${n + 1}.${/mp4/.test(b.type) ? 'm4a' : 'webm'}`, { type: b.type.split(';')[0] })); }
    if (navigator.canShare?.({ files: fs })) return navigator.share({ files: fs }).catch(() => {});
    for (const f of fs) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); await Voz.espera(400); }
  };
  A.lerCorrecao = () => {
    const { r, p } = P0; let x; try { x = interpretar($('#volta').value, p); } catch (e) { return aviso(e.message); }
    const nova = r.pct === undefined; Object.assign(r, x); if (nova) { N.nota(N.e.conj, r.conj, x.pct, 100); for (const g of x.gaps) N.responder(`${r.conj}#prod`, g, false, { semCaderno: true }); } N.salvar(); aviso('Correção registrada.'); App.rota();
  };

  /* Modo dupla: um aparelho, duas pessoas, papéis e tempos da prova */
  T.dupla = async (parte, qual) => {
    const p = P.PARTES[parte], l = App.treinos(parte); if (!qual) return tela(`${topo('Modo dupla', `#/parte/${parte}`, `${P.PROVAS[p.prova].nome}, ${p.nome}`)}<section class="card"><p>Coloquem o aparelho entre vocês. O app diz quem fala, marca o tempo e grava. No fim, ouçam juntos.</p></section><div class="lista">${l.map((c, n) => App.passoL({ ic: 'dupla', t: c.titulo, s: `Tarefa ${n + 1}`, href: `#/dupla/${parte}/${c.id}` })).join('')}</div>`);
    const j = await App.conj(qual), its = j.blocos.flatMap(b => b.itens), n = l.findIndex(c => c.id === qual), o = l[(n + 1) % l.length], j2 = await App.conj(o.id), cena = x => x.blocos.map(b => (b.ctx || b.textos ? enunciado(b) : '')).join(''), s = [];
    const add = (quem, txt, seg, c, prep = 0) => s.push({ quem, txt, seg, c, prep });
    if (/s2$/.test(parte) && p.prova === 'CAE') { const i2 = j2.blocos.flatMap(b => b.itens); add('Pessoa A', its[0].q, 60, cena(j)); add('Pessoa B', its[1]?.q || 'Comment briefly on the pictures.', 30, cena(j)); add('Pessoa B', i2[0].q, 60, cena(j2)); add('Pessoa A', i2[1]?.q || 'Comment briefly on the pictures.', 30, cena(j2)); }
    else if (parte === 'cpe-s3') { const i2 = j2.blocos.flatMap(b => b.itens); add('Pessoa A', its[0].q, 120, cena(j)); add('Pessoa B', its[1]?.q || 'What do you think?', 60, cena(j)); add('Pessoa B', i2[0].q, 120, cena(j2)); add('Pessoa A', i2[1]?.q || 'What do you think?', 60, cena(j2)); for (const i of its.slice(2)) add('Os dois', i.q, 80, ''); }
    else if (parte === 'cae-s4') its.forEach((i, k) => add(k % 2 ? 'Pessoa B começa, A reage' : 'Pessoa A começa, B reage', i.q, 60, ''));
    else its.forEach((i, k) => add('Os dois', i.q, i.tempo, cena(j), k === 0 ? 15 : 0));
    P0 = { s, n: 0, sons: [], uid: novoId(), volta: `#/dupla/${parte}`, conj: qual }; fase();
  };
  function fase(rodando = false) {
    const x = P0.s[P0.n]; tela(`${topo('Modo dupla', P0.volta, `Etapa ${P0.n + 1} de ${P0.s.length}`)}<section class="dupla-q"><span class="tag andamento">${esc(x.quem)}</span><p class="enun"><b>${linha(x.txt)}</b></p><p class="cron" id="cron">${mmss(x.seg)}</p></section>${x.c}`, { foco: true, pe: rodando ? '<button class="bt perigo" data-a="fimFase">Terminar etapa</button>' : `<button class="bt" data-a="iniFase">${x.prep ? `Ler por ${x.prep} s e começar` : 'Começar'}</button>` });
  }
  A.iniFase = async () => { const x = P0.s[P0.n], ini = Date.now() + x.prep * 1000; let grav = false; fase(true); try { if (!x.prep) { await Voz.gravar(); grav = true; } } catch { aviso('Sem microfone: segue só com o cronômetro.'); }
    clearInterval(tFala); tFala = setInterval(async () => { const c = $('#cron'); if (!c) return clearInterval(tFala); const d = Date.now() - ini; if (d < 0) { c.textContent = `lendo ${Math.ceil(-d / 1000)}`; return; } if (!grav && x.prep) { grav = true; Voz.gravar().catch(() => {}); } const s = x.seg - Math.round(d / 1000); c.textContent = mmss(s); if (s <= 0) A.fimFase(); }, 300); };
  A.fimFase = async () => { clearInterval(tFala); const b = await Voz.parar(); const x = P0.s[P0.n]; if (b) { const id = `${P0.uid}.d${P0.n}`; await Voz.som.por(id, b).catch(() => {}); P0.sons.push({ id, q: `${x.quem}: ${x.txt}` }); } if (++P0.n < P0.s.length) return fase(); N.hoje().itens++; N.salvar();
    tela(`${topo('Ouçam juntos', P0.volta)}<section class="card"><p>Para cada gravação, respondam: quem deixou de reagir ao que o outro disse? Que frase simples poderia ser mais precisa? Houve silêncio longo?</p>${P0.sons.map(s => `<div><p>${linha(s.q)}</p><audio controls data-som="${s.id}"></audio></div>`).join('') || '<p class="nota">Sem gravações.</p>'}<p class="nota">Para nota, cada um faz a tarefa sozinho em Treinar e usa o pacote de correção.</p><a class="bt" href="${P0.volta}">Outra tarefa</a></section>`);
    document.querySelectorAll('[data-som]').forEach(async a => { const b = await Voz.som.pegar(a.dataset.som).catch(() => null); if (b) a.src = URL.createObjectURL(b); }); };
  window.Prod = { registrar, palavras, interpretar, pacote, enunciado, novoId };
})();
