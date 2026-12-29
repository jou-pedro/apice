/* Voz do aparelho (britânica e americana, duas vozes em diálogo), gravação e reconhecimento opcional. */
(function () {
  const tem = 'speechSynthesis' in window;
  let vozes = [];
  const carregar = () => { if (tem) vozes = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); };
  carregar(); if (tem) speechSynthesis.addEventListener?.('voiceschanged', carregar);
  const FEM = /female|woman|samantha|karen|moira|tessa|serena|kate|martha|catherine|fiona|susan|hazel|zira|jenny|aria|sonia|libby|maisie|michelle|ana|emma|ava|allison|victoria|nicky|stephanie|gbf|gba|gbc|gbg|tpf|sfg|iob|iog|tpc/i;
  const MAS = /\bmale|daniel|arthur|oliver|george|ryan|thomas|david|mark|guy|christopher|eric|roger|alex|fred|aaron|gordon|lee|rishi|reed|rocko|eddy|gbb|gbd|rjs|tpd|iol|iom/i;
  const BOBA = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|grandma|grandpa|flo|shelley|sandy|junior|ralph|kathy/i;
  const lang = v => v.lang.replace('_', '-').toLowerCase();
  function escolher(sot, papel) {
    const fixo = N.e.cfg.vozes[sot + papel]; const f = fixo && vozes.find(v => v.voiceURI === fixo); if (f) return { v: f, tom: 1 };
    const boas = vozes.filter(v => !BOBA.test(v.name));
    const doSot = boas.filter(v => lang(v) === (sot === 'gb' ? 'en-gb' : 'en-us'));
    const base = doSot.length ? doSot : boas.length ? boas : vozes;
    if (!base.length) return { v: null, tom: papel[0] === 'F' ? 1.12 : 0.82 };
    const re = papel[0] === 'F' ? FEM : MAS, contra = papel[0] === 'F' ? MAS : FEM;
    const g = base.filter(v => re.test(v.name) && !contra.test(v.name)), seg = papel[1] === '2';
    if (g.length) return { v: seg && g[1] ? g[1] : g[0], tom: seg && !g[1] ? (papel[0] === 'F' ? 1.18 : 0.86) : 1 };
    // sem voz do gênero pedido: muda o tom para as duas pessoas não se confundirem
    return { v: base[seg && base[1] ? 1 : 0], tom: { F1: 1.15, F2: 1.3, M1: 0.78, M2: 0.65 }[papel] };
  }
  let vez = 0;
  const calar = () => { vez++; if (tem) speechSynthesis.cancel(); };
  const frases = t => (t.match(/[^.!?]+[.!?]+["'’”)]*\s*|[^.!?]+$/g) || [t]).reduce((r, f) => { // o Chrome corta falas longas: junta em pedaços de até 200 caracteres
    if (r.length && (r.at(-1) + f).length < 200) r[r.length - 1] += f; else r.push(f); return r; }, []).map(s => s.trim()).filter(Boolean);
  function dizer(t, sot, papel, ritmo) {
    return new Promise(ok => {
      if (!tem) return ok(false);
      const u = new SpeechSynthesisUtterance(t), { v, tom } = escolher(sot, papel);
      u.lang = v ? v.lang : sot === 'gb' ? 'en-GB' : 'en-US'; if (v) u.voice = v;
      u.pitch = tom; u.rate = ritmo * N.e.cfg.ritmo;
      let fim = false, soou = false; const f = x => { if (!fim) { fim = true; clearTimeout(lim); ok(x); } };
      const lim = setTimeout(() => f(soou), 5000 + t.length * 140 / u.rate); // alguns aparelhos não avisam o fim
      u.onstart = () => { soou = true; }; u.onend = () => f(true); u.onerror = () => f(false);
      window._fala = u; speechSynthesis.speak(u);
    });
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function tocar(falas, sot, { ritmo = 1, aoAvancar } = {}) {
    calar(); const m = ++vez; await espera(60); let ok = false, ant = null;
    for (const [k, f] of falas.entries()) {
      if (ant && ant !== f.v) await espera(350); ant = f.v;
      if (f.antes) { await espera(700); if (m !== vez) return 'parado'; await dizer(f.antes, sot, 'F2', 1); await espera(500); }
      for (const p of frases(f.t.replace(/\*/g, ''))) { if (m !== vez) return 'parado'; ok = (await dizer(p, sot, f.v, ritmo)) || ok; }
      aoAvancar?.((k + 1) / falas.length);
    }
    return m !== vez ? 'parado' : ok ? 'fim' : 'mudo';
  }

  /* Gravações em IndexedDB: ficam só no aparelho */
  const bd = () => new Promise((ok, no) => { const r = indexedDB.open('apice', 1); r.onupgradeneeded = () => r.result.createObjectStore('som'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function caixa(modo, fn) { const d = await bd(); return new Promise((ok, no) => { const t = d.transaction('som', modo), q = fn(t.objectStore('som')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = () => no(t.error); }); }
  const som = { por: (id, b) => caixa('readwrite', s => s.put(b, id)), pegar: id => caixa('readonly', s => s.get(id)), tirar: id => caixa('readwrite', s => s.delete(id)) };
  let rec = null;
  async function gravar() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Este navegador não grava áudio.');
    calar(); const fluxo = await navigator.mediaDevices.getUserMedia({ audio: true });
    const tipo = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', ''].find(t => !t || MediaRecorder.isTypeSupported(t));
    const g = new MediaRecorder(fluxo, tipo ? { mimeType: tipo, audioBitsPerSecond: 48000 } : undefined), partes = [];
    g.ondataavailable = x => x.data.size && partes.push(x.data);
    const pronto = new Promise(ok => { g.onstop = () => { fluxo.getTracks().forEach(t => t.stop()); ok(new Blob(partes, { type: g.mimeType || 'audio/mp4' })); }; });
    g.start(1000); rec = { g, pronto };
  }
  async function parar() { if (!rec) return null; const r = rec; rec = null; if (r.g.state !== 'inactive') r.g.stop(); return r.pronto; }

  /* Reconhecimento: extra. No iPhone instalado costuma falhar, por isso nada depende dele. */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function transcrever(sot, aoTexto) {
    if (!SR) return null;
    const r = new SR(); r.lang = sot === 'gb' ? 'en-GB' : 'en-US'; r.continuous = true; r.interimResults = false; let t = '';
    r.onresult = x => { for (let i = x.resultIndex; i < x.results.length; i++) if (x.results[i].isFinal) t += x.results[i][0].transcript + ' '; aoTexto(t.trim()); };
    r.onerror = () => {}; try { r.start(); } catch { return null; }
    return { parar: () => { try { r.stop(); } catch {} } };
  }
  window.Voz = { tem, calar, tocar, gravar, parar, gravando: () => !!rec, som, transcrever, temSR: !!SR, lista: () => vozes, escolher, espera };
})();
