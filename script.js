const story = document.getElementById('story');
const opening = document.getElementById('opening');
const input = document.getElementById('playerInput');
const send = document.getElementById('sendButton');
const journey = document.getElementById('journey');
const worldType = document.getElementById('worldType');
let turn = 0;
let scene = '';
let theme = '';

const suggestions = [
  'Examinar o ambiente com cuidado',
  'Seguir uma trilha ou sinal',
  'Chamar alguém ou pedir ajuda',
  'Guardar a descoberta e continuar'
];

function escapeHtml(value) {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

function identify(text) {
  const t = text.toLowerCase();
  if (/espaço|estação|planeta|lua|nave|astr/.test(t)) return ['Fronteira espacial', 'espaço'];
  if (/cidade|rua|urb|prédio|metrô/.test(t)) return ['Cidade desconhecida', 'cidade'];
  if (/floresta|mata|árvore|selva/.test(t)) return ['Floresta ancestral', 'natureza'];
  if (/oceano|mar|peixe|submar|água/.test(t)) return ['Abismo aquático', 'oceano'];
  if (/medieval|castelo|reino|dragão/.test(t)) return ['Reino perdido', 'fantasia'];
  if (/deserto|areia|duna/.test(t)) return ['Deserto sem fim', 'deserto'];
  if (/infer|sobterr|túnel|caverna/.test(t)) return ['Mundo subterrâneo', 'subterrâneo'];
  if (/história|época|passado|retrô/.test(t)) return ['Memória perdida', 'memória'];
  return ['Território inédito', 'mundo'];
}

function narration(text) {
  const [name, key] = identify(scene || text);
  theme = key;

  if (turn === 1) {
    const fragments = {
      'espaço': 'Luzes vermelhas pulsam no corredor vazio. Pela escotilha, um mundo inteiro parece suspenso no escuro — e uma nave pequena atravessa a órbita em silêncio. Alguém, ou algo, deixou um sinal piscando no painel.',
      'cidade': 'A rua surge envolta em uma névoa baixa. Os edifícios parecem ordinários à primeira vista, mas todas as placas apontam para lugares que não existem no mapa. Ao longe, uma janela se acende em um prédio sem moradores.',
      'natureza': 'Entre as árvores, o ar cheira a terra molhada e a algo antigo. Galhos se fecham atrás de você, apagando o caminho de volta. À distância, um sino toca uma única vez — embora não haja aldeia por perto.',
      'oceano': 'O horizonte desce em todas as direções. Onde deveria haver céu, existe uma parede azul profunda, cheia de fragmentos luminosos. Uma leve vibração vem de baixo da superfície, como se o próprio abismo estivesse respirando.',
      'fantasia': 'As muralhas recebem você sob bandeiras desbotadas. O reino está vazio, mas não abandonado: velas acesas ardem nas janelas, mesas estão postas e passos ecoam em corredores vazios. No alto da torre, uma figura aguarda.',
      'deserto': 'O vento desenha novas dunas sobre as antigas. Sob a luz oblíqua, qualquer sombra parece mover-se antes de você. À frente, surge um poço que não existia no seu mapa.',
      'subterrâneo': 'A luz revela esculturas na pedra — milhares de formas humanas voltadas para o mesmo vazio. Uma rachadura no chão respira ar quente. Lá de dentro vem o som de uma chave girando.',
      'memória': 'O lugar parece mais familiar do que deveria. Objetos, sons e pessoas quase ocupam seu mundo interior. Quando você pisca, uma parte da cena já mudou; quando olha de novo, ela espera para ser lembrada.',
      'mundo': 'O ar parece esperar pela primeira impressão que você dará a ele. Pequenos detalhes ganham contorno lentamente: uma trilha na poeira, uma luz distante e uma sensação de que esta paisagem já conhece você.'
    };
    worldType.textContent = name;
    return `Você imaginou ${text.trim().replace(/[.!?]+$/, '')}. ${fragments[key]}`;
  }

  const lower = text.toLowerCase();
  if (/observar|examinar|olhar|investigar|cuidado/.test(lower)) {
    return 'Você desacelera. Os detalhes começam a falar: marcas na poeira formam um padrão recente, o silêncio muda de direção e uma pequena abertura aparece no que parecia ser uma superfície sólida. Não é o único segredo aqui — apenas o primeiro que decidiu se revelar.';
  }
  if (/seguir|trilha|sinal|andar|ir/.test(lower)) {
    return 'A escolha se torna uma linha no terreno. Ao avançar, o mundo reorganiza-se discretamente ao seu redor. O sinal que parecia distante fica mais forte; de repente, você entende que ele não estava chamando você — estava avisando alguém da sua chegada.';
  }
  if (/ajuda|alguém|chamar|gritar/.test(lower)) {
    return 'Sua voz atravessa o ambiente e retorna incompleta. Uma figura emerge da penumbra, sem pressa de se aproximar. Ela conhece a forma exata da sua pergunta, mas responde com outra: “Você entrou por vontade própria — ou foi deixado aqui?”';
  }
  if (/pegar|guardar|abrir|tocar|ativar/.test(lower)) {
    return 'Ao tocar no objeto, uma memória que não é sua ilumina sua visão por um instante: portas fechadas, uma promessa feita e alguém dizendo seu nome num lugar muito distante. Quando a imagem desaparece, o objeto continua na sua mão — mas algo mudou.';
  }
  if (/voltar|fugir|correr/.test(lower)) {
    return 'Você tenta recuar, mas o caminho escolhido ainda não aceita voltar atrás. A paisagem dobra-se ao redor da decisão, transformando o percurso em espiral. Diante de você, uma alternativa estreita surge na parede de luz.';
  }
  return 'O mundo responde à sua ação de uma maneira que quase parece deliberada. Há uma chance, uma consequência e um novo detalhe no horizonte. Esta escolha deixa uma marca discreta — tão discreta que apenas você saberia reconhecer onde tudo começou a ser diferente.';
}

function addPlayer(text) {
  const div = document.createElement('div');
  div.className = 'turn player';
  div.innerHTML = `<div class="turn-label">VOCÊ</div><p>${escapeHtml(text)}</p>`;
  story.appendChild(div);
}

function addNarrator(text, choices = true) {
  const div = document.createElement('div');
  div.className = 'turn narrator';
  const choiceHtml = choices ? `<div class="choices">${suggestions.map(s => `<button>${s}</button>`).join('')}</div>` : '';
  div.innerHTML = `<div class="turn-label">ÉCHO</div><p>${escapeHtml(text)}</p>${choiceHtml}`;
  story.appendChild(div);
  div.querySelectorAll('button').forEach(b => b.addEventListener('click', () => submit(b.textContent)));
  story.scrollTop = story.scrollHeight;
}

function addJourney(text) {
  if (turn === 1) return;
  const item = document.createElement('div');
  item.className = 'chapter active';
  item.innerHTML = `<span class="chapter-dot"></span><div><b>Capítulo ${turn}</b><small>${escapeHtml(text.slice(0,22))}${text.length > 22 ? '…' : ''}</small></div>`;
  journey.querySelectorAll('.chapter').forEach(c => c.classList.remove('active'));
  journey.appendChild(item);
}

function submit(text) {
  const value = (text || input.value).trim();
  if (!value) return;
  if (!scene) scene = value;
  if (opening && opening.isConnected) opening.remove();
  input.value = '';
  input.style.height = '38px';
  addPlayer(value);
  turn++;

  const typing = document.createElement('div');
  typing.className = 'turn narrator';
  typing.innerHTML = '<div class="turn-label">ÉCHO</div><div class="typing"><i></i><i></i><i></i></div>';
  story.appendChild(typing);
  story.scrollTop = story.scrollHeight;

  setTimeout(() => {
    typing.remove();
    addNarrator(narration(value));
    addJourney(value);
  }, 520);
}

document.querySelectorAll('[data-prompt]').forEach(b => b.addEventListener('click', () => submit(b.dataset.prompt)));
send.addEventListener('click', () => submit());
input.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
});
input.addEventListener('input', () => {
  input.style.height = '38px';
  input.style.height = Math.min(input.scrollHeight, 90) + 'px';
});

document.getElementById('newGame').addEventListener('click', () => location.reload());
const modal = document.getElementById('modal');
document.getElementById('infoButton').addEventListener('click', () => modal.hidden = false);
document.getElementById('closeModal').addEventListener('click', () => modal.hidden = true);
modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });
