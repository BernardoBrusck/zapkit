/**
 * @zapkit/server — API + webhook do WhatsApp.
 *
 * Servidor Node.js com `http` nativo (sem framework pesado, de propósito:
 * menos dependências, menos superfície de ataque).
 *
 * Rotas v0.1:
 *   GET  /health              — saúde do servidor
 *   GET  /webhook/whatsapp   — verificação do Meta
 *   POST /webhook/whatsapp   — eventos de mensagem (esqueleto, ver whatsapp-webhook.ts)
 *
 * TODO: rotas de CRM / tarefas / memória / aprovação, com autenticação
 * do dono; motor de automações; agendador de follow-up e digest diário.
 */
import { createServer } from "node:http";
import { handleWebhookGet, handleWebhookPost } from "./whatsapp-webhook.js";

export interface ServerConfig {
  port: number;
  whatsappVerifyToken: string;
}

export function loadConfig(): ServerConfig {
  return {
    port: Number(process.env.PORT ?? 3000),
    whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? "",
  };
}

export function startServer(config: ServerConfig): void {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");

    if (url.pathname === "/health" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, service: "zapkit-server", version: "0.1.0" }));
      return;
    }

    if (url.pathname === "/webhook/whatsapp" && req.method === "GET") {
      handleWebhookGet(req, res, config.whatsappVerifyToken);
      return;
    }

    if (url.pathname === "/webhook/whatsapp" && req.method === "POST") {
      await handleWebhookPost(req, res);
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "rota não encontrada" }));
  });

  server.listen(config.port, () => {
    console.log(`[zapkit] servidor ouvindo na porta ${config.port}`);
    console.log(`[zapkit] health: http://localhost:${config.port}/health`);
  });
}

// Ponto de entrada quando executado com `node dist/index.js`.
startServer(loadConfig());
