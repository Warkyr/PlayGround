const $ = (selector) => document.querySelector(selector);

const encounters = [
  {
    location: 'cafe', day: 'Encontro 1 · Café', tag: 'Café Aurora · tarde',
    lines: [
      { speaker: 'LETÍCIA', text: 'Você chegou bem na hora em que a luz dourada entrou pela janela.', mood: 'happy', side: 'left' },
      { speaker: 'VOCÊ', text: 'Eu quase pedi uma mesa para sempre. Pensei que você também podia gostar daqui.', mood: 'happy', side: 'left' },
      { speaker: 'LETÍCIA', text: 'Eu gosto de lugares onde as pessoas deixam o tempo passar devagar.', mood: 'surprised', side: 'left' }
    ],
    prompt: 'Como quebrar o silêncio?', choices: [
      { text: 'Gosto do seu jeito tranquilo. Parece fácil conversar com você.', meta: 'Gentileza', affinity: 12, style: 'coração aberto', response: 'Entendi por que você me chamou aqui. Talvez seja por isso.', mood: 'happy' },
      { text: 'Fazer uma piada sobre o tamanho desta xícara.', meta: 'Humor', affinity: 7, style: 'espírito leve', response: 'Esta xícara vence qualquer café da manhã em tamanho — e em coragem.', mood: 'surprised' },
      { text: 'O silêncio está ótimo. Eu só queria olhar a cidade.', meta: 'Reflexão', affinity: 9, style: 'alma observadora', response: 'Às vezes não dizer nada também é uma maneira de ficar perto.', mood: 'sad' }
    ]
  },
  {
    location: 'cafe', day: 'Encontro 2 · Café', tag: 'Café Aurora · pôr do sol',
    lines: [
      { speaker: 'LETÍCIA', text: 'Meu irmão diz que eu invento histórias para proteger minha lente favorita.', mood: 'sad', side: 'right' },
      { speaker: 'VOCÊ', text: 'Fotografar é encontrar uma razão para guardar um instante?', mood: 'happy', side: 'right' },
      { speaker: 'LETÍCIA', text: 'Às vezes é só um jeito de não esquecer como alguém me fez sorrir.', mood: 'happy', side: 'right' }
    ],
    prompt: 'Ela mostra uma foto guardada no celular.', choices: [
      { text: 'Mostre-me o que você nunca publica.', meta: 'Curiosidade', affinity: 13, style: 'coragem sincera', response: 'Essa é minha parte favorita de conhecer alguém: confiar numa lembrança.', mood: 'happy' },
      { text: 'Adoro descobrir detalhes sem perguntar nada.', meta: 'Romantismo', affinity: 9, style: 'alma poética', response: 'Acho que é por isso que você olha as coisas com tanta atenção.', mood: 'surprised' },
      { text: 'Você não precisa me mostrar, se ainda não quiser.', meta: 'Respeito', affinity: 11, style: 'coração paciente', response: 'Obrigado. Saber esperar também pode ser uma prova de carinho.', mood: 'happy' }
    ]
  },
  {
    location: 'park', day: 'Encontro 3 · Parque', tag: 'Parque das Cerejeiras · manhã',
    lines: [
      { speaker: 'LETÍCIA', text: 'Você realmente veio! Eu estava com medo de que a chuva mudasse nossos planos.', mood: 'surprised', side: 'left' },
      { speaker: 'VOCÊ', text: 'Eu estava levando uma surpresa… mas ela ficou molhada.', mood: 'happy', side: 'left' },
      { speaker: 'LETÍCIA', text: 'Isso já virou uma história melhor do que a surpresa seria.', mood: 'happy', side: 'left' }
    ],
    prompt: 'O caminho divide-se entre o lago e o jardim.', choices: [
      { text: 'Vamos ao jardim. Acho que flores sabem guardar segredos.', meta: 'Romantismo', affinity: 12, style: 'alma poética', response: 'Então vamos cuidar deste segredo por enquanto.', mood: 'happy' },
      { text: 'Lago primeiro. Eu quero ver o céu dobrar no chão.', meta: 'Imaginação', affinity: 10, style: 'espírito sonhador', response: 'Você vê poesia até na água. Eu gosto disso.', mood: 'surprised' },
      { text: 'Escolha você. Hoje eu quero seguir seu ritmo.', meta: 'Lealdade', affinity: 11, style: 'coração atento', response: 'Então fique perto. A gente chega junto, mesmo que eu me perca.', mood: 'happy' }
    ]
  },
  {
    location: 'park', day: 'Encontro 4 · Parque', tag: 'Parque das Cerejeiras · tarde',
    lines: [
      { speaker: 'LETÍCIA', text: 'Ontem tirei uma foto de nós sem que você percebesse.', mood: 'surprised', side: 'right' },
      { speaker: 'VOCÊ', text: 'Posso ver?', mood: 'happy', side: 'right' },
      { speaker: 'LETÍCIA', text: 'Está desfocada. Mas o sorriso ficou nítido.', mood: 'happy', side: 'right' }
    ],
    prompt: 'Ela entrega a câmera.', choices: [
      { text: 'Guarde do seu jeito. Eu gosto de parecer espontâneo.', meta: 'Confiança', affinity: 10, style: 'espírito livre', response: 'E eu gosto de olhar para isso sem precisar explicar.', mood: 'happy' },
      { text: 'Posaríamos melhor se tentássemos outra vez juntos.', meta: 'Encontro', affinity: 14, style: 'coragem sincera', response: 'Outra vez… e depois outra. Acho que consigo viver assim.', mood: 'surprised' },
      { text: 'O mais importante é que você estava feliz.', meta: 'Empatia', affinity: 12, style: 'coração atento', response: 'Estava. Você torna até o caminho incerto em casa.', mood: 'happy' }
    ]
  },
  {
    location: 'bookstore', day: 'Encontro 5 · Livraria', tag: 'Livraria Entrelinhas · noite',
    lines: [
      { speaker: 'LETÍCIA', text: 'Eu passei a semana procurando um livro que dissesse exatamente o que sinto.', mood: 'sad', side: 'left' },
      { speaker: 'VOCÊ', text: 'Talvez ele ainda esteja sendo escrito.', mood: 'happy', side: 'left' },
      { speaker: 'LETÍCIA', text: 'Você acha que vale escrever sobre o que ainda dá medo?', mood: 'surprised', side: 'left' }
    ],
    prompt: 'Entre as prateleiras, ela espera sua resposta.', choices: [
      { text: 'Vale. Qualquer sentimento vira forte quando encontra a verdade.', meta: 'Sinceridade', affinity: 13, style: 'coração aberto', response: 'Então talvez eu esteja pronta para escrever o próximo capítulo.', mood: 'happy' },
      { text: 'Com medo é melhor, porque a gente vira a página devagar.', meta: 'Paciência', affinity: 12, style: 'alma paciente', response: 'Devagar ainda pode ser longe. Desde que seja junto.', mood: 'happy' },
      { text: 'Eu não sei escrever bem, mas posso ler tudo com você.', meta: 'Companheirismo', affinity: 10, style: 'espírito fiel', response: 'Não precisa saber. Só fique até o fim da frase.', mood: 'surprised' }
    ]
  },
  {
    location: 'bookstore', day: 'Encontro 6 · Livraria', tag: 'Livraria Entrelinhas · última página',
    lines: [
      { speaker: 'LETÍCIA', text: 'Sei que estamos perto do fim deste encontro.', mood: 'sad', side: 'right' },
      { speaker: 'VOCÊ', text: 'Eu não queria que parecesse um fim.', mood: 'happy', side: 'right' },
      { speaker: 'LETÍCIA', text: 'Nem eu. Existe outro jeito de olhar para esta página?', mood: 'surprised', side: 'right' }
    ],
    prompt: 'Escolha a lembrança que deseja deixar.', choices: [
      { text: 'Um beijo, para que nenhum instante precise ser explicado.', meta: 'Afinidade', affinity: 15, style: 'coração corajoso', response: 'Então esta página será a primeira que vou lembrar.', mood: 'happy' },
      { text: 'A promessa de um café na próxima quinta.', meta: 'Futuro', affinity: 11, style: 'coração atento', response: 'Na próxima quinta? Só falta você me ensinar a contar os dias.', mood: 'happy' },
      { text: 'Uma fotografia nossa, mesmo que saia desfocada.', meta: 'Memória', affinity: 13, style: 'alma observadora', response: 'Eu já guardei o momento. Agora podemos guardar a luz.', mood: 'surprised' }
    ]
  }
];

