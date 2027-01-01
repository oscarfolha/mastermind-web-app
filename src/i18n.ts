import { createContext, useContext } from 'react';
import type { Color, Mode } from '../shared/game.js';
import type { ErrorCode, Reaction, RoomGame } from '../shared/protocol.js';

export const LANGS = { pt: 'Português', en: 'English', es: 'Español', fr: 'Français' } as const;
export type Lang = keyof typeof LANGS;

export interface Messages {
  /** Para datas. */
  locale: string;
  language: string;
  theme: { light: string; dark: string };
  tagline: string;
  name: string;
  roomCode: string;
  create: string;
  join: string;
  haveCode: string;
  howToPlay: string;
  back: string;
  share: string;
  shareText: (code: string) => string;
  copied: string;
  leave: string;
  leaveConfirm: string;
  loading: string;
  offline: string;
  solo: string;
  soloIntro: string;
  soloScore: (wins: number, played: number) => string;
  soloLeave: string;
  soloLeaveConfirm: string;
  again: string;
  daily: string;
  dailyIntro: string;
  dailyTomorrow: string;
  shareResult: string;
  resultCopied: string;
  game: string;
  games: Record<RoomGame, string>;
  /** Aparece ao escolher o jogo: diz como se joga e quem ganha. */
  gameHelp: Record<RoomGame, string>;
  gameStays: string;
  ready: (players: number) => string;
  series: string;
  endless: string;
  bestOf: (n: number) => string;
  seriesHelp: (points: number) => string;
  newSeries: string;
  youChampion: string;
  champion: (name: string) => string;
  sameAgain: string;
  wonRound: string;
  lostRound: (names: string) => string;
  allTied: string;
  byTime: string;
  timeSpent: string;
  solvedWaiting: (tries: number, time: string) => string;
  review: string;
  reviewHelp: (n: number) => string;
  keysLeft: (n: number) => string;
  bestGuess: string;
  decimal: (n: number) => string;
  stats: { title: string; solved: string; average: string; best: string; streak: string; titles: string };
  raceAgain: string;
  wonRace: string;
  lostRace: (name: string) => string;
  nobodyCracked: string;
  outOfTries: string;
  noGuesses: string;
  turnTime: string;
  noLimit: string;
  timeLeft: string;
  missed: string;
  changeRules: string;
  sound: string;
  ranking: string;
  points: (n: number) => string;
  gameTab: string;
  round: (n: number) => string;
  roundOpen: string;
  roundTie: string;
  roundContinues: (n: number) => string;
  roundTied: (n: number) => string;
  roundWon: (n: number, names: string) => string;
  leading: (name: string, score: string) => string;
  tied: (score: string) => string;
  notes: string;
  notesFor: (n: number) => string;
  notesOut: string;
  notesIn: string;
  notesSure: string;
  notesSureFor: (n: number) => string;
  notesClear: string;
  you: string;
  away: string;
  waitingPlayers: string;
  waitingStart: (host: string) => string;
  start: string;
  repeats: string;
  modes: Record<Mode, string>;
  chooseSecret: string;
  otherChooses: (name: string) => string;
  setSecret: string;
  attempt: (n: number, max: number) => string;
  yourSecret: string;
  submit: string;
  agree: (done: number, total: number) => string;
  dragHint: string;
  cracked: string;
  crackedByOthers: string;
  resisted: string;
  notCracked: string;
  secretWas: string;
  next: (name: string) => string;
  nextYou: string;
  hole: (n: number) => string;
  empty: string;
  colorsRight: (n: number) => string;
  positionsRight: (n: number) => string;
  colors: Record<Color, string>;
  history: string;
  loadingHistory: string;
  offlineHistory: string;
  days: (n: number) => string;
  bestStreak: (days: string) => string;
  streakNow: (days: string) => string;
  previousMonth: string;
  nextMonth: string;
  /** undefined: não jogou. null: não descobriu. */
  dayResult: (tries: number | null | undefined) => string;
  versus: string;
  noRivals: string;
  youLead: string;
  theyLead: string;
  even: string;
  ties: (n: number) => string;
  lifetime: (you: string, score: string, other: string) => string;
  yourKey: string;
  keyHelp: string;
  showKey: string;
  otherKey: string;
  useKey: string;
  unknownKey: string;
  keyDone: string;
  replaceKeyConfirm: string;
  forget: string;
  forgetConfirm: string;
  react: string;
  reactions: Record<Reaction, string>;
  install: string;
  installApple: string;
  errors: Record<ErrorCode, string>;
  rules: {
    intro: string;
    steps: { title: string; text: string }[];
    exampleTitle: string;
    exampleSecret: string;
    exampleGuess: string;
    exampleWhite: string;
    exampleRed: string;
    modesTitle: string;
    modesText: string;
    more: { title: string; text: string }[];
    winTitle: string;
    winText: string;
    gamesTitle: string;
    gamesText: string;
    games: Record<RoomGame, string>;
  };
}

