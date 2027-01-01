# Mastermind online: desenho

**Objetivo:** jogar Mastermind 1 contra 1 no telemóvel (Chrome), com alguém no PC a poder juntar-se, num único deploy gratuito na Vercel.

## Regras decididas
- 8 cores (branco, cinzento, laranja, rosa, vermelho, azul, verde, amarelo), 4 buracos, 12 tentativas.
- Branco, à esquerda: total de cores certas, **incluindo** as que estão no sítio certo. Vermelho, à direita: posições certas.
- Dois modos: cada cor até 2 vezes, ou nunca repete. Vale para a chave e para as jogadas.
- Quem escolhe a chave roda a cada jogo. No 1 contra 1, alternam.
- Com vários a adivinhar, a jogada é partilhada e só segue quando todos confirmam. Mudar a jogada anula as confirmações.
- As cores colocam-se a arrastar. Tocar também funciona (acessibilidade e teclado).

## Abordagens
1. **WebRTC sem backend:** só frontend, mas o Chrome móvel suspende a página de quem criou a sala e algumas redes móveis bloqueiam a ligação.
2. **Função Vercel + Redis gratuito (escolhida):** a sala não depende de nenhum telemóvel. Custa ligar uma integração, uma vez.
3. **Supabase Realtime:** push em vez de polling, mas os projetos gratuitos adormecem e é mais peso do que o jogo precisa.

## Como funciona
- `shared/`: regras puras, sem rede. `server/`: salas e armazenamento. `server/main.ts`: servidor do container Docker que a Vercel constrói e publica em cada merge. `src/`: React.
- O servidor decide tudo. A chave só sai para quem a escolheu, ou para todos no fim do jogo.
- O cliente pergunta pelo estado a cada 1,5 s com a página visível. Pára em segundo plano e abranda sem atividade.
- Cada escrita só é aceite se a sala não mudou entretanto; senão repete.
- A sessão é um token no `localStorage`. Quem o perder volta a entrar com o mesmo nome após 30 s de ausência.
- O ranking de vitórias vive na sala. Quando sai o último jogador, a sala é apagada com tudo.
- Interface em português, inglês, espanhol e francês, modo claro e escuro, e uma página de regras. O servidor envia códigos de erro; o texto é do cliente.
- As salas expiram após 24 h sem atividade.

## Fora do âmbito
Contas, rankings permanentes, chat, jogar contra o computador.

## Qualidade
Lint, tipos, testes das regras e Playwright (telemóvel + PC na mesma sala). Prints em cada PR. O CI falha se a app mudar sem documentação.
