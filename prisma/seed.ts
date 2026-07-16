import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const presets = [
  { name: "Sucesso", status: 200, body: '{"received":true}', delayMs: 0 },
  { name: "Não autorizado", status: 401, body: '{"error":"unauthorized"}', delayMs: 0 },
  { name: "Erro de validação", status: 422, body: '{"error":"validation_error"}', delayMs: 0 },
  { name: "Erro interno", status: 500, body: '{"error":"internal_error"}', delayMs: 0 },
  { name: "Timeout simulado", status: 200, body: '{"received":true}', delayMs: 5000 },
];

const templates = [
  ["Pagamento aprovado", "payment.approved", { amount: 12990, currency: "BRL" }],
  ["Pagamento recusado", "payment.refused", { reason: "insufficient_funds" }],
  ["Assinatura criada", "subscription.created", { plan: "pro" }],
  ["Pedido criado", "order.created", { total: 249.9 }],
  ["Usuário criado", "user.created", { email: "dev@example.com" }],
] as const;

async function main() {
  for (const preset of presets) {
    await prisma.responsePreset.upsert({
      where: { name: preset.name },
      update: preset,
      create: { ...preset, contentType: "application/json", headers: "{}" },
    });
  }

  for (const [name, type, data] of templates) {
    const body = JSON.stringify({ id: crypto.randomUUID(), type, created_at: new Date().toISOString(), data }, null, 2);
    await prisma.payloadTemplate.upsert({
      where: { name },
      update: { body },
      create: { name, description: `Exemplo de ${name.toLowerCase()}`, body, builtIn: true },
    });
  }

  const existing = await prisma.endpoint.findFirst();
  if (!existing) {
    await prisma.endpoint.create({
      data: {
        slug: "demo",
        name: "Endpoint de demonstração",
        description: "Envie seu primeiro webhook para /api/hooks/demo",
      },
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