const pt: Messages = {
  locale: 'pt-PT',
  language: 'Língua',
  theme: { light: 'Mudar para modo claro', dark: 'Mudar para modo escuro' },
  tagline: 'Um esconde quatro cores. O outro tem doze tentativas.',
  name: 'O teu nome',
  roomCode: 'Código da sala',
  create: 'Criar sala',
  join: 'Entrar na sala',
  haveCode: 'Já tens um código?',
  howToPlay: 'Como se joga',
  back: 'Voltar',
  share: 'Partilhar sala',
  shareText: (c) => `Joga Mastermind comigo. Código da sala: ${c}`,
  copied: 'Link copiado',
  leave: 'Sair da sala',
  leaveConfirm: 'Sair da sala? Perdes o teu lugar e os teus pontos.',
  loading: 'A abrir a sala…',
  offline: 'Sem ligação. A tentar outra vez…',
  solo: 'Jogar sozinho',
  soloIntro: 'O computador esconde a chave. Tens doze tentativas.',
  soloScore: (w, p) => `Ganhaste ${w} de ${p}`,
  soloLeave: 'Terminar',
  soloLeaveConfirm: 'Terminar? Perdes o jogo e o resultado.',
  again: 'Jogar outra vez',
  daily: 'Desafio do dia',
  dailyIntro: 'A mesma chave para toda a gente, só hoje.',
  dailyTomorrow: 'Amanhã há outro.',
  shareResult: 'Partilhar resultado',
  resultCopied: 'Resultado copiado',
  game: 'Jogo',
  games: { chave: 'Um esconde', corrida: 'Corrida', mesma: 'Mesma chave' },
  gameHelp: {
    chave: 'Um jogador escolhe a chave e os outros tentam descobri-la. A ronda acaba quando todos já tiverem escolhido uma. Ganha quem gastar menos tentativas; em empate, quem for mais rápido.',
    corrida: 'O computador esconde uma chave igual para todos, cada um no seu tabuleiro. Ganha o primeiro a acertar, mesmo que gaste mais tentativas.',
    mesma: 'O computador esconde uma chave igual para todos, cada um no seu tabuleiro. Todos jogam até ao fim. Ganha quem gastar menos tentativas; em empate, quem for mais rápido.',
  },
  gameStays: 'Depois do primeiro jogo já não muda nesta sala.',
  ready: (n) => `Tudo pronto: ${n} jogadores.`,
  series: 'Campeonato',
  endless: 'Sem fim',
  bestOf: (n) => `Melhor de ${n}`,
  seriesHelp: (n) => `É campeão quem chegar primeiro a ${n} pontos.`,
  newSeries: 'Novo campeonato',
  youChampion: 'Ganhaste o campeonato!',
  champion: (n) => `${n} ganhou o campeonato`,
  sameAgain: 'Nova chave',
  wonRound: 'Ganhaste a ronda!',
  lostRound: (n) => `Ronda para ${n}`,
  allTied: 'Empate!',
  byTime: 'decidiu o tempo',
  timeSpent: 'Tempo gasto',
  solvedWaiting: (n, time) => `Descobriste à ${n}.ª tentativa, em ${time}. À espera dos outros…`,
  review: 'Rever o jogo',
  reviewHelp: (n) => `No início havia ${n} chaves possíveis. Vê quantas sobravam depois de cada jogada.`,
  keysLeft: (n) => (n === 1 ? 'sobra 1' : `sobram ${n}`),
  bestGuess: 'a melhor',
  decimal: (n) => n.toFixed(1).replace('.', ','),
  stats: { title: 'Estatísticas', solved: 'Chaves descobertas', average: 'Média de tentativas', best: 'Melhor jogo', streak: 'Rondas ganhas seguidas', titles: 'Campeonatos' },
  raceAgain: 'Nova corrida',
  wonRace: 'Ganhaste a corrida!',
  lostRace: (n) => `${n} descobriu primeiro`,
  nobodyCracked: 'Ninguém descobriu a chave',
  outOfTries: 'Acabaram as tuas tentativas. À espera dos outros…',
  noGuesses: 'ainda não jogou',
  turnTime: 'Tempo por jogada',
  noLimit: 'Sem limite',
  timeLeft: 'Tempo que falta',
  missed: 'Tempo esgotado',
  changeRules: 'Mudar regras',
  sound: 'Som e vibração',
  ranking: 'Classificação',
  points: (n) => (n === 1 ? '1 ponto' : `${n} pontos`),
  gameTab: 'Jogo',
  round: (n) => `Ronda ${n}`,
  roundOpen: 'em curso',
  roundTie: 'empate',
  roundContinues: (n) => `A ronda ${n} acaba quando todos tiverem escondido uma chave.`,
  roundTied: (n) => `Ronda ${n} empatada: ninguém pontua.`,
  roundWon: (n, w) => `Ronda ${n}: 1 ponto para ${w}`,
  leading: (n, s) => `${n} está a ganhar por ${s}`,
  tied: (s) => `Empate a ${s}`,
  notes: 'Notas',
  notesFor: (n) => `Notas do buraco ${n}`,
  notesOut: 'Fora',
  notesIn: 'Dentro',
  notesSure: 'Posição certa',
  notesSureFor: (n) => `Certa no buraco ${n}`,
  notesClear: 'Limpar',
  you: 'tu',
  away: 'ausente',
  waitingPlayers: 'Partilha o código e espera que alguém entre.',
  waitingStart: (h) => `Tudo pronto. ${h} escolhe a primeira chave.`,
  start: 'Começar jogo',
  repeats: 'Cores repetidas',
  modes: { pares: 'Até 2 iguais', unicas: 'Nunca repete' },
  chooseSecret: 'Escolhe a chave secreta',
  otherChooses: (n) => `${n} está a escolher a chave…`,
  setSecret: 'Esconder chave',
  attempt: (n, m) => `Tentativa ${n} de ${m}`,
  yourSecret: 'A tua chave',
  submit: 'Jogar',
  agree: (d, t) => `Concordo (${d}/${t})`,
  dragHint: 'Arrasta as cores para os buracos',
  cracked: 'Descobriste a chave!',
  crackedByOthers: 'Descobriram a tua chave',
  resisted: 'A tua chave resistiu!',
  notCracked: 'Acabaram as tentativas',
  secretWas: 'A chave era',
  next: (n) => `Próximo jogo: escolhe ${n}`,
  nextYou: 'Próximo jogo: escolhes tu',
  hole: (n) => `Buraco ${n}`,
  empty: 'vazio',
  colorsRight: (n) => `Cores certas: ${n}`,
  positionsRight: (n) => `Posições certas: ${n}`,
  colors: {
    branco: 'Branco', cinzento: 'Cinzento', laranja: 'Laranja', rosa: 'Rosa',
    vermelho: 'Vermelho', azul: 'Azul', verde: 'Verde', amarelo: 'Amarelo',
  },
  history: 'O meu histórico',
  loadingHistory: 'A abrir o histórico…',
  offlineHistory: 'Sem ligação. Tenta outra vez daqui a pouco.',
  days: (n) => (n === 1 ? '1 dia' : `${n} dias`),
  bestStreak: (d) => `Melhor série: ${d}`,
  streakNow: (d) => `Série: ${d}`,
  previousMonth: 'Mês anterior',
  nextMonth: 'Mês seguinte',
  dayResult: (n) => (n === undefined ? 'não jogaste' : n === null ? 'não descobriste' : `descobriste em ${n}`),
  versus: 'Contra quem jogaste',
  noRivals: 'Ainda nada. Cada ronda que jogares numa sala fica aqui, mesmo depois de a sala ser apagada.',
  youLead: 'estás a ganhar',
  theyLead: 'estás a perder',
  even: 'empatados',
  ties: (n) => (n === 1 ? '1 empate' : `${n} empates`),
  lifetime: (you, s, other) => `Desde sempre: ${you} ${s} ${other}`,
  yourKey: 'O teu código pessoal',
  keyHelp: 'O histórico fica guardado com este código, sem conta nem email. Usa-o para teres o mesmo histórico noutro telemóvel. Não o partilhes: quem o tiver vê e pode apagar o teu histórico.',
  showKey: 'Mostrar código',
  otherKey: 'Já tens um código?',
  useKey: 'Usar este código',
  unknownKey: 'Não há nenhum histórico com esse código. Confirma as letras.',
  keyDone: 'Feito. Este aparelho já usa esse histórico.',
  replaceKeyConfirm: 'Trocar de histórico? O deste aparelho só volta com o código dele.',
  forget: 'Apagar o meu histórico',
  forgetConfirm: 'Apagar o teu histórico para sempre?',
  react: 'Reagir',
  reactions: { riso: 'Riso', susto: 'Susto', fogo: 'Fogo', palmas: 'Palmas', pensar: 'A pensar', choro: 'Choro' },
  install: 'Instalar no telemóvel',
  installApple: 'No Safari, toca em Partilhar e depois em Adicionar ao ecrã principal.',
  errors: {
    nameRequired: 'Escreve o teu nome.',
    nameTooLong: 'O nome pode ter até 16 letras.',
    nameTaken: 'Já há alguém com esse nome na sala. Se és tu, espera 30 segundos e tenta outra vez.',
    badRoomCode: 'O código tem 6 dígitos.',
    roomNotFound: 'Essa sala não existe ou já foi apagada.',
    roomFull: 'A sala está cheia.',
    notInRoom: 'Já não estás nesta sala. Entra outra vez com o teu nome.',
    hostOnly: 'Só quem criou a sala muda as regras.',
    betweenGames: 'As regras só mudam entre jogos.',
    gameFixed: 'O jogo desta sala já está escolhido. Para jogar outro, cria uma sala nova.',
    needPlayers: 'É preciso pelo menos mais um jogador.',
    notYourTurn: 'Agora não é a tua vez.',
    breaksRules: 'Essas cores não respeitam as regras da sala.',
    draftChanged: 'A jogada mudou. Vê outra vez antes de confirmar.',
    badKey: 'Esse código não está completo. São 12 letras e números.',
    badRequest: 'Pedido inválido.',
    busy: 'A sala está ocupada. Tenta outra vez.',
    noDatabase: 'Falta ligar a base de dados Redis a este projeto na Vercel.',
    unknown: 'Algo correu mal. Tenta outra vez.',
  },
  rules: {
    intro: 'Um jogador esconde uma chave de quatro cores. O outro tenta descobri-la em doze tentativas, com duas pistas de cada vez.',
    steps: [
      { title: 'Cria ou entra numa sala', text: 'Escreve o teu nome. Partilha o código de 6 dígitos, ou usa o que te deram.' },
      { title: 'Esconde a chave', text: 'Quem escolhe arrasta quatro cores para os buracos. Só essa pessoa a vê até ao fim.' },
      { title: 'Tenta adivinhar', text: 'Arrasta as cores para os buracos e carrega em Jogar. Tocar numa cor também a coloca; tocar num buraco tira-a.' },
      { title: 'Lê as pistas', text: 'À esquerda, em branco, vês quantas cores acertaste. À direita, em vermelho, quantas estão no sítio certo.' },
    ],
    exampleTitle: 'Um exemplo',
    exampleSecret: 'Chave',
    exampleGuess: 'Jogada',
    exampleWhite: 'Branco 2: o vermelho e o verde fazem parte da chave.',
    exampleRed: 'Vermelho 1: só o vermelho está no sítio certo.',
    modesTitle: 'Cores repetidas',
    modesText: 'Quem criou a sala escolhe entre jogos: cada cor pode aparecer até 2 vezes, ou nunca se repete. A regra vale para a chave e para as jogadas.',
    more: [
      { title: 'Jogar sozinho', text: 'O computador escolhe a chave ao acaso e tu tentas descobri-la. Não precisas de nome nem de código, e também escolhes se as cores se podem repetir.' },
      { title: 'Desafio do dia', text: 'Uma chave por dia, igual para toda a gente, que muda à meia-noite de Lisboa. Só tens um jogo por dia. No fim podes partilhar o resultado: mostra as pistas, nunca as cores.' },
      { title: 'Campeonato', text: 'Quem criou a sala pode escolher à melhor de 3 ou de 5. É campeão quem chegar primeiro a 2 ou 3 pontos; se houver empate à frente, joga-se mais uma ronda. Depois os pontos recomeçam do zero. Sem fim, somam-se os pontos sem parar.' },
      { title: 'Rever o jogo', text: 'No fim, abre Rever o jogo para veres quantas chaves ainda eram possíveis depois de cada jogada, e qual foi a melhor: a que eliminou a maior parte delas.' },
      { title: 'Estatísticas', text: 'No separador Classificação vês, para cada jogador, as chaves descobertas, a média de tentativas, o melhor jogo, a maior série de rondas ganhas e os campeonatos.' },
      { title: 'Tempo por jogada', text: 'Quem criou a sala pode dar 30 segundos, 1 ou 2 minutos a cada jogada. Quando o tempo acaba, as quatro cores seguem como estão; se faltar alguma, perdes a tentativa.' },
      { title: 'Notas', text: 'Carrega em Notas, ao lado do número da tentativa, para pensares antes de jogar. Arrasta as cores para a coluna de cada buraco, para Fora, para Dentro se sabes que está na chave, ou para Posição certa se também sabes onde. As certezas ficam à vista mesmo com as notas fechadas. Daí podes arrastá-las para a jogada. Só tu vês as tuas notas.' },
      { title: 'Reações', text: 'Numa sala, toca na cara ao lado dos separadores para enviar uma reação. Aparece a todos durante uns segundos, com o teu nome.' },
      { title: 'O meu histórico', text: 'Guarda os resultados contra cada pessoa, em todas as salas, e os dias seguidos em que descobriste o desafio. Fica ligado a um código pessoal, que podes usar noutro telemóvel.' },
    ],
    winTitle: 'Quem ganha',
    winText: 'Em Um esconde e em Mesma chave, cada ronda vale 1 ponto para quem gastar menos tentativas. Com as mesmas, ganha quem demorou menos tempo; se até o tempo for igual, cada um desses ganha 1 ponto, mas se empatarem todos ninguém pontua. O teu tempo só conta a partir do momento em que vês o tabuleiro. Não descobrir é pior do que descobrir à 12.ª. Na Corrida, o ponto é do primeiro a acertar. A classificação dura enquanto a sala existir.',
    gamesTitle: 'Os jogos de uma sala',
    gamesText: 'Uma sala pode ter de 2 a 8 jogadores. Quem a criou escolhe um de três jogos antes da primeira partida. Depois fica fixo; para jogar outro, cria-se uma sala nova.',
    games: {
      chave: 'Um jogador esconde a chave e os outros descobrem-na; no jogo seguinte troca quem esconde. É o jogo clássico, melhor a dois. Com mais, os que adivinham partilham a mesma jogada, que só segue quando todos concordam. A ronda acaba quando todos já tiverem escondido uma chave, e somam-se as tentativas.',
      corrida: 'O computador esconde a mesma chave para todos e cada um tem o seu tabuleiro. Vês em que tentativa vão os outros e as últimas pistas deles, mas não as cores. Acaba assim que alguém acertar, e o ponto é dessa pessoa. Conta a velocidade, não o número de tentativas.',
      mesma: 'Também é a mesma chave para todos, cada um no seu tabuleiro, mas ninguém é interrompido: a ronda só acaba quando todos descobrirem a chave ou gastarem as doze tentativas. O ponto é de quem gastou menos. É o mais justo, porque a chave é igual. Quem se ausentar 2 minutos deixa de atrasar os outros.',
    },
  },
};

