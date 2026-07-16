# Arquitetura

## Visão geral

O HookLab usa o App Router do Next.js como aplicação web e servidor HTTP. O dashboard é cliente React; as rotas `/api` concentram validação e acesso ao banco. SQLite reduz o atrito no ambiente local e Prisma mantém o modelo pronto para uma futura migração para PostgreSQL.

```text
Provedor ──HTTP──> /api/hooks/:slug ──> parser/limites ──> SQLite
                                                │             │
                                                └── SSE ──────┴──> Dashboard

Dashboard ──> /api/events/:id/replay ──> validação SSRF ──HTTP──> app local
```

## Fluxo de captura

1. A rota localiza e valida o endpoint.
2. Rate limit e limite de bytes são aplicados durante a leitura do stream.
3. O buffer original é preservado como UTF-8 ou Base64 para binários.
4. Uma versão interpretada é criada quando o formato é seguro e conhecido.
5. Evento e contador do endpoint são gravados numa transação.
6. O evento serializado e mascarado é publicado no barramento SSE.
7. A resposta configurada é devolvida, incluindo eventual delay artificial.

O barramento SSE é intencionalmente local/in-memory no MVP. Para múltiplas instâncias, deve ser substituído por Redis Pub/Sub, NATS ou outro broker.

## Modelo de dados

- `Endpoint`: URL, estado e política de resposta.
- `WebhookEvent`: requisição capturada e body original.
- `ReplayAttempt`: requisição/resultado de cada reenvio.
- `ResponsePreset`: respostas reutilizáveis.
- `PayloadTemplate`: eventos do simulador.
- `SignatureConfiguration`: base para presets de assinatura criptografados.
- `UserSetting`: configuração extensível da aplicação e túneis.

## Extensão para túneis

`Endpoint.publicUrl` já separa a URL externa da rota interna. Uma futura interface `TunnelProvider` pode fornecer `start`, `stop`, `status`, `publicUrl` e `logs`, com implementações para ngrok, Cloudflare e processos personalizados, sem alterar o receptor.