let index = 0;
let lineIndex = 0;
let affinity = 10;
let styleName = 'espírito curioso';
let pendingNext = false;

const menu = $('#menu');
const game = $('#game');
const ending = $('#ending');
const scene = $('#scene');
const character = $('#character');
const characterWrap = $('#characterWrap');
const environment = $('#environment');
const dialogueText = $('#dialogueText');
const speaker = $('#speaker');
const sceneTag = $('#sceneTag');
const choicesEl = $('#choices');
const affinityEl = $('#affinity');
const dayEl = $('#day');

function showScreen(target) {
  [menu, game, ending].forEach((screen) => screen.classList.remove('active'));
  target.classList.add('active');
}

function updateAffinity() {
  affinity = Math.max(0, Math.min(100, affinity));
  affinityEl.textContent = `Coração ${affinity}%`;
}

function setEnvironment(location) {
  if (location === 'cafe') {
    environment.innerHTML = '<div class="window-frame"></div><div class="counter"></div><div class="table"></div>';
  } else if (location === 'park') {
    environment.innerHTML = '<div class="park-view"></div><div class="table"></div>';
  } else {
    environment.innerHTML = '<div class="shelf"><div class="shelf-books"></div></div><div class="table"></div>';
  }
}

function setMood(mood) {
  character.classList.remove('happy', 'sad', 'surprised');
  if (mood) character.classList.add(mood);
}