const en: Messages = {
  locale: 'en-GB',
  language: 'Language',
  theme: { light: 'Switch to light mode', dark: 'Switch to dark mode' },
  tagline: 'One hides four colours. The other has twelve tries.',
  name: 'Your name',
  roomCode: 'Room code',
  create: 'Create room',
  join: 'Join room',
  haveCode: 'Already have a code?',
  howToPlay: 'How to play',
  back: 'Back',
  share: 'Share room',
  shareText: (c) => `Play Mastermind with me. Room code: ${c}`,
  copied: 'Link copied',
  leave: 'Leave room',
  leaveConfirm: 'Leave the room? You will lose your seat and your points.',
  loading: 'Opening the room…',
  offline: 'No connection. Trying again…',
  solo: 'Play solo',
  soloIntro: 'The computer hides the code. You have twelve tries.',
  soloScore: (w, p) => `Won ${w} of ${p}`,
  soloLeave: 'Finish',
  soloLeaveConfirm: 'Finish? You will lose the game and your score.',
  again: 'Play again',
  daily: 'Daily challenge',
  dailyIntro: 'The same code for everyone, today only.',
  dailyTomorrow: 'There is a new one tomorrow.',
  shareResult: 'Share result',
  resultCopied: 'Result copied',
  game: 'Game',
  games: { chave: 'One hides', corrida: 'Race', mesma: 'Same code' },
  gameHelp: {
    chave: 'One player picks the code and the others try to crack it. The round ends once everyone has picked one. Fewest tries wins; if tied, the fastest.',
    corrida: 'The computer hides one code for everyone, each on their own board. The first to crack it wins, even with more tries.',
    mesma: 'The computer hides one code for everyone, each on their own board. Everybody plays to the end. Fewest tries wins; if tied, the fastest.',
  },
  gameStays: 'It stays fixed in this room after the first game.',
  ready: (n) => `All set: ${n} players.`,
  series: 'Championship',
  endless: 'No end',
  bestOf: (n) => `Best of ${n}`,
  seriesHelp: (n) => `The first to reach ${n} points is the champion.`,
  newSeries: 'New championship',
  youChampion: 'You won the championship!',
  champion: (n) => `${n} won the championship`,
  sameAgain: 'New code',
  wonRound: 'You won the round!',
  lostRound: (n) => `Round goes to ${n}`,
  allTied: 'It’s a tie!',
  byTime: 'decided on time',
  timeSpent: 'Time spent',
  solvedWaiting: (n, time) => `You cracked it on try ${n}, in ${time}. Waiting for the others…`,
  review: 'Review the game',
  reviewHelp: (n) => `There were ${n} possible codes at the start. See how many were left after each guess.`,
  keysLeft: (n) => `${n} left`,
  bestGuess: 'best',
  decimal: (n) => n.toFixed(1),
  stats: { title: 'Statistics', solved: 'Codes cracked', average: 'Average tries', best: 'Best game', streak: 'Rounds won in a row', titles: 'Championships' },
  raceAgain: 'New race',
  wonRace: 'You won the race!',
  lostRace: (n) => `${n} cracked it first`,
  nobodyCracked: 'Nobody cracked the code',
  outOfTries: 'You are out of tries. Waiting for the others…',
  noGuesses: 'no tries yet',
  turnTime: 'Time per try',
  noLimit: 'No limit',
  timeLeft: 'Time left',
  missed: 'Out of time',
  changeRules: 'Change rules',
  sound: 'Sound and vibration',
  ranking: 'Standings',
  points: (n) => (n === 1 ? '1 point' : `${n} points`),
  gameTab: 'Game',
  round: (n) => `Round ${n}`,
  roundOpen: 'in progress',
  roundTie: 'tie',
  roundContinues: (n) => `Round ${n} ends once everyone has hidden a code.`,
  roundTied: (n) => `Round ${n} is a tie: nobody scores.`,
  roundWon: (n, w) => `Round ${n}: 1 point for ${w}`,
  leading: (n, s) => `${n} is winning ${s}`,
  tied: (s) => `Tied ${s}`,
  notes: 'Notes',
  notesFor: (n) => `Notes for hole ${n}`,
  notesOut: 'Ruled out',
  notesIn: 'In the code',
  notesSure: 'Right spot',
  notesSureFor: (n) => `Right for hole ${n}`,
  notesClear: 'Clear',
  you: 'you',
  away: 'away',
  waitingPlayers: 'Share the code and wait for someone to join.',
  waitingStart: (h) => `All set. ${h} picks the first code.`,
  start: 'Start game',
  repeats: 'Repeated colours',
  modes: { pares: 'Up to 2 alike', unicas: 'Never repeat' },
  chooseSecret: 'Choose the secret code',
  otherChooses: (n) => `${n} is choosing the code…`,
  setSecret: 'Hide code',
  attempt: (n, m) => `Try ${n} of ${m}`,
  yourSecret: 'Your code',
  submit: 'Play',
  agree: (d, t) => `Agree (${d}/${t})`,
  dragHint: 'Drag the colours into the holes',
  cracked: 'You cracked the code!',
  crackedByOthers: 'Your code was cracked',
  resisted: 'Your code held out!',
  notCracked: 'Out of tries',
  secretWas: 'The code was',
  next: (n) => `Next game: ${n} picks`,
  nextYou: 'Next game: you pick',
  hole: (n) => `Hole ${n}`,
  empty: 'empty',
  colorsRight: (n) => `Right colours: ${n}`,
  positionsRight: (n) => `Right positions: ${n}`,
  colors: {
    branco: 'White', cinzento: 'Grey', laranja: 'Orange', rosa: 'Pink',
    vermelho: 'Red', azul: 'Blue', verde: 'Green', amarelo: 'Yellow',
  },
  history: 'My history',
  loadingHistory: 'Opening your history…',
  offlineHistory: 'No connection. Try again in a moment.',
  days: (n) => (n === 1 ? '1 day' : `${n} days`),
  bestStreak: (d) => `Best streak: ${d}`,
  streakNow: (d) => `Streak: ${d}`,
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  dayResult: (n) => (n === undefined ? 'not played' : n === null ? 'not cracked' : `cracked in ${n}`),
  versus: 'Who you have played',
  noRivals: 'Nothing yet. Every round you play in a room is kept here, even after the room is deleted.',
  youLead: 'you are ahead',
  theyLead: 'you are behind',
  even: 'level',
  ties: (n) => (n === 1 ? '1 tie' : `${n} ties`),
  lifetime: (you, s, other) => `All time: ${you} ${s} ${other}`,
  yourKey: 'Your personal code',
  keyHelp: 'Your history is kept with this code, with no account or email. Use it to have the same history on another phone. Do not share it: anyone who has it can see and delete your history.',
  showKey: 'Show code',
  otherKey: 'Already have a code?',
  useKey: 'Use this code',
  unknownKey: 'There is no history with that code. Check the letters.',
  keyDone: 'Done. This device now uses that history.',
  replaceKeyConfirm: 'Switch history? You will need this device’s own code to get its history back.',
  forget: 'Delete my history',
  forgetConfirm: 'Delete your history for good?',
  react: 'React',
  reactions: { riso: 'Laughing', susto: 'Shocked', fogo: 'Fire', palmas: 'Clapping', pensar: 'Thinking', choro: 'Crying' },
  install: 'Install on your phone',
  installApple: 'In Safari, tap Share and then Add to Home Screen.',
  errors: {
    nameRequired: 'Enter your name.',
    nameTooLong: 'Names can have up to 16 letters.',
    nameTaken: 'Someone in the room already has that name. If it is you, wait 30 seconds and try again.',
    badRoomCode: 'The code has 6 digits.',
    roomNotFound: 'That room does not exist or has been deleted.',
    roomFull: 'The room is full.',
    notInRoom: 'You are no longer in this room. Join again with your name.',
    hostOnly: 'Only the room creator can change the rules.',
    betweenGames: 'Rules can only change between games.',
    gameFixed: 'This room’s game is already set. Create a new room to play another.',
    needPlayers: 'You need at least one more player.',
    notYourTurn: 'It is not your turn right now.',
    breaksRules: 'Those colours break the room rules.',
    draftChanged: 'The guess changed. Check it again before agreeing.',
    badKey: 'That code is not complete. It has 12 letters and numbers.',
    badRequest: 'Invalid request.',
    busy: 'The room is busy. Try again.',
    noDatabase: 'This project still needs a Redis database connected on Vercel.',
    unknown: 'Something went wrong. Try again.',
  },
  rules: {
    intro: 'One player hides a code of four colours. The other tries to crack it in twelve tries, with two clues each time.',
    steps: [
      { title: 'Create or join a room', text: 'Enter your name. Share the 6-digit code, or use the one you were given.' },
      { title: 'Hide the code', text: 'The code maker drags four colours into the holes. Only they can see it until the end.' },
      { title: 'Make a guess', text: 'Drag colours into the holes and press Play. Tapping a colour places it too; tapping a hole clears it.' },
      { title: 'Read the clues', text: 'On the left, in white, is how many colours are right. On the right, in red, how many are in the right place.' },
    ],
    exampleTitle: 'An example',
    exampleSecret: 'Code',
    exampleGuess: 'Guess',
    exampleWhite: 'White 2: red and green are both in the code.',
    exampleRed: 'Red 1: only red is in the right place.',
    modesTitle: 'Repeated colours',
    modesText: 'The room creator chooses between games: each colour can appear up to 2 times, or never repeats. The rule applies to the code and to the guesses.',
    more: [
      { title: 'Playing solo', text: 'The computer picks a random code and you try to crack it. You need no name or room code, and you still choose whether colours can repeat.' },
      { title: 'Daily challenge', text: 'One code a day, the same for everyone, changing at midnight in Lisbon. You get one game a day. At the end you can share your result: it shows the clues, never the colours.' },
      { title: 'Championship', text: 'The room creator can choose best of 3 or best of 5. The first to reach 2 or 3 points is the champion; if the lead is tied, you play another round. Then points start again from zero. With No end, points simply keep adding up.' },
      { title: 'Reviewing the game', text: 'At the end, open Review the game to see how many codes were still possible after each guess, and which guess was best: the one that ruled out the largest share.' },
      { title: 'Statistics', text: 'The Standings tab shows each player’s codes cracked, average tries, best game, longest run of rounds won and championships.' },
      { title: 'Time per try', text: 'The room creator can allow 30 seconds, 1 or 2 minutes per try. When time runs out, four placed colours are played as they are; if any is missing, you lose the try.' },
      { title: 'Notes', text: 'Press Notes, next to the try number, to think before you play. Drag colours to the column for each hole, to Ruled out, to In the code if you know it is there, or to Right spot if you also know where. What you are sure of stays visible even with the notes closed. From there you can drag colours into your guess. Only you can see your notes.' },
      { title: 'Reactions', text: 'In a room, tap the face next to the tabs to send a reaction. Everyone sees it for a few seconds, with your name.' },
      { title: 'My history', text: 'Keeps your results against each person, across all rooms, and how many days in a row you cracked the daily challenge. It is tied to a personal code you can use on another phone.' },
    ],
    winTitle: 'Who wins',
    winText: 'In One hides and Same code, each round is worth 1 point for whoever uses the fewest tries. With the same tries, the fastest wins; if even the time is equal, each of them gets 1 point, but if everyone is tied nobody scores. Your time only starts when you see the board. Not cracking it is worse than cracking it on try 12. In a Race, the point goes to the first to crack it. The standings last as long as the room.',
    gamesTitle: 'Games in a room',
    gamesText: 'A room can have 2 to 8 players. Its creator picks one of three games before the first one starts. After that it is fixed; to play another, create a new room.',
    games: {
      chave: 'One player hides the code and the others crack it; the next game someone else hides. This is the classic, best with two. With more, the guessers share one guess, which is only played when everyone agrees. The round ends once everyone has hidden a code, and tries are added up.',
      corrida: 'The computer hides the same code for everyone and each player has their own board. You can see which try the others are on and their latest clues, but not their colours. It ends as soon as someone cracks it, and they get the point. Speed counts, not the number of tries.',
      mesma: 'It is also the same code for everyone, each on their own board, but nobody is cut short: the round only ends when everyone has cracked the code or used all twelve tries. The point goes to whoever used the fewest. This is the fairest game, because the code is the same. Anyone away for 2 minutes stops holding up the others.',
    },
  },
};

