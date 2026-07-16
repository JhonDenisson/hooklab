# Segurança

O HookLab trata todos os webhooks como entrada não confiável.

## Medidas implementadas

- O body é lido como dado e nunca executado ou renderizado como HTML.
- O limite é aplicado durante a leitura do stream, inclusive quando `Content-Length` é omitido.
- Rate limit local por endpoint e IP reduz abuso acidental.
- React escapa valores exibidos, evitando inserção direta de HTML recebido.
- Headers sensíveis são mascarados na API e omitidos de cURL por padrão.
- O reenvio aceita somente HTTP(S), rejeita credenciais na URL, usa timeout e não segue redirects.
- Quando `HOOKLAB_ALLOW_PRIVATE_TARGETS=false`, DNS e IPs são verificados contra localhost, link-local, metadados e redes privadas.
- Respostas de reenvio são truncadas em 512 KB.
- Assinaturas usam comparação de tempo constante e o segredo não é registrado nem devolvido.
- A infraestrutura para segredos persistidos usa AES-256-GCM com chave externa.
- Operações destrutivas têm confirmação na interface e deleção em cascata no banco.

## Limites do MVP

O rate limit e o barramento SSE vivem na memória de um único processo. O dashboard não possui autenticação porque o alvo inicial é localhost. Antes de disponibilizar a instância na internet:

1. Configure `HOOKLAB_ALLOW_PRIVATE_TARGETS=false`.
2. Adicione autenticação no proxy ou na aplicação.
3. Use HTTPS e restrinja origens confiáveis.
4. Troque o rate limit por armazenamento compartilhado.
5. Defina política de retenção e criptografia/backup do arquivo SQLite.
6. Revise quais headers e bodies podem conter dados pessoais do seu provedor.

Mesmo em ambiente local, use segredos de sandbox sempre que possível.
