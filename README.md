# Mastermind

Mastermind online para telemóvel e PC. Cria uma sala, partilha o código de 6 dígitos e joga.

- [Guia do jogador](docs/USER_GUIDE.md)
- [Como o código funciona](CLAUDE.md)

## Publicar na Vercel (gratuito)

1. Em [vercel.com/new](https://vercel.com/new), importa este repositório. Não é preciso mudar nenhuma opção.
2. No projeto, abre **Storage**, cria uma base de dados **Upstash for Redis** no plano gratuito e liga-a ao projeto.
   Isto cria sozinho as variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
3. Em **Deployments**, faz **Redeploy** para a app apanhar as variáveis.

Sem o passo 2 a página abre, mas criar uma sala mostra um aviso de que falta a base de dados.

## Desenvolver

Precisa de Node 22 ou superior. Não precisa de Redis: as salas ficam em memória.

```sh
npm install
npm run dev
```

Para testar no telemóvel, abre o endereço "Network" que o comando mostra, na mesma rede Wi-Fi.

| Comando | O que faz |
| --- | --- |
| `npm test` | Testes das regras e do servidor |
| `npm run e2e` | Playwright em telemóvel e PC, com prints em `screenshots/` |
| `npm run check` | Tudo o que o CI corre |
| `npm run docs:prints` | Atualiza as imagens do guia |