const es: Messages = {
  locale: 'es-ES',
  language: 'Idioma',
  theme: { light: 'Cambiar a modo claro', dark: 'Cambiar a modo oscuro' },
  tagline: 'Uno esconde cuatro colores. El otro tiene doce intentos.',
  name: 'Tu nombre',
  roomCode: 'Código de la sala',
  create: 'Crear sala',
  join: 'Entrar en la sala',
  haveCode: '¿Ya tienes un código?',
  howToPlay: 'Cómo se juega',
  back: 'Volver',
  share: 'Compartir sala',
  shareText: (c) => `Juega a Mastermind conmigo. Código de la sala: ${c}`,
  copied: 'Enlace copiado',
  leave: 'Salir de la sala',
  leaveConfirm: '¿Salir de la sala? Pierdes tu sitio y tus puntos.',
  loading: 'Abriendo la sala…',
  offline: 'Sin conexión. Intentándolo de nuevo…',
  solo: 'Jugar solo',
  soloIntro: 'El ordenador esconde la clave. Tienes doce intentos.',
  soloScore: (w, p) => `Has ganado ${w} de ${p}`,
  soloLeave: 'Terminar',
  soloLeaveConfirm: '¿Terminar? Pierdes la partida y el resultado.',
  again: 'Jugar otra vez',
  daily: 'Reto del día',
  dailyIntro: 'La misma clave para todos, solo hoy.',
  dailyTomorrow: 'Mañana habrá otro.',
  shareResult: 'Compartir resultado',
  resultCopied: 'Resultado copiado',
  game: 'Juego',
  games: { chave: 'Uno esconde', corrida: 'Carrera', mesma: 'Misma clave' },
  gameHelp: {
    chave: 'Un jugador elige la clave y los demás intentan descubrirla. La ronda acaba cuando todos hayan elegido una. Gana quien use menos intentos; si hay empate, quien sea más rápido.',
    corrida: 'El ordenador esconde una clave igual para todos, cada uno en su tablero. Gana quien acierte primero, aunque use más intentos.',
    mesma: 'El ordenador esconde una clave igual para todos, cada uno en su tablero. Todos juegan hasta el final. Gana quien use menos intentos; si hay empate, quien sea más rápido.',
  },
  gameStays: 'Después de la primera partida ya no cambia en esta sala.',
  ready: (n) => `Todo listo: ${n} jugadores.`,
  series: 'Campeonato',
  endless: 'Sin fin',
  bestOf: (n) => `Al mejor de ${n}`,
  seriesHelp: (n) => `Gana el campeonato quien llegue primero a ${n} puntos.`,
  newSeries: 'Nuevo campeonato',
  youChampion: '¡Has ganado el campeonato!',
  champion: (n) => `${n} ha ganado el campeonato`,
  sameAgain: 'Nueva clave',
  wonRound: '¡Has ganado la ronda!',
  lostRound: (n) => `Ronda para ${n}`,
  allTied: '¡Empate!',
  byTime: 'decidió el tiempo',
  timeSpent: 'Tiempo usado',
  solvedWaiting: (n, time) => `La descubriste en el intento ${n}, en ${time}. Esperando a los demás…`,
  review: 'Repasar la partida',
  reviewHelp: (n) => `Al principio había ${n} claves posibles. Mira cuántas quedaban después de cada jugada.`,
  keysLeft: (n) => (n === 1 ? 'queda 1' : `quedan ${n}`),
  bestGuess: 'la mejor',
  decimal: (n) => n.toFixed(1).replace('.', ','),
  stats: { title: 'Estadísticas', solved: 'Claves descubiertas', average: 'Media de intentos', best: 'Mejor partida', streak: 'Rondas ganadas seguidas', titles: 'Campeonatos' },
  raceAgain: 'Nueva carrera',
  wonRace: '¡Has ganado la carrera!',
  lostRace: (n) => `${n} la descubrió primero`,
  nobodyCracked: 'Nadie descubrió la clave',
  outOfTries: 'Se acabaron tus intentos. Esperando a los demás…',
  noGuesses: 'aún no ha jugado',
  turnTime: 'Tiempo por jugada',
  noLimit: 'Sin límite',
  timeLeft: 'Tiempo restante',
  missed: 'Tiempo agotado',
  changeRules: 'Cambiar reglas',
  sound: 'Sonido y vibración',
  ranking: 'Clasificación',
  points: (n) => (n === 1 ? '1 punto' : `${n} puntos`),
  gameTab: 'Juego',
  round: (n) => `Ronda ${n}`,
  roundOpen: 'en curso',
  roundTie: 'empate',
  roundContinues: (n) => `La ronda ${n} acaba cuando todos hayan escondido una clave.`,
  roundTied: (n) => `Ronda ${n} empatada: nadie puntúa.`,
  roundWon: (n, w) => `Ronda ${n}: 1 punto para ${w}`,
  leading: (n, s) => `${n} va ganando ${s}`,
  tied: (s) => `Empate a ${s}`,
  notes: 'Notas',
  notesFor: (n) => `Notas del hueco ${n}`,
  notesOut: 'Fuera',
  notesIn: 'Dentro',
  notesSure: 'Posición correcta',
  notesSureFor: (n) => `Correcta en el hueco ${n}`,
  notesClear: 'Borrar',
  you: 'tú',
  away: 'ausente',
  waitingPlayers: 'Comparte el código y espera a que alguien entre.',
  waitingStart: (h) => `Todo listo. ${h} elige la primera clave.`,
  start: 'Empezar partida',
  repeats: 'Colores repetidos',
  modes: { pares: 'Hasta 2 iguales', unicas: 'Nunca se repite' },
  chooseSecret: 'Elige la clave secreta',
  otherChooses: (n) => `${n} está eligiendo la clave…`,
  setSecret: 'Esconder clave',
  attempt: (n, m) => `Intento ${n} de ${m}`,
  yourSecret: 'Tu clave',
  submit: 'Jugar',
  agree: (d, t) => `De acuerdo (${d}/${t})`,
  dragHint: 'Arrastra los colores a los huecos',
  cracked: '¡Has descubierto la clave!',
  crackedByOthers: 'Han descubierto tu clave',
  resisted: '¡Tu clave ha resistido!',
  notCracked: 'Se acabaron los intentos',
  secretWas: 'La clave era',
  next: (n) => `Siguiente partida: elige ${n}`,
  nextYou: 'Siguiente partida: eliges tú',
  hole: (n) => `Hueco ${n}`,
  empty: 'vacío',
  colorsRight: (n) => `Colores correctos: ${n}`,
  positionsRight: (n) => `Posiciones correctas: ${n}`,
  colors: {
    branco: 'Blanco', cinzento: 'Gris', laranja: 'Naranja', rosa: 'Rosa',
    vermelho: 'Rojo', azul: 'Azul', verde: 'Verde', amarelo: 'Amarillo',
  },
  history: 'Mi historial',
  loadingHistory: 'Abriendo el historial…',
  offlineHistory: 'Sin conexión. Inténtalo de nuevo en un momento.',
  days: (n) => (n === 1 ? '1 día' : `${n} días`),
  bestStreak: (d) => `Mejor racha: ${d}`,
  streakNow: (d) => `Racha: ${d}`,
  previousMonth: 'Mes anterior',
  nextMonth: 'Mes siguiente',
  dayResult: (n) => (n === undefined ? 'no jugaste' : n === null ? 'no la descubriste' : `descubierta en ${n}`),
  versus: 'Contra quién has jugado',
  noRivals: 'Todavía nada. Cada ronda que juegues en una sala queda aquí, aunque la sala se borre.',
  youLead: 'vas ganando',
  theyLead: 'vas perdiendo',
  even: 'empatados',
  ties: (n) => (n === 1 ? '1 empate' : `${n} empates`),
  lifetime: (you, s, other) => `Desde siempre: ${you} ${s} ${other}`,
  yourKey: 'Tu código personal',
  keyHelp: 'El historial se guarda con este código, sin cuenta ni correo. Úsalo para tener el mismo historial en otro móvil. No lo compartas: quien lo tenga puede ver y borrar tu historial.',
  showKey: 'Mostrar código',
  otherKey: '¿Ya tienes un código?',
  useKey: 'Usar este código',
  unknownKey: 'No hay ningún historial con ese código. Revisa las letras.',
  keyDone: 'Listo. Este dispositivo ya usa ese historial.',
  replaceKeyConfirm: '¿Cambiar de historial? El de este dispositivo solo vuelve con su propio código.',
  forget: 'Borrar mi historial',
  forgetConfirm: '¿Borrar tu historial para siempre?',
  react: 'Reaccionar',
  reactions: { riso: 'Risa', susto: 'Susto', fogo: 'Fuego', palmas: 'Aplausos', pensar: 'Pensando', choro: 'Llanto' },
  install: 'Instalar en el móvil',
  installApple: 'En Safari, toca Compartir y luego Añadir a pantalla de inicio.',
  errors: {
    nameRequired: 'Escribe tu nombre.',
    nameTooLong: 'El nombre puede tener hasta 16 letras.',
    nameTaken: 'Ya hay alguien con ese nombre en la sala. Si eres tú, espera 30 segundos e inténtalo de nuevo.',
    badRoomCode: 'El código tiene 6 dígitos.',
    roomNotFound: 'Esa sala no existe o ya se ha borrado.',
    roomFull: 'La sala está llena.',
    notInRoom: 'Ya no estás en esta sala. Vuelve a entrar con tu nombre.',
    hostOnly: 'Solo quien creó la sala cambia las reglas.',
    betweenGames: 'Las reglas solo cambian entre partidas.',
    gameFixed: 'El juego de esta sala ya está elegido. Para jugar a otro, crea una sala nueva.',
    needPlayers: 'Hace falta al menos un jugador más.',
    notYourTurn: 'Ahora no es tu turno.',
    breaksRules: 'Esos colores no respetan las reglas de la sala.',
    draftChanged: 'La jugada ha cambiado. Mírala otra vez antes de confirmar.',
    badKey: 'Ese código no está completo. Son 12 letras y números.',
    badRequest: 'Solicitud no válida.',
    busy: 'La sala está ocupada. Inténtalo de nuevo.',
    noDatabase: 'Falta conectar la base de datos Redis a este proyecto en Vercel.',
    unknown: 'Algo ha ido mal. Inténtalo de nuevo.',
  },
  rules: {
    intro: 'Un jugador esconde una clave de cuatro colores. El otro intenta descubrirla en doce intentos, con dos pistas cada vez.',
    steps: [
      { title: 'Crea una sala o entra en una', text: 'Escribe tu nombre. Comparte el código de 6 dígitos, o usa el que te han dado.' },
      { title: 'Esconde la clave', text: 'Quien elige arrastra cuatro colores a los huecos. Solo esa persona la ve hasta el final.' },
      { title: 'Intenta adivinar', text: 'Arrastra los colores a los huecos y pulsa Jugar. Tocar un color también lo coloca; tocar un hueco lo vacía.' },
      { title: 'Lee las pistas', text: 'A la izquierda, en blanco, ves cuántos colores has acertado. A la derecha, en rojo, cuántos están en su sitio.' },
    ],
    exampleTitle: 'Un ejemplo',
    exampleSecret: 'Clave',
    exampleGuess: 'Jugada',
    exampleWhite: 'Blanco 2: el rojo y el verde forman parte de la clave.',
    exampleRed: 'Rojo 1: solo el rojo está en su sitio.',
    modesTitle: 'Colores repetidos',
    modesText: 'Quien creó la sala elige entre partidas: cada color puede aparecer hasta 2 veces, o nunca se repite. La regla vale para la clave y para las jugadas.',
    more: [
      { title: 'Jugar solo', text: 'El ordenador elige una clave al azar y tú intentas descubrirla. No necesitas nombre ni código, y también eliges si los colores se pueden repetir.' },
      { title: 'Reto del día', text: 'Una clave al día, igual para todos, que cambia a medianoche de Lisboa. Solo tienes una partida al día. Al final puedes compartir el resultado: muestra las pistas, nunca los colores.' },
      { title: 'Campeonato', text: 'Quien creó la sala puede elegir al mejor de 3 o de 5. Gana quien llegue primero a 2 o 3 puntos; si hay empate en cabeza, se juega otra ronda. Después los puntos vuelven a cero. Sin fin, los puntos se suman sin parar.' },
      { title: 'Repasar la partida', text: 'Al final, abre Repasar la partida para ver cuántas claves seguían siendo posibles después de cada jugada, y cuál fue la mejor: la que descartó la mayor parte.' },
      { title: 'Estadísticas', text: 'En la pestaña Clasificación ves, para cada jugador, las claves descubiertas, la media de intentos, la mejor partida, la mayor racha de rondas ganadas y los campeonatos.' },
      { title: 'Tiempo por jugada', text: 'Quien creó la sala puede dar 30 segundos, 1 o 2 minutos a cada jugada. Cuando se acaba el tiempo, los cuatro colores se juegan como están; si falta alguno, pierdes el intento.' },
      { title: 'Notas', text: 'Pulsa Notas, junto al número del intento, para pensar antes de jugar. Arrastra los colores a la columna de cada hueco, a Fuera, a Dentro si sabes que está en la clave, o a Posición correcta si también sabes dónde. Lo seguro queda a la vista aunque cierres las notas. Desde ahí puedes arrastrarlos a la jugada. Solo tú ves tus notas.' },
      { title: 'Reacciones', text: 'En una sala, toca la cara junto a las pestañas para enviar una reacción. Todos la ven unos segundos, con tu nombre.' },
      { title: 'Mi historial', text: 'Guarda los resultados contra cada persona, en todas las salas, y los días seguidos en que descubriste el reto. Va unido a un código personal que puedes usar en otro móvil.' },
    ],
    winTitle: 'Quién gana',
    winText: 'En Uno esconde y en Misma clave, cada ronda da 1 punto a quien use menos intentos. Con los mismos, gana quien tardó menos; si hasta el tiempo es igual, cada uno de ellos gana 1 punto, pero si empatan todos nadie puntúa. Tu tiempo solo cuenta desde que ves el tablero. No descubrirla es peor que descubrirla en el intento 12. En la Carrera, el punto es de quien acierta primero. La clasificación dura mientras exista la sala.',
    gamesTitle: 'Los juegos de una sala',
    gamesText: 'Una sala puede tener de 2 a 8 jugadores. Quien la creó elige uno de tres juegos antes de la primera partida. Después queda fijo; para jugar a otro, se crea una sala nueva.',
    games: {
      chave: 'Un jugador esconde la clave y los demás la descubren; en la partida siguiente esconde otro. Es el juego clásico, mejor entre dos. Con más, quienes adivinan comparten la misma jugada, que solo se envía cuando todos están de acuerdo. La ronda acaba cuando todos han escondido una clave, y se suman los intentos.',
      corrida: 'El ordenador esconde la misma clave para todos y cada uno tiene su tablero. Ves en qué intento van los demás y sus últimas pistas, pero no sus colores. Acaba en cuanto alguien acierta, y el punto es suyo. Cuenta la velocidad, no el número de intentos.',
      mesma: 'También es la misma clave para todos, cada uno en su tablero, pero nadie se queda a medias: la ronda solo acaba cuando todos han descubierto la clave o gastado los doce intentos. El punto es de quien usó menos. Es el más justo, porque la clave es igual. Quien se ausente 2 minutos deja de retrasar a los demás.',
    },
  },
};

