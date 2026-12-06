/**
 * @zapkit/mcp-server — Servidor MCP do ZapKit (stdio, JSON-RPC 2.0).
 *
 * Permite que qualquer IA (Claude Code, ChatGPT, OpenClaw) gerencie
 * atendimentos do ZapKit: listar leads, ver um lead, listar/criar
 * tarefas, aprovar uma ação e enviar mensagem.
 *
 * Estado v0.1: servidor JSON-RPC mínimo, sem dependência do SDK
 * oficial do MCP (TODO: migrar para @modelcontextprotocol/sdk e
 * declarar o manifesto de tools dele). As tools devolvem dados do
 * store em memória; a persistência em SQLite é um TODO compartilhado
 * com os pacotes.
 *
 * Protocolo implementado (mínimo):
 *   initialize, tools/list, tools/call, ping — o suficiente para
 *   um cliente MCP se conectar e listar as tools.
 */
import { InMemoryCrmStore } from "@zapkit/crm";
import { InMemoryTaskStore } from "@zapkit/tasks";

const crm = new InMemoryCrmStore();
const tasks = new InMemoryTaskStore();

interface ToolDef {
  name: string;
  description: string;
  inputSchema: { type: "object"; properties: Record<string, unknown>; required?: string[] };
}

const TOOLS: ToolDef[] = [
  {
    name: "list_leads",
    description: "Lista os leads do CRM, opcionalmente filtrados por estágio do pipeline.",
    inputSchema: {
      type: "object",
      properties: { stage: { type: "string", description: "Estágio do pipeline" } },
    },
  },
  {
    name: "get_lead",
    description: "Detalhes de um lead e o histórico da conversa.",
    inputSchema: {
      type: "object",
      properties: { leadId: { type: "string" } },
      required: ["leadId"],
    },
  },
  {
    name: "list_tasks",
    description: "Lista as tarefas abertas (com dono e prazo).",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "create_task",
    description: "Cria uma tarefa com dono nomeado, prazo e dono reserva.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        owner: { type: "string" },
        dueAt: { type: "string", description: "Prazo em ISO 8601" },
        kind: { type: "string" },
        leadId: { type: "string" },
      },
      required: ["title", "owner", "dueAt"],
    },
  },
  {
    name: "approve_action",
    description:
      "Aprova (ou rejeita) uma ação que exigia aprovação humana. TODO: ligar ao portão de aprovação do agente.",
    inputSchema: {
      type: "object",
      properties: {
        actionId: { type: "string" },
        approved: { type: "boolean" },
        reason: { type: "string" },
      },
      required: ["actionId", "approved"],
    },
  },
  {
    name: "send_message",
    description:
      "Envia mensagem de WhatsApp para um lead. TODO: só executar após aprovação quando a ação exigir; hoje apenas registra a intenção.",
    inputSchema: {
      type: "object",
      properties: {
        leadId: { type: "string" },
        body: { type: "string" },
      },
      required: ["leadId", "body"],
    },
  },
];

function textResult(text: string): Record<string, unknown> {
  return { content: [{ type: "text", text }] };
}

function callTool(name: string, args: Record<string, unknown>): Record<string, unknown> {
  switch (name) {
    case "list_leads": {
      const stage = typeof args.stage === "string" ? (args.stage as never) : undefined;
      return textResult(JSON.stringify(crm.listLeads(stage), null, 2));
    }
    case "get_lead": {
      const lead = crm.getLead(String(args.leadId ?? ""));
      if (!lead) return textResult(JSON.stringify({ error: "lead não encontrado" }));
      return textResult(JSON.stringify({ lead, history: crm.getHistory(lead.id) }, null, 2));
    }
    case "list_tasks":
      return textResult(JSON.stringify(tasks.listOpen(), null, 2));
    case "create_task": {
      const task = tasks.create({
        title: String(args.title ?? ""),
        owner: String(args.owner ?? ""),
        dueAt: String(args.dueAt ?? ""),
        kind: (typeof args.kind === "string" ? args.kind : "outra") as never,
        escalateAfterHours: 24,
        leadId: typeof args.leadId === "string" ? args.leadId : undefined,
      });
      return textResult(JSON.stringify(task, null, 2));
    }
    case "approve_action":
      // TODO: persistir a decisão no portão de aprovação e liberar/bloquear a ação.
      return textResult(
        JSON.stringify({ actionId: args.actionId, approved: args.approved, status: "registrado (TODO: aplicar)" }),
      );
    case "send_message":
      // TODO: enviar de fato via WhatsAppClient, com aprovação quando exigida.
      return textResult(
        JSON.stringify({ status: "TODO: envio não executado nesta versão scaffold", leadId: args.leadId }),
      );
    default:
      return { content: [{ type: "text", text: `Tool desconhecida: ${name}` }], isError: true };
  }
}

async function main(): Promise<void> {
  let buffer = "";
  process.stdin.setEncoding("utf-8");
  for await (const chunk of process.stdin) {
    buffer += chunk;
    let idx: number;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line) continue;
      let request: { id?: unknown; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } };
      try {
        request = JSON.parse(line) as typeof request;
      } catch {
        continue;
      }
      const id = request.id ?? null;
      const reply = (result: unknown): void => {
        process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
      };
      if (request.method === "initialize") {
        reply({
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "zapkit-mcp-server", version: "0.1.0" },
        });
      } else if (request.method === "tools/list") {
        reply({ tools: TOOLS });
      } else if (request.method === "tools/call") {
        reply(callTool(request.params?.name ?? "", request.params?.arguments ?? {}));
      } else if (request.method === "ping") {
        reply({});
      }
      // TODO: notifications/initialized e demais métodos do protocolo MCP.
    }
  }
}

main().catch((err: unknown) => {
  console.error("[zapkit-mcp] erro fatal:", err);
  process.exit(1);
});