function setCharacterSide(side) {
  characterWrap.classList.remove('slide-left', 'slide-right');
  if (side === 'left') characterWrap.classList.add('slide-left');
  if (side === 'right') characterWrap.classList.add('slide-right');
}

function showChoices(encounter) {
  choicesEl.innerHTML = '';
  encounter.choices.forEach((choice) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.innerHTML = `${choice.text}<small>${choice.meta}</small>`;
    button.addEventListener('click', () => choose(choice));
    choicesEl.appendChild(button);
  });
}

function renderLine() {
  const encounter = encounters[index];
  const line = encounter.lines[lineIndex];
  speaker.textContent = line.speaker;
  dialogueText.textContent = line.text;
  sceneTag.textContent = encounter.tag;
  setMood(line.mood);
  setCharacterSide(line.side);
}

function renderEncounter() {
  pendingNext = false;
  lineIndex = 0;
  choicesEl.innerHTML = '';
  const encounter = encounters[index];
  scene.dataset.location = encounter.location;
  setEnvironment(encounter.location);
  dayEl.textContent = encounter.day;
  sceneTag.textContent = encounter.tag;
  updateAffinity();
  renderLine();
}

function choose(choice) {
  affinity += choice.affinity;
  styleName = choice.style;
  updateAffinity();
  choicesEl.innerHTML = '';
  speaker.textContent = 'LETÍCIA';
  dialogueText.textContent = choice.response;
  setMood(choice.mood);
  pendingNext = true;
}

function advance() {
  if (choicesEl.children.length) return;

  if (pendingNext) {
    if (index < encounters.length - 1) {
      index += 1;
      renderEncounter();
    } else {
      showEnding();
    }
    return;
  }

  const encounter = encounters[index];
  if (lineIndex < encounter.lines.length - 1) {
    lineIndex += 1;
    renderLine();
  } else {
    speaker.textContent = 'ESCOLHA';
    dialogueText.textContent = encounter.prompt;
    setMood('surprised');
    showChoices(encounter);
  }
}

function showEnding() {
  let title;
  let text;

  if (affinity >= 80) {
    title = 'Uma luz em comum';
    text = `Entre cafés, parques e livrarias, vocês criaram uma lembrança que parece conhecida desde sempre. Letícia sorriu e disse: “Agora eu sei onde a próxima página começa.”`;
  } else if (affinity >= 55) {
    title = 'O próximo encontro';
    text = `Nem tudo precisou ser dito para fazer sentido. Letícia deixou um espaço marcado no livro e você entendeu: essa história ainda pode mudar de direção.`;
  } else {
    title = 'Cada encontro deixa uma luz';
    text = `A despedida foi delicada. Letícia guardou a lente, mas não o sorriso. Algumas histórias terminam apenas para ensinar o que devemos levar adiante.`;
  }

  $('#endingTitle').textContent = title;
  $('#endingText').textContent = text;
  $('#finalAffinity').textContent = `Coração ${affinity}%`;
  $('#finalStyle').textContent = `Espírito ${styleName}`;
  showScreen(ending);
}

function startGame() {
  index = 0;
  lineIndex = 0;
  affinity = 10;
  styleName = 'espirito curioso';
  showScreen(game);
  renderEncounter();
}

$('#start').addEventListener('click', startGame);
$('#advance').addEventListener('click', advance);
$('#again').addEventListener('click', startGame);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    if (game.classList.contains('active')) {
      event.preventDefault();
      advance();
    }
  }
});

renderEncounter();