const fr: Messages = {
  locale: 'fr-FR',
  language: 'Langue',
  theme: { light: 'Passer en mode clair', dark: 'Passer en mode sombre' },
  tagline: 'L’un cache quatre couleurs. L’autre a douze essais.',
  name: 'Ton nom',
  roomCode: 'Code du salon',
  create: 'Créer un salon',
  join: 'Rejoindre le salon',
  haveCode: 'Tu as déjà un code ?',
  howToPlay: 'Comment jouer',
  back: 'Retour',
  share: 'Partager le salon',
  shareText: (c) => `Joue au Mastermind avec moi. Code du salon : ${c}`,
  copied: 'Lien copié',
  leave: 'Quitter le salon',
  leaveConfirm: 'Quitter le salon ? Tu perds ta place et tes points.',
  loading: 'Ouverture du salon…',
  offline: 'Pas de connexion. Nouvel essai…',
  solo: 'Jouer en solo',
  soloIntro: 'L’ordinateur cache le code. Tu as douze essais.',
  soloScore: (w, p) => `${w} gagnées sur ${p}`,
  soloLeave: 'Terminer',
  soloLeaveConfirm: 'Terminer ? Tu perds la partie et ton score.',
  again: 'Rejouer',
  daily: 'Défi du jour',
  dailyIntro: 'Le même code pour tout le monde, aujourd’hui seulement.',
  dailyTomorrow: 'Un nouveau défi arrive demain.',
  shareResult: 'Partager le résultat',
  resultCopied: 'Résultat copié',
  game: 'Jeu',
  games: { chave: 'L’un cache', corrida: 'Course', mesma: 'Même code' },
  gameHelp: {
    chave: 'Un joueur choisit le code et les autres essaient de le trouver. La manche se termine quand tout le monde en a choisi un. Le moins d’essais gagne ; à égalité, le plus rapide.',
    corrida: 'L’ordinateur cache un même code pour tous, chacun sur son plateau. Le premier à trouver gagne, même avec plus d’essais.',
    mesma: 'L’ordinateur cache un même code pour tous, chacun sur son plateau. Tout le monde joue jusqu’au bout. Le moins d’essais gagne ; à égalité, le plus rapide.',
  },
  gameStays: 'Après la première partie, il ne change plus dans ce salon.',
  ready: (n) => `Tout est prêt : ${n} joueurs.`,
  series: 'Championnat',
  endless: 'Sans fin',
  bestOf: (n) => (n === 3 ? '2 manches gagnantes' : '3 manches gagnantes'),
  seriesHelp: (n) => `Le premier à atteindre ${n} points gagne le championnat.`,
  newSeries: 'Nouveau championnat',
  youChampion: 'Tu as gagné le championnat !',
  champion: (n) => `${n} a gagné le championnat`,
  sameAgain: 'Nouveau code',
  wonRound: 'Tu as gagné la manche !',
  lostRound: (n) => `Manche pour ${n}`,
  allTied: 'Égalité !',
  byTime: 'le temps a décidé',
  timeSpent: 'Temps utilisé',
  solvedWaiting: (n, time) => `Trouvé à l’essai ${n}, en ${time}. On attend les autres…`,
  review: 'Revoir la partie',
  reviewHelp: (n) => `Au début, il y avait ${n} codes possibles. Regarde combien il en restait après chaque essai.`,
  keysLeft: (n) => `reste ${n}`,
  bestGuess: 'le meilleur',
  decimal: (n) => n.toFixed(1).replace('.', ','),
  stats: { title: 'Statistiques', solved: 'Codes trouvés', average: 'Moyenne d’essais', best: 'Meilleure partie', streak: 'Manches gagnées de suite', titles: 'Championnats' },
  raceAgain: 'Nouvelle course',
  wonRace: 'Tu as gagné la course !',
  lostRace: (n) => `${n} a trouvé en premier`,
  nobodyCracked: 'Personne n’a trouvé le code',
  outOfTries: 'Tu n’as plus d’essais. On attend les autres…',
  noGuesses: 'pas encore joué',
  turnTime: 'Temps par essai',
  noLimit: 'Sans limite',
  timeLeft: 'Temps restant',
  missed: 'Temps écoulé',
  changeRules: 'Changer les règles',
  sound: 'Son et vibration',
  ranking: 'Classement',
  points: (n) => (n <= 1 ? `${n} point` : `${n} points`),
  gameTab: 'Jeu',
  round: (n) => `Manche ${n}`,
  roundOpen: 'en cours',
  roundTie: 'égalité',
  roundContinues: (n) => `La manche ${n} se termine quand tout le monde a caché un code.`,
  roundTied: (n) => `Manche ${n} : égalité, aucun point.`,
  roundWon: (n, w) => `Manche ${n} : 1 point pour ${w}`,
  leading: (n, s) => `${n} mène ${s}`,
  tied: (s) => `Égalité ${s}`,
  notes: 'Notes',
  notesFor: (n) => `Notes du trou ${n}`,
  notesOut: 'Exclues',
  notesIn: 'Dedans',
  notesSure: 'Bonne place',
  notesSureFor: (n) => `Bonne au trou ${n}`,
  notesClear: 'Effacer',
  you: 'toi',
  away: 'absent',
  waitingPlayers: 'Partage le code et attends que quelqu’un arrive.',
  waitingStart: (h) => `Tout est prêt. ${h} choisit le premier code.`,
  start: 'Commencer la partie',
  repeats: 'Couleurs répétées',
  modes: { pares: 'Jusqu’à 2 pareilles', unicas: 'Jamais répétées' },
  chooseSecret: 'Choisis le code secret',
  otherChooses: (n) => `${n} choisit le code…`,
  setSecret: 'Cacher le code',
  attempt: (n, m) => `Essai ${n} sur ${m}`,
  yourSecret: 'Ton code',
  submit: 'Jouer',
  agree: (d, t) => `D’accord (${d}/${t})`,
  dragHint: 'Glisse les couleurs dans les trous',
  cracked: 'Tu as trouvé le code !',
  crackedByOthers: 'Ton code a été trouvé',
  resisted: 'Ton code a résisté !',
  notCracked: 'Plus d’essais',
  secretWas: 'Le code était',
  next: (n) => `Partie suivante : ${n} choisit`,
  nextYou: 'Partie suivante : à toi de choisir',
  hole: (n) => `Trou ${n}`,
  empty: 'vide',
  colorsRight: (n) => `Bonnes couleurs : ${n}`,
  positionsRight: (n) => `Bonnes positions : ${n}`,
  colors: {
    branco: 'Blanc', cinzento: 'Gris', laranja: 'Orange', rosa: 'Rose',
    vermelho: 'Rouge', azul: 'Bleu', verde: 'Vert', amarelo: 'Jaune',
  },
  history: 'Mon historique',
  loadingHistory: 'Ouverture de l’historique…',
  offlineHistory: 'Pas de connexion. Réessaie dans un instant.',
  days: (n) => (n <= 1 ? `${n} jour` : `${n} jours`),
  bestStreak: (d) => `Meilleure série : ${d}`,
  streakNow: (d) => `Série : ${d}`,
  previousMonth: 'Mois précédent',
  nextMonth: 'Mois suivant',
  dayResult: (n) => (n === undefined ? 'pas joué' : n === null ? 'pas trouvé' : `trouvé en ${n}`),
  versus: 'Contre qui tu as joué',
  noRivals: 'Rien pour l’instant. Chaque manche jouée dans un salon reste ici, même une fois le salon supprimé.',
  youLead: 'tu mènes',
  theyLead: 'tu es derrière',
  even: 'à égalité',
  ties: (n) => (n === 1 ? '1 égalité' : `${n} égalités`),
  lifetime: (you, s, other) => `Depuis toujours : ${you} ${s} ${other}`,
  yourKey: 'Ton code personnel',
  keyHelp: 'L’historique est gardé avec ce code, sans compte ni e-mail. Utilise-le pour retrouver le même historique sur un autre téléphone. Ne le partage pas : qui l’a peut voir et supprimer ton historique.',
  showKey: 'Afficher le code',
  otherKey: 'Tu as déjà un code ?',
  useKey: 'Utiliser ce code',
  unknownKey: 'Aucun historique avec ce code. Vérifie les lettres.',
  keyDone: 'C’est fait. Cet appareil utilise maintenant cet historique.',
  replaceKeyConfirm: 'Changer d’historique ? Celui de cet appareil ne revient qu’avec son propre code.',
  forget: 'Supprimer mon historique',
  forgetConfirm: 'Supprimer ton historique pour toujours ?',
  react: 'Réagir',
  reactions: { riso: 'Rire', susto: 'Choc', fogo: 'Feu', palmas: 'Applaudissements', pensar: 'Réflexion', choro: 'Larmes' },
  install: 'Installer sur le téléphone',
  installApple: 'Dans Safari, touche Partager puis Sur l’écran d’accueil.',
  errors: {
    nameRequired: 'Écris ton nom.',
    nameTooLong: 'Le nom peut avoir 16 lettres au maximum.',
    nameTaken: 'Quelqu’un porte déjà ce nom dans le salon. Si c’est toi, attends 30 secondes et réessaie.',
    badRoomCode: 'Le code a 6 chiffres.',
    roomNotFound: 'Ce salon n’existe pas ou a été supprimé.',
    roomFull: 'Le salon est complet.',
    notInRoom: 'Tu n’es plus dans ce salon. Rejoins-le avec ton nom.',
    hostOnly: 'Seule la personne qui a créé le salon change les règles.',
    betweenGames: 'Les règles ne changent qu’entre deux parties.',
    gameFixed: 'Le jeu de ce salon est déjà choisi. Pour jouer à un autre, crée un nouveau salon.',
    needPlayers: 'Il faut au moins un joueur de plus.',
    notYourTurn: 'Ce n’est pas ton tour.',
    breaksRules: 'Ces couleurs ne respectent pas les règles du salon.',
    draftChanged: 'La proposition a changé. Regarde-la avant de confirmer.',
    badKey: 'Ce code est incomplet. Il a 12 lettres et chiffres.',
    badRequest: 'Requête invalide.',
    busy: 'Le salon est occupé. Réessaie.',
    noDatabase: 'Il reste à connecter la base de données Redis à ce projet sur Vercel.',
    unknown: 'Un problème est survenu. Réessaie.',
  },
  rules: {
    intro: 'Un joueur cache un code de quatre couleurs. L’autre essaie de le trouver en douze essais, avec deux indices à chaque fois.',
    steps: [
      { title: 'Crée ou rejoins un salon', text: 'Écris ton nom. Partage le code à 6 chiffres, ou utilise celui qu’on t’a donné.' },
      { title: 'Cache le code', text: 'La personne qui choisit glisse quatre couleurs dans les trous. Elle seule le voit jusqu’à la fin.' },
      { title: 'Essaie de deviner', text: 'Glisse les couleurs dans les trous et appuie sur Jouer. Toucher une couleur la place aussi ; toucher un trou le vide.' },
      { title: 'Lis les indices', text: 'À gauche, en blanc, le nombre de bonnes couleurs. À droite, en rouge, le nombre de couleurs bien placées.' },
    ],
    exampleTitle: 'Un exemple',
    exampleSecret: 'Code',
    exampleGuess: 'Essai',
    exampleWhite: 'Blanc 2 : le rouge et le vert font partie du code.',
    exampleRed: 'Rouge 1 : seul le rouge est bien placé.',
    modesTitle: 'Couleurs répétées',
    modesText: 'La personne qui a créé le salon choisit entre deux parties : chaque couleur peut apparaître 2 fois au maximum, ou ne se répète jamais. La règle vaut pour le code et pour les essais.',
    more: [
      { title: 'Jouer en solo', text: 'L’ordinateur choisit un code au hasard et tu essaies de le trouver. Pas besoin de nom ni de code de salon, et tu choisis aussi si les couleurs peuvent se répéter.' },
      { title: 'Défi du jour', text: 'Un code par jour, le même pour tout le monde, qui change à minuit à Lisbonne. Tu as une seule partie par jour. À la fin, tu peux partager ton résultat : il montre les indices, jamais les couleurs.' },
      { title: 'Championnat', text: 'La personne qui a créé le salon peut choisir 2 ou 3 manches gagnantes. Le premier à atteindre 2 ou 3 points gagne ; en cas d’égalité en tête, on joue une manche de plus. Ensuite, les points repartent de zéro. Sans fin, les points s’additionnent sans s’arrêter.' },
      { title: 'Revoir la partie', text: 'À la fin, ouvre Revoir la partie pour voir combien de codes restaient possibles après chaque essai, et quel essai était le meilleur : celui qui en a éliminé la plus grande part.' },
      { title: 'Statistiques', text: 'L’onglet Classement montre, pour chaque joueur, les codes trouvés, la moyenne d’essais, la meilleure partie, la plus longue série de manches gagnées et les championnats.' },
      { title: 'Temps par essai', text: 'La personne qui a créé le salon peut donner 30 secondes, 1 ou 2 minutes par essai. Quand le temps est écoulé, les quatre couleurs sont jouées telles quelles ; s’il en manque une, tu perds l’essai.' },
      { title: 'Notes', text: 'Appuie sur Notes, à côté de l’essai, pour réfléchir avant de jouer. Glisse les couleurs dans la colonne de chaque trou, dans Exclues, dans Dedans si tu sais que la couleur y est, ou dans Bonne place si tu sais aussi où. Tes certitudes restent visibles même si tu fermes les notes. De là, tu peux les glisser dans ta proposition. Toi seul·e vois tes notes.' },
      { title: 'Réactions', text: 'Dans un salon, touche le visage à côté des onglets pour envoyer une réaction. Tout le monde la voit quelques secondes, avec ton nom.' },
      { title: 'Mon historique', text: 'Garde tes résultats contre chaque personne, dans tous les salons, et le nombre de jours de suite où tu as trouvé le défi. Il est lié à un code personnel que tu peux utiliser sur un autre téléphone.' },
    ],
    winTitle: 'Qui gagne',
    winText: 'Dans L’un cache et Même code, chaque manche donne 1 point à qui utilise le moins d’essais. À essais égaux, le plus rapide gagne ; si même le temps est égal, chacun gagne 1 point, mais si tout le monde est à égalité personne ne marque. Ton temps ne compte qu’à partir du moment où tu vois le plateau. Ne pas trouver est pire que trouver au 12e essai. Dans la Course, le point va à la première personne qui trouve. Le classement dure aussi longtemps que le salon.',
    gamesTitle: 'Les jeux d’un salon',
    gamesText: 'Un salon peut accueillir de 2 à 8 joueurs. La personne qui l’a créé choisit un jeu parmi trois avant la première partie. Ensuite il ne change plus ; pour jouer à un autre, il faut créer un nouveau salon.',
    games: {
      chave: 'Un joueur cache le code et les autres le trouvent ; à la partie suivante, quelqu’un d’autre le cache. C’est le jeu classique, idéal à deux. À plusieurs, ceux qui devinent partagent la même proposition, qui part quand tout le monde est d’accord. La manche se termine quand tout le monde a caché un code, et les essais s’additionnent.',
      corrida: 'L’ordinateur cache le même code pour tous et chacun a son plateau. Tu vois à quel essai en sont les autres et leurs derniers indices, mais pas leurs couleurs. La partie s’arrête dès que quelqu’un trouve, et le point est pour cette personne. C’est la vitesse qui compte, pas le nombre d’essais.',
      mesma: 'C’est aussi le même code pour tous, chacun sur son plateau, mais personne n’est interrompu : la manche se termine quand tout le monde a trouvé le code ou utilisé ses douze essais. Le point va à qui en a utilisé le moins. C’est le jeu le plus juste, car le code est le même. Après 2 minutes d’absence, on n’attend plus un joueur.',
    },
  },
};

export const MESSAGES: Record<Lang, Messages> = { pt, en, es, fr };

/** 83 → 1:23. Igual em todas as línguas. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export const isLang = (value: unknown): value is Lang => typeof value === 'string' && Object.hasOwn(LANGS, value);

/** A primeira língua do browser que suportamos; inglês se não houver nenhuma. */
export function detectLang(preferred: readonly string[]): Lang {
  return preferred.map((l) => l.slice(0, 2).toLowerCase()).find(isLang) ?? 'en';
}

export const I18nContext = createContext<Messages>(pt);
export const useT = () => useContext(I18nContext);
