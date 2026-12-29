/* As partes de cada prova: nome, tempo sugerido, peso por item, instrução com palavras próprias e lição de estratégia. */
(function () {
  const HAB = { leitura: 'Reading', uso: 'Use of English', escuta: 'Listening', escrita: 'Writing', fala: 'Speaking' };
  const PROVAS = { CAE: { nome: 'C1 Advanced', cls: 'cae', sot: 'gb', limite: 6, toques: 2, alvo: 180 }, CPE: { nome: 'C2 Proficiency', cls: 'cpe', sot: 'gb', limite: 8, toques: 2, alvo: 200 }, TOEFL: { nome: 'TOEFL iBT', cls: 'toefl', sot: 'us', limite: 6, toques: 1, alvo: 5 } };
  const L = `
cae-rue1|leitura|Part 1|Cloze de múltipla escolha|10|1|u1-estrategia-cloze|Read the text and choose the word or phrase that best fits each gap.
cae-rue2|uso|Part 2|Cloze aberto|10|1|u1-estrategia-cloze|Read the text and write one word in each gap.
cae-rue3|uso|Part 3|Formação de palavras|10|1|u1-formacao-sufixos|Change the word given so that it fits the gap.
cae-rue4|uso|Part 4|Key word transformations|12|1|u1-estrategia-kwt|Complete the second sentence so that it means the same as the first. Use the key word unchanged and three to six words in total.
cae-rue5|leitura|Part 5|Texto longo, múltipla escolha|15|2|r-cae-5|Read the text and choose the answer that fits best.
cae-rue6|leitura|Part 6|Textos cruzados|10|2|r-cae-6|Read the four texts and decide which writer each question refers to.
cae-rue7|leitura|Part 7|Parágrafos retirados|13|2|r-cae-7|Six paragraphs are missing. Choose the one that fits each gap. There is one extra paragraph.
cae-rue8|leitura|Part 8|Associação múltipla|12|1|r-cae-8|Match each question to a section. Sections may be chosen more than once.
cae-l1|escuta|Part 1|Três trechos curtos|7|1|l-cae-1|You will hear three extracts. Answer two questions about each.
cae-l2|escuta|Part 2|Completar frases|8|1|l-cae-2|Complete the sentences with the words you hear.
cae-l3|escuta|Part 3|Conversa longa|10|1|l-cae-3|Listen to the interview and choose the best answer.
cae-l4|escuta|Part 4|Duas tarefas|8|1|l-cae-4|Listen to five speakers and do both tasks at the same time.
cae-w1|escrita|Part 1|Essay|45|1|w-cae-essay|Write 220 to 260 words.
cae-w2|escrita|Part 2|Report, proposal, review, letter|45|1|w-cae-report|Choose one task. Write 220 to 260 words.
cae-s1|fala|Part 1|Entrevista|3|1|s-cae-1|Answer the questions about yourself.
cae-s2|fala|Part 2|Comparar fotos|4|1|s-cae-2|Compare two of the pictures and answer the question.
cae-s3|fala|Part 3|Tarefa em dupla|4|1|s-cae-3|Discuss the question with your partner, then make a decision.
cae-s4|fala|Part 4|Discussão|5|1|s-cae-4|Answer and discuss questions related to the Part 3 topic.
cpe-rue1|leitura|Part 1|Cloze de múltipla escolha|9|1|u2-estrategia-cloze|Read the text and choose the word or phrase that best fits each gap.
cpe-rue2|uso|Part 2|Cloze aberto|10|1|u2-estrategia-cloze|Read the text and write one word in each gap.
cpe-rue3|uso|Part 3|Formação de palavras|9|1|u2-formacao|Change the word given so that it fits the gap.
cpe-rue4|uso|Part 4|Key word transformations|13|1|u2-estrategia-kwt|Complete the second sentence so that it means the same as the first. Use the key word unchanged and three to eight words in total.
cpe-rue5|leitura|Part 5|Texto longo, múltipla escolha|16|2|r-cpe-5|Read the text and choose the answer that fits best.
cpe-rue6|leitura|Part 6|Sete parágrafos retirados|18|2|r-cpe-6|Seven paragraphs are missing. Choose the one that fits each gap. There is one extra paragraph.
cpe-rue7|leitura|Part 7|Associação múltipla|15|1|r-cpe-7|Match each question to a section. Sections may be chosen more than once.
cpe-l1|escuta|Part 1|Três trechos curtos|7|1|l-cpe-1|You will hear three extracts. Answer two questions about each.
cpe-l2|escuta|Part 2|Completar frases|9|1|l-cpe-2|Complete the sentences with the words you hear.
cpe-l3|escuta|Part 3|Conversa longa|10|1|l-cpe-3|Listen to the discussion and choose the best answer.
cpe-l4|escuta|Part 4|Duas tarefas|8|1|l-cpe-4|Listen to five speakers and do both tasks at the same time.
cpe-w1|escrita|Part 1|Essay de dois textos|45|1|w-cpe-essay|Summarise and evaluate both texts, adding your own ideas. Write 240 to 280 words.
cpe-w2|escrita|Part 2|Article, letter, report, review|45|1|w-cpe-article|Choose one task. Write 280 to 320 words.
cpe-s1|fala|Part 1|Entrevista|3|1|s-cpe-1|Answer the questions.
cpe-s2|fala|Part 2|Tarefa em dupla com imagens|5|1|s-cpe-2|Talk about the pictures, then discuss the task and decide.
cpe-s3|fala|Part 3|Fala de 2 minutos|10|1|s-cpe-3|Speak for two minutes, then answer the follow-up questions.
toefl-ctw|leitura|Complete the Words|Completar palavras|3|1|r-toefl-palavras|Type the missing letters to complete each word.
toefl-rdl|leitura|Read in Daily Life|Textos do dia a dia|4|1|r-toefl-cotidiano|Read each text and answer the questions.
toefl-rap|leitura|Read an Academic Passage|Passagem acadêmica|6|1|r-toefl-academico|Read the passage and answer the questions.
toefl-lcr|escuta|Listen and Choose a Response|Escolher a resposta|4|1|l-toefl-resposta|Listen once and choose the best response.
toefl-conv|escuta|Listen to a Conversation|Conversas curtas|4|1|l-toefl-conversa|Listen once and answer the questions.
toefl-aviso|escuta|Listen to an Announcement|Avisos|3|1|l-toefl-conversa|Listen once and answer the questions.
toefl-talk|escuta|Listen to an Academic Talk|Palestra acadêmica|5|1|l-toefl-palestra|Listen once and answer the questions.
toefl-frase|escrita|Build a Sentence|Montar a frase|6|1|w-toefl-frases|Put the words in order to make a correct sentence.
toefl-email|escrita|Write an Email|E-mail|7|1|w-toefl-email|Write an email that covers all three points. You have 7 minutes.
toefl-disc|escrita|Academic Discussion|Discussão acadêmica|10|1|w-toefl-discussao|Write at least 100 words that add to the discussion. You have 10 minutes.
toefl-rep|fala|Listen and Repeat|Ouvir e repetir|3|1|s-toefl-repetir|Listen once and repeat the sentence exactly.
toefl-int|fala|Take an Interview|Entrevista|5|1|s-toefl-entrevista|Answer each question for up to 45 seconds. There is no preparation time.`;
  const PARTES = {};
  for (const l of L.trim().split('\n')) { const [id, hab, nome, desc, min, peso, licao, instr] = l.split('|'); PARTES[id] = { id, prova: id.split('-')[0].toUpperCase(), hab, nome, desc, min: +min, peso: +peso, licao, instr }; }
  const parteDe = conj => conj.replace(/-\d\d$/, '');

  /* Critérios de correção com palavras próprias, a partir dos documentos oficiais */
  const CRIT = {
    escritaCam: ['Content', 'Communicative Achievement', 'Organisation', 'Language'],
    falaCam: ['Grammatical Resource', 'Lexical Resource', 'Discourse Management', 'Pronunciation', 'Interactive Communication', 'Global Achievement'],
    texto: {
      Content: 'cumpre tudo o que a tarefa pede, sem desvio nem ponto esquecido; o leitor fica plenamente informado',
      'Communicative Achievement': 'usa as convenções do gênero e o registro certo, prende o leitor e transmite ideias complexas com naturalidade',
      Organisation: 'texto coeso, com progressão clara, parágrafos bem usados e ligação variada, não mecânica',
      Language: 'vocabulário amplo e preciso, inclusive menos comum, e gramática simples e complexa sob controle; erro só como deslize',
      'Grammatical Resource': 'controla estruturas simples e complexas com flexibilidade',
      'Lexical Resource': 'vocabulário amplo e apropriado para assuntos familiares e abstratos',
      'Discourse Management': 'fala longa com pouca hesitação, ideias relevantes, ligadas e bem desenvolvidas',
      Pronunciation: 'inteligível, com acento de palavra e de frase, entonação e sons individuais bem colocados',
      'Interactive Communication': 'inicia, responde, liga a fala à do parceiro e leva a conversa a um resultado',
      'Global Achievement': 'desempenho geral diante do que o nível exige',
      Task: 'cumpre a finalidade da tarefa com desenvolvimento suficiente e pertinente',
      'Language use': 'variedade de estruturas e escolha de palavras precisa e idiomática, quase sem erro',
      Conventions: 'polidez, registro e organização adequados à situação',
      Repetition: 'repete a frase inteira, sem trocar, omitir ou acrescentar palavra, de forma inteligível',
      Delivery: 'ritmo de conversa, pausas naturais, pronúncia fácil de entender',
    },
    de(p) { const { prova, hab, id } = PARTES[p]; if (prova !== 'TOEFL') return hab === 'escrita' ? CRIT.escritaCam : CRIT.falaCam; return { 'toefl-email': ['Task', 'Language use', 'Conventions'], 'toefl-disc': ['Task', 'Language use'], 'toefl-rep': ['Repetition'], 'toefl-int': ['Task', 'Delivery', 'Language use'] }[id]; },
  };
  const OFICIAIS = {
    CAE: { url: 'https://www.cambridgeenglish.org/exams-and-tests/qualifications/advanced/preparation/', provas: ['Prova 1: sample paper 1 em PDF', 'Prova 2: sample paper 2 em PDF, igual à do handbook'], poucas: 1 },
    CPE: { url: 'https://www.cambridgeenglish.org/exams-and-tests/qualifications/proficiency/preparation/', provas: ['Prova 1: sample paper 1 em PDF', 'Prova 2: handbook, igual à prova digital'], poucas: 1 },
    TOEFL: { url: 'https://www.ets.org/toefl/teachers-advisors-agents/ibt/teaching/preparing-students.html', provas: ['Practice Test 1', 'Practice Test 2', 'Teacher Practice Test 1', 'Teacher Practice Test 2', 'Teacher Practice Test 3', 'Teacher Practice Test 4', 'Teacher Practice Test 5'] },
  };
  window.P = { HAB, PROVAS, PARTES, CRIT, OFICIAIS, parteDe, da: (prova, hab) => Object.values(PARTES).filter(p => p.prova === prova && (!hab || p.hab === hab)) };
})();
