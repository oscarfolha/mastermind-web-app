# Mastermind

Jogo Mastermind online em salas. React + Vite no browser, um servidor Node num container Docker na Vercel, Redis (Upstash) para guardar as salas. Textos e comentários em português europeu.

## Manter a documentação atualizada

Faz parte de cada mudança, não fica para depois:

- Muda o que o jogador vê → `docs/USER_GUIDE.md`, e `npm run docs:prints` se os ecrãs mudaram.
- Muda a estrutura, os comandos ou uma regra deste ficheiro → `CLAUDE.md`.
- Mudam as regras do jogo → também `rules` em `src/i18n.ts`, nas 4 línguas.

O CI falha se `src/`, `shared/`, `server/` ou o Dockerfile mudarem sem nenhum dos dois primeiros. A etiqueta `sem-docs` no PR salta a verificação; usa-a só se nada mudou para quem joga nem para quem programa.

## Comandos

- `npm run dev`: app e API, com salas em memória
- `npm test`, `npm run lint`, `npm run build` (inclui tipos)
- `npm run e2e -- --project=telemovel`, `iphone` (WebKit) ou `computador`
- `npm run check`: tudo

## Mapa

- `shared/game.ts`: regras puras (pontuação, repetidas, montar a jogada)
- `shared/rounds.ts`: quem ganha uma ronda (tentativas, depois tempo)
- `shared/review.ts`: rever o jogo, com as chaves que cada jogada deixou em aberto
- `shared/daily.ts`: dia do desafio e texto para partilhar
- `shared/profile.ts`: código pessoal, histórico e série do desafio
- `shared/notes.ts`: notas de quem adivinha. Vivem só no `localStorage`, nunca vão ao servidor
- `shared/protocol.ts`: tipos do que viaja entre browser e servidor
- `server/rooms.ts`: estado da sala, ações e `viewFor` (o que cada jogador pode ver)
- `server/handler.ts`: pedidos, sessões e gravação. Partilhado pelo container, pelo Vite e pelos testes
- `server/profiles.ts`: histórico de cada pessoa (`perfil:<hash do código>`, um ano). `historyOf` compara a sala antes e depois do pedido
- `server/store.ts`: Redis ou memória
- `server/main.ts`: servidor do container (app compilada + `/api/room`). `Dockerfile.vercel`: a imagem de produção
- `src/useRoom.ts`: polling e fila de ações. `src/Composer.tsx`: arrastar, para a jogada e para as notas. `src/Standings.tsx`: classificação. `src/effects.ts`: sons e vibração. `src/Profile.tsx`: página do histórico (`#perfil`). `src/Reactions.tsx`, `src/Install.tsx`. `src/i18n.ts`: todos os textos
- `tests/`: Vitest. `e2e/`: Playwright, sempre telemóvel contra computador. O gesto de arrastar com o dedo só é simulado no Android; no iPhone, confirmar à mão

## Regras do jogo que enganam

- O número **branco** é o total de cores certas, incluindo as bem colocadas. Não é o Mastermind clássico.
- O **vermelho** é o número de posições certas.
- `pares` = cada cor até 2 vezes. `unicas` = nunca repete.
- Há cinco jogos (`Game`): `chave`, `corrida`, `mesma`, `solo` e `diario`. Só em `chave` alguém escolhe a chave; nos outros `setterId` é `null` e a chave é sorteada no servidor.
- Em `corrida` e `mesma` (`hasOwnBoards`) há um tabuleiro por jogador em `room.boards`; nos outros, um só para todos. Dos rivais só saem as pistas.
- A `corrida` acaba no primeiro a acertar; a `mesma` só quando todos acabaram, ou se ausentaram 2 minutos.
- O `diario` tem a chave guardada em `diario:AAAA-MM-DD` (dia de Lisboa). "Uma vez por dia" é só por browser.
- Numa sala, `wins` são rondas ganhas, não jogos. Com `chave`, a ronda (`room.rounds`) fecha quando todos já esconderam uma chave e ganha quem somar menos tentativas; não descobrir conta 13. Em `corrida` e `mesma`, cada jogo é uma ronda.
- O jogo de uma sala só se escolhe com `round` a 0; depois fica fixo.
- O tempo desempata, em segundos inteiros. O relógio de cada tabuleiro arranca quando chega a quem joga (`startClock`), não quando o jogo começa.
- Com `bestOf`, o campeão é quem chega a `pointsToWin` sozinho à frente. Os pontos recomeçam no `start` seguinte; `stats` fica.

## Regras do código

- A chave nunca sai do servidor para quem adivinha antes do fim. Tudo o que é enviado passa por `viewFor`.
- O código pessoal é uma palavra-passe: nunca sai numa `RoomView` nem é guardado. Os outros só recebem o `profile`, que é um hash.
- O histórico grava-se depois da sala, e só se a gravação dela vingou: assim cada ronda conta uma vez. Se falhar, perde-se essa ronda, não o jogo.
- O servidor valida tudo outra vez; a validação no browser é só conforto.
- Cada gravação compara com o valor lido (`Store.replace`) e repete se outro pedido chegou primeiro.
- Ninguém conta o tempo no servidor: `settle` aplica o prazo no primeiro pedido que chegar depois dele. Uma ausência longa custa uma tentativa, não todas.
- Campo novo em `Room`: dá-lhe um valor em `createRoom`, que completa as salas gravadas pela versão anterior.
- `rev` sobe a cada mudança visível. O browser ignora respostas com `rev` mais antigo.
- O servidor devolve códigos de erro (`ErrorCode`); o texto vive em `src/i18n.ts`. Um texto novo entra nas 4 línguas, e o TypeScript obriga.
- Imports relativos terminam em `.js`, mesmo para `.ts`.
- O container não guarda nada: a Vercel corre várias instâncias e adormece-as. Estado só no Redis.
- O drag and drop usa Pointer Events: o nativo do HTML não funciona com o dedo no Android.
- O tabuleiro tem as mesmas cores nos dois temas. Cada cor tem um símbolo, para daltónicos.
- O plano gratuito do Redis tem limite de comandos: cuidado ao mexer no intervalo do polling ou em `PRESENCE_MS`.

## CI

`.github/workflows/ci.yml`: qualidade, documentação, Playwright contra a imagem Docker, e prints. A publicação é da Vercel: um merge para o `main` faz lá o build da imagem e publica-a. Os prints vão para o ramo `ci-prints` e aparecem num comentário do PR, atualizado a cada push. Não apagues esse ramo: os comentários apontam para lá.
