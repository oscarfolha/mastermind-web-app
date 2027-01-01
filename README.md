# Mastermind

Mastermind online para telemóvel e PC. Cria uma sala, partilha o código de 6 dígitos e joga.

- [Guia do jogador](docs/USER_GUIDE.md)
- [Como o código funciona](CLAUDE.md)

## Publicar na Vercel (gratuito)

1. Em [vercel.com/new](https://vercel.com/new), importa este repositório. A Vercel deteta o `Dockerfile.vercel` sozinha.
2. No projeto, abre **Storage**, cria uma base de dados **Upstash for Redis** no plano gratuito e liga-a ao projeto.
   Isto cria sozinho as variáveis `KV_REST_API_URL` e `KV_REST_API_TOKEN`.
3. Em **Deployments**, faz **Redeploy** para a app apanhar as variáveis.

Sem o passo 2 a página abre, mas criar uma sala mostra um aviso de que falta a base de dados.

A partir daí é automático: cada merge para o `main` faz o build da imagem Docker na Vercel e publica-a. Cada PR ganha um endereço de pré-visualização.

Para correr a mesma imagem no teu computador:

```sh
docker build -f Dockerfile.vercel -t mastermind .
docker run -p 8080:80 mastermind
```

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
