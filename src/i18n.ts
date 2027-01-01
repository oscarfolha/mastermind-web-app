import { createContext, useContext } from 'react';
import type { Color, Mode } from '../shared/game.js';
import type { ErrorCode } from '../shared/protocol.js';

export const LANGS = { pt: 'Português', en: 'English', es: 'Español', fr: 'Français' } as const;
export type Lang = keyof typeof LANGS;

export interface Messages {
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
  games: { chave: string; corrida: string };
  raceIntro: string;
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
  wins: (n: number) => string;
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
    /** Solo, desafio, corrida e tempo. */
    more: { title: string; text: string }[];
    teamTitle: string;
    teamText: string;
    winTitle: string;
    winText: string;
  };
}

const pt: Messages = {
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
  leaveConfirm: 'Sair da sala? Perdes o teu lugar e as tuas vitórias.',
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
  games: { chave: 'Um esconde', corrida: 'Corrida' },
  raceIntro: 'O computador esconde uma chave igual para todos. Ganha o primeiro a descobrir.',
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
  ranking: 'Ranking',
  wins: (n) => (n === 1 ? '1 vitória' : `${n} vitórias`),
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
    needPlayers: 'É preciso pelo menos mais um jogador.',
    notYourTurn: 'Agora não é a tua vez.',
    breaksRules: 'Essas cores não respeitam as regras da sala.',
    draftChanged: 'A jogada mudou. Vê outra vez antes de confirmar.',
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
      { title: 'Corrida', text: 'Em vez de um esconder, o computador escolhe a chave e cada jogador tem o seu tabuleiro. Vês em que tentativa vão os outros e as últimas pistas deles, mas não as cores. Ganha o primeiro a acertar.' },
      { title: 'Tempo por jogada', text: 'Quem criou a sala pode dar 30 segundos, 1 ou 2 minutos a cada jogada. Quando o tempo acaba, as quatro cores seguem como estão; se faltar alguma, perdes a tentativa.' },
    ],
    teamTitle: 'Mais de dois jogadores',
    teamText: 'Um escolhe e os outros partilham a mesma jogada. Só segue quando todos concordam, e mudar uma cor anula as confirmações.',
    winTitle: 'Quem ganha',
    winText: 'Quem descobre a chave ganha uma vitória. Se resistir às doze tentativas, a vitória é de quem a escolheu. Depois trocam de papel. O ranking dura enquanto a sala existir.',
  },
};

const en: Messages = {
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
  leaveConfirm: 'Leave the room? You will lose your seat and your wins.',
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
  games: { chave: 'One hides', corrida: 'Race' },
  raceIntro: 'The computer hides one code for everyone. The first to crack it wins.',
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
  ranking: 'Ranking',
  wins: (n) => (n === 1 ? '1 win' : `${n} wins`),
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
    needPlayers: 'You need at least one more player.',
    notYourTurn: 'It is not your turn right now.',
    breaksRules: 'Those colours break the room rules.',
    draftChanged: 'The guess changed. Check it again before agreeing.',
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
      { title: 'Race', text: 'Instead of one player hiding, the computer picks the code and each player has their own board. You can see which try the others are on and their latest clues, but not their colours. The first to crack it wins.' },
      { title: 'Time per try', text: 'The room creator can allow 30 seconds, 1 or 2 minutes per try. When time runs out, four placed colours are played as they are; if any is missing, you lose the try.' },
    ],
    teamTitle: 'More than two players',
    teamText: 'One picks and the others share the same guess. It is only played when everyone agrees, and changing a colour clears the agreements.',
    winTitle: 'Who wins',
    winText: 'Crack the code and you get a win. If it survives all twelve tries, the win goes to whoever picked it. Then you swap roles. The ranking lasts as long as the room.',
  },
};

const es: Messages = {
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
  leaveConfirm: '¿Salir de la sala? Pierdes tu sitio y tus victorias.',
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
  games: { chave: 'Uno esconde', corrida: 'Carrera' },
  raceIntro: 'El ordenador esconde una clave igual para todos. Gana quien la descubra primero.',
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
  wins: (n) => (n === 1 ? '1 victoria' : `${n} victorias`),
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
    needPlayers: 'Hace falta al menos un jugador más.',
    notYourTurn: 'Ahora no es tu turno.',
    breaksRules: 'Esos colores no respetan las reglas de la sala.',
    draftChanged: 'La jugada ha cambiado. Mírala otra vez antes de confirmar.',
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
      { title: 'Carrera', text: 'En vez de que uno esconda, el ordenador elige la clave y cada jugador tiene su tablero. Ves en qué intento van los demás y sus últimas pistas, pero no sus colores. Gana quien acierte primero.' },
      { title: 'Tiempo por jugada', text: 'Quien creó la sala puede dar 30 segundos, 1 o 2 minutos a cada jugada. Cuando se acaba el tiempo, los cuatro colores se juegan como están; si falta alguno, pierdes el intento.' },
    ],
    teamTitle: 'Más de dos jugadores',
    teamText: 'Uno elige y los demás comparten la misma jugada. Solo se envía cuando todos están de acuerdo, y cambiar un color anula las confirmaciones.',
    winTitle: 'Quién gana',
    winText: 'Quien descubre la clave suma una victoria. Si resiste los doce intentos, la victoria es de quien la eligió. Después se cambian los papeles. La clasificación dura mientras exista la sala.',
  },
};

const fr: Messages = {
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
  leaveConfirm: 'Quitter le salon ? Tu perds ta place et tes victoires.',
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
  games: { chave: 'L’un cache', corrida: 'Course' },
  raceIntro: 'L’ordinateur cache un même code pour tous. Le premier à le trouver gagne.',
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
  wins: (n) => (n <= 1 ? `${n} victoire` : `${n} victoires`),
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
    needPlayers: 'Il faut au moins un joueur de plus.',
    notYourTurn: 'Ce n’est pas ton tour.',
    breaksRules: 'Ces couleurs ne respectent pas les règles du salon.',
    draftChanged: 'La proposition a changé. Regarde-la avant de confirmer.',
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
      { title: 'Course', text: 'Au lieu qu’un joueur cache, l’ordinateur choisit le code et chacun a son plateau. Tu vois à quel essai en sont les autres et leurs derniers indices, mais pas leurs couleurs. Le premier à trouver gagne.' },
      { title: 'Temps par essai', text: 'La personne qui a créé le salon peut donner 30 secondes, 1 ou 2 minutes par essai. Quand le temps est écoulé, les quatre couleurs sont jouées telles quelles ; s’il en manque une, tu perds l’essai.' },
    ],
    teamTitle: 'Plus de deux joueurs',
    teamText: 'L’un choisit et les autres partagent la même proposition. Elle part quand tout le monde est d’accord, et changer une couleur annule les confirmations.',
    winTitle: 'Qui gagne',
    winText: 'Trouver le code rapporte une victoire. S’il résiste aux douze essais, la victoire va à la personne qui l’a choisi. Ensuite, on échange les rôles. Le classement dure aussi longtemps que le salon.',
  },
};

export const MESSAGES: Record<Lang, Messages> = { pt, en, es, fr };

export const isLang = (value: unknown): value is Lang => typeof value === 'string' && Object.hasOwn(LANGS, value);

/** A primeira língua do browser que suportamos; inglês se não houver nenhuma. */
export function detectLang(preferred: readonly string[]): Lang {
  return preferred.map((l) => l.slice(0, 2).toLowerCase()).find(isLang) ?? 'en';
}

export const I18nContext = createContext<Messages>(pt);
export const useT = () => useContext(I18nContext);
