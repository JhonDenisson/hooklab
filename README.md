# HookLab

HookLab é uma central local para desenvolver, receber, inspecionar, validar e reenviar webhooks. O MVP fornece uma inbox em tempo real, endpoints personalizados, preservação do payload bruto e ferramentas de diagnóstico sem depender de um serviço externo.

## O que já funciona

- Criação, renomeação, ativação e exclusão de endpoints.
- Captura de `GET`, `POST`, `PUT`, `PATCH` e `DELETE`.
- JSON, XML/texto, URL encoded, multipart bruto e binário em Base64.
- Inbox em tempo real via Server-Sent Events, com pesquisa e filtros.
- Body bruto imutável, JSON formatado, headers mascarados e query params.
- Resposta personalizada por endpoint (status, headers, body, content type e delay).
- Presets de sucesso, autenticação, validação, erro interno e timeout.
- Geração segura de cURL, sem credenciais por padrão.
- Validação genérica HMAC SHA-256, HMAC SHA-1 e SHA-256.
- Editor e reenvio de eventos, com timeout, proteção SSRF e histórico.
- Simulador com templates de payload.
- Tema claro/escuro e layout responsivo.
- Limite de payload, rate limit e mascaramento de dados sensíveis.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS, Prisma, SQLite, Zod, SSE e APIs criptográficas nativas do Node.js.

## Rodando localmente

Requisitos: Node.js 22+ e npm.

```bash
cp .env.example .env
npm install
npm run db:ensure
npx prisma migrate dev
npm run db:seed
npm run dev
```

`npm run db:migrate` é um atalho para preparar o arquivo SQLite e executar a migration. Se o arquivo já existir, ele nunca é sobrescrito.

Abra [http://localhost:3000](http://localhost:3000). O seed cria o endpoint de demonstração:

```bash
curl -X POST http://localhost:3000/api/hooks/demo \
  -H 'Content-Type: application/json' \
  -d '{"type":"payment.approved","data":{"amount":12990}}'
```

Comandos úteis:

```bash
npm run test
npm run lint
npm run build
npx prisma studio
```

## Configuração

| Variável | Padrão | Finalidade |
| --- | --- | --- |
| `DATABASE_URL` | `file:./dev.db` | Banco SQLite relativo à pasta `prisma`. |
| `HOOKLAB_ENCRYPTION_KEY` | vazio | Chave AES-256-GCM para segredos persistidos. |
| `HOOKLAB_ALLOW_PRIVATE_TARGETS` | `true` | Permite reenvio para localhost/rede privada no ambiente local. |
| `HOOKLAB_MAX_PAYLOAD_BYTES` | `1048576` | Limite do body recebido. |
| `HOOKLAB_RATE_LIMIT_PER_MINUTE` | `120` | Limite por endpoint e IP. |
| `NEXT_PUBLIC_HOOKLAB_PUBLIC_URL` | vazio | URL pública opcional do túnel. |

Gere uma chave de criptografia com `openssl rand -base64 32`. Não publique o `.env`.

## URL pública com ngrok

1. Inicie o HookLab em `http://localhost:3000`.
2. Em outro terminal, execute `ngrok http 3000`.
3. Copie a URL HTTPS exibida pelo ngrok.
4. Abra a configuração do endpoint no HookLab e cole essa URL em “URL pública”.
5. Cadastre no provedor a URL completa, por exemplo `https://abc.ngrok-free.app/api/hooks/demo`.

Antes de expor a aplicação, defina `HOOKLAB_ALLOW_PRIVATE_TARGETS=false`. Isso impede que o recurso de reenvio acesse localhost, metadados de nuvem e intervalos de rede privada.

## Docker

```bash
docker compose up --build
```

O banco fica no volume `hooklab-data`. Para uso público, coloque autenticação e TLS em um proxy reverso; o MVP foi projetado primeiro para desenvolvimento local.

## Estrutura

```text
src/app/api/       rotas de endpoints, eventos, SSE, captura e reenvio
src/components/    dashboard e componentes de interface
src/lib/           parsing, serialização, segurança e utilitários
prisma/            schema, migration e seed
tests/             testes unitários das regras críticas
docs/              arquitetura e segurança
```

Veja [Arquitetura](docs/ARCHITECTURE.md) e [Segurança](docs/SECURITY.md).

## Próximos passos

- Presets oficiais de assinatura para Stripe, GitHub, Mercado Pago, Shopify e Slack.
- Integração gerenciada com ngrok, Cloudflare Tunnel e LocalTunnel.
- Comparação visual de dois eventos e geradores Fetch/Axios/Python/Ruby/PHP.
- Retenção/expiração automática configurável e exportação/importação.
- Autenticação multiusuário e bancos externos para implantação compartilhada.
- Armazenamento de multipart por partes, com metadados de arquivos.

## Licença

MIT.
