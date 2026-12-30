/* Estado, revisão espaçada, medidas e plano. Sem dependências e sem servidor: tudo fica no aparelho. */
(function () {
  const CHAVE = 'apice.v1', DIA = 86400000;
  const CORTE = 80, DOMINIO = 90; // régua única do app: 80% conclui, 90% domina
  const novo = () => ({
    v: 1, cfg: { prova: 'CAE', data: '', minutos: 60, meta: 6, tema: 'auto', ritmo: 1, vozes: {} },
    lic: {}, conj: {}, bloco: {}, sim: {}, erros: {}, voc: {}, tags: {}, dias: {}, prod: [], oficiais: [], rascunho: null, semana: [],
  });
  const objeto = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  function sanear(d) {
    const b = novo(), s = { ...b, ...objeto(d) };
    s.cfg = { ...b.cfg, ...objeto(s.cfg) };
    for (const k of ['lic', 'conj', 'bloco', 'sim', 'erros', 'voc', 'tags', 'dias']) s[k] = objeto(s[k]);
    for (const k of ['prod', 'oficiais', 'semana']) if (!Array.isArray(s[k])) s[k] = [];
    return s;
  }
  let e = novo();
  try { e = sanear(JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (x) { console.warn('Progresso ilegível', x); }
  let falhou = false;
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(e)); falhou = false; }
    catch (x) { if (!falhou) window.App?.aviso('Não consegui salvar. Exporte o progresso em Ajustes.'); falhou = true; }
  }
  const diaDe = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hoje = () => (e.dias[diaDe()] ||= { min: 0, itens: 0, ok: 0, lic: 0, conj: 0, voc: 0 });
  // tempo ativo: soma o intervalo entre toques, limitado a 3 min para não contar aparelho parado
  let ultimo = 0;
  function pulso() {
    const a = Date.now();
    if (ultimo && a - ultimo > 500) { hoje().min += Math.min(a - ultimo, 180000) / 60000; }
    ultimo = a;
  }
  function sequencia() {
    const d = new Date(); let n = 0;
    const fez = k => (e.dias[k]?.itens || 0) + (e.dias[k]?.voc || 0) > 0;
    if (!fez(diaDe(d))) d.setDate(d.getDate() - 1);
    while (fez(diaDe(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function semanaAtual() {
    const d = new Date(), r = []; d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    for (let i = 0; i < 7; i++) { const k = diaDe(d); r.push({ k, min: e.dias[k]?.min || 0, fez: (e.dias[k]?.itens || 0) + (e.dias[k]?.voc || 0) > 0, hoje: k === diaDe() }); d.setDate(d.getDate() + 1); }
    return r;
  }

  /* Revisão espaçada (SM-2 simplificado). nota: 0 errei, 1 difícil, 2 bom, 3 fácil */
  function passo(c, nota) {
    const n = { int: 0, ease: 2.5, reps: 0, lapses: 0, ...c };
    if (nota === 0) { n.int = 0; n.ease = Math.max(1.3, n.ease - 0.2); n.lapses++; n.reps = 0; n.due = Date.now() + 10 * 60000; return n; }
    n.int = n.int === 0 ? [0, 1, 2, 4][nota] : Math.round(n.int * [0, 1.2, n.ease, n.ease * 1.3][nota] * 10) / 10;
    n.ease = Math.max(1.3, n.ease + [0, -0.15, 0, 0.15][nota]); n.reps++;
    n.due = Date.now() + n.int * DIA - 3 * 3600000;
    return n;
  }
  const vencidos = m => Object.entries(m).filter(([, c]) => c.due <= Date.now()).sort((a, b) => a[1].due - b[1].due).map(([k]) => k);

  /* Registro de cada resposta: alimenta gaps, caderno de erros e dia */
  function responder(chave, licao, certo, opc = {}) {
    const h = hoje(); h.itens++; if (certo) h.ok++;
    if (licao) {
      const t = (e.tags[licao] ||= { ok: 0, err: 0, rec: [] });
      certo ? t.ok++ : t.err++;
      t.rec.push(certo ? 1 : 0); if (t.rec.length > 12) t.rec.shift();
    }
    if (!certo && !opc.semCaderno) e.erros[chave] = { ...passo(e.erros[chave] || {}, 0), licao };
  }
  function revisarErro(chave, certo) {
    const c = e.erros[chave]; if (!c) return;
    const n = passo(c, certo ? 2 : 0); n.licao = c.licao;
    if (certo && n.reps >= 4) delete e.erros[chave]; else e.erros[chave] = n; // quatro acertos espaçados tiram do caderno
    responder(chave, c.licao, certo, { semCaderno: true }); salvar();
  }

  /* Lições, blocos e conjuntos: a primeira tentativa nunca é sobrescrita */
  const pct = (p, m) => (m ? Math.round((100 * p) / m) : 0);
  function nota(mapa, id, p, m, extra = {}) {
    const r = (mapa[id] ||= {}), x = pct(p, m);
    const reg = { d: Date.now(), p, m, pct: x, ...extra };
    if (!r.primeira) r.primeira = reg;
    r.ultima = reg; r.n = (r.n || 0) + 1;
    if (r.melhor === undefined || x > r.melhor) r.melhor = x;
    if (x >= CORTE) delete r.pulado;
    salvar(); return r;
  }
  function situacao(r) {
    if (!r) return 'nova';
    if (r.melhor >= DOMINIO) return 'dominio';
    if (r.melhor >= CORTE) return 'ok';
    if (r.pulado) return 'pulado';
    return r.n || r.lida ? 'andamento' : 'nova';
  }
  const ROTULO = { nova: 'Não iniciada', andamento: 'Em andamento', ok: 'Concluída', dominio: 'Domínio', pulado: 'Pulada' };
  function pular(tipo, id) { const r = (e[tipo][id] ||= {}); if (!(r.melhor >= CORTE)) r.pulado = Date.now(); salvar(); }
  function retomar(tipo, id) { if (e[tipo][id]) delete e[tipo][id].pulado; salvar(); }
  const pulados = () => ['lic', 'bloco', 'conj', 'sim'].flatMap(t => Object.entries(e[t]).filter(([, r]) => r.pulado).map(([id, r]) => ({ tipo: t, id, d: r.pulado }))).sort((a, b) => b.d - a.d);

  /* Força de uma lição (0 a 100) a partir das respostas recentes. Pulada nunca conta como aprendida. */
  function forca(id) {
    const t = e.tags[id]; if (!t || t.rec.length < 3) return null;
    return Math.round((100 * t.rec.reduce((a, b) => a + b, 0)) / t.rec.length);
  }

  /* Notas estimadas. Cambridge: tabela oficial de prova modelo; TOEFL: sem tabela publicada de acertos, então é proporção. */
  const TAB = {
    CAE: { leitura: [50, [17, 142], [23, 160], [32, 180], [43, 200], [50, 210]], uso: [28, [8, 142], [11, 160], [16, 180], [23, 200], [28, 210]], escrita: [40, [10, 142], [16, 160], [24, 180], [34, 200], [40, 210]], escuta: [30, [11, 142], [13, 160], [18, 180], [26, 200], [30, 210]], fala: [75, [17, 142], [30, 160], [45, 180], [66, 200], [75, 210]] },
    CPE: { leitura: [44, [14, 162], [22, 180], [28, 200], [36, 220], [44, 230]], uso: [28, [9, 162], [13, 180], [17, 200], [22, 220], [28, 230]], escrita: [40, [10, 162], [16, 180], [24, 200], [34, 220], [40, 230]], escuta: [30, [10, 162], [14, 180], [18, 200], [24, 220], [30, 230]], fala: [75, [17, 162], [30, 180], [45, 200], [66, 220], [75, 230]] },
  };
  function escala(prova, hab, x) { // x em %
    if (prova === 'TOEFL') { const f = [[95, 6], [88, 5.5], [78, 5], [68, 4.5], [57, 4], [45, 3.5], [33, 3], [22, 2.5], [12, 2], [5, 1.5]].find(([c]) => x >= c); return f ? f[1] : 1; }
    const [max, ...pts] = TAB[prova][hab], v = (x / 100) * max;
    if (v <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return Math.round(a[1] + ((v - a[0]) * (b[1] - a[1])) / (b[0] - a[0])); }
    return pts.at(-1)[1];
  }
  function nivelDe(prova, v) {
    if (prova === 'TOEFL') return v >= 6 ? 'C2' : v >= 5 ? 'C1' : v >= 4 ? 'B2' : v >= 3 ? 'B1' : 'abaixo de B1';
    return v >= 200 ? 'C2' : v >= 180 ? 'C1' : v >= 160 ? 'B2' : 'abaixo de B2';
  }

  /* Cópia de segurança */
  function exportar() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(e)], { type: 'application/json' }));
    a.download = `apice-progresso-${diaDe()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function importar(txt) {
    const d = JSON.parse(txt);
    if (!d || d.v !== 1 || !d.lic || !d.conj) throw new Error('Este arquivo não é uma cópia do Ápice.');
    e = sanear(d); salvar();
  }
  const zerar = () => { e = novo(); salvar(); };

  /* Correção de respostas digitadas */
  const limpo = s => String(s ?? '').toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”"]/g, '').replace(/[.,;:!?]+(\s|$)/g, '$1').replace(/\s+/g, ' ').trim();
  const aberto = s => (' ' + limpo(s) + ' ').replace(/ can't /g, ' cannot ').replace(/ can not /g, ' cannot ').replace(/ won't /g, ' will not ').replace(/ shan't /g, ' shall not ')
    .replace(/n't /g, ' not ').replace(/'ve /g, ' have ').replace(/'re /g, ' are ').replace(/'ll /g, ' will ').replace(/'m /g, ' am ').replace(/\s+/g, ' ').trim();
  const contar = s => aberto(s).split(' ').filter(Boolean).reduce((n, w) => n + 1 + (/'(d)$/.test(w) || /^(he|she|it|that|there|who|what)'s$/.test(w) ? 1 : 0), 0);
  function corrigir(i, r, max = 6) { max = i.lim || max; // devolve { p, m, obs }
    if (i.tipo === 'mc') return { p: r === i.c ? 1 : 0, m: 1 };
    if (i.tipo === 'match') return { p: r === i.c ? 1 : 0, m: 1 };
    if (i.tipo === 'kwt') {
      const v = aberto(r); if (!v) return { p: 0, m: 2 };
      if (contar(r) < 3) return { p: 0, m: 2, obs: 'O mínimo é de 3 palavras.' };
      if (contar(r) > max) return { p: 0, m: 2, obs: `Passou do limite de ${max} palavras.` };
      if (!(' ' + limpo(r) + ' ').includes(' ' + limpo(i.chave) + ' ')) return { p: 0, m: 2, obs: 'A palavra-chave não aparece sem mudança.' };
      let p = 0;
      for (const a of i.a) {
        const [x, y] = a.split('|').map(aberto);
        if (v === aberto(a.replace('|', ' '))) return { p: 2, m: 2 };
        if ((x && (v + ' ').startsWith(x + ' ')) || (y && (' ' + v).endsWith(' ' + y))) p = 1;
      }
      return { p, m: 2, obs: p ? 'Metade certa: 1 de 2 pontos.' : '' };
    }
    if (i.tipo === 'ordem') { const f = s => aberto(s).replace(/[^a-z0-9' ]/g, ''); return { p: i.a.some(a => f(a) === f(r)) ? 1 : 0, m: 1 }; }
    const v = aberto(r), ac = [...i.a, ...(i.inteira ? [i.inteira] : [])].map(aberto);
    return { p: v && ac.some(a => a === v || a.replace(/-/g, ' ') === v.replace(/-/g, ' ')) ? 1 : 0, m: 1 };
  }
  const mostrar = i => (i.tipo === 'mc' ? i.o[i.c] : i.tipo === 'match' ? i.c : i.tipo === 'kwt' ? i.a.map(a => a.replace('|', ' ').replace(/\s+/g, ' ').trim()).slice(0, 3).join(' / ') : i.inteira || i.a.slice(0, 3).join(' / '));
  const embaralhar = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  window.N = { get e() { return e; }, CORTE, DOMINIO, ROTULO, salvar, diaDe, hoje, pulso, sequencia, semanaAtual, passo, vencidos, responder, revisarErro, nota, situacao, pular, retomar, pulados, forca, escala, nivelDe, exportar, importar, zerar, limpo, contar, corrigir, mostrar, embaralhar, pct };
})();
