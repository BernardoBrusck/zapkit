/**
 * Webhook do WhatsApp (Meta Cloud API).
 *
 * GET  /webhook/whatsapp  — verificação do Meta (hub.mode / hub.verify_token).
 * POST /webhook/whatsapp  — eventos de mensagem.
 *
 * Estado v0.1: verificação implementada; o processamento da mensagem
 * é um esqueleto que registra o evento e devolve 200.
 * TODO: verificar X-Hub-Signature-256, extrair a mensagem, criar/atualizar
 * o lead no CRM, montar o contexto (memória top-8), chamar o LLM com
 * o medidor de custo, respeitar o portão de aprovação e responder.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { verifyWebhook } from "@zapkit/whatsapp";

export function handleWebhookGet(
  req: IncomingMessage,
  res: ServerResponse,
  verifyToken: string,
): void {
  const url = new URL(req.url ?? "/", "http://localhost");
  const challenge = verifyWebhook(
    url.searchParams.get("hub.mode") ?? undefined,
    url.searchParams.get("hub.verify_token") ?? undefined,
    url.searchParams.get("hub.challenge") ?? undefined,
    verifyToken,
  );
  if (challenge) {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end(challenge);
  } else {
    res.writeHead(403, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "verify_token inválido" }));
  }
}

export async function handleWebhookPost(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString("utf-8");

  // TODO: verificar assinatura com WHATSAPP_APP_SECRET antes de processar.
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "JSON inválido" }));
    return;
  }

  // TODO: processar payload (entry/changes/value/messages) — ver TODO no topo.
  console.log("[zapkit] webhook recebido:", JSON.stringify(payload).slice(0, 500));

  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
}
