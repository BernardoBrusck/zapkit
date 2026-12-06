# Roadmap — ZapKit

## v0.1 — Scaffold (esta versão) ✅

- [x] Estrutura de monorepo TypeScript (workspaces npm)
- [x] README em português, licença MIT, `.env.example`
- [x] `apps/server`: health, webhook GET, esqueleto do POST, `AgentConfig` com portão de aprovação
- [x] `apps/mcp-server`: 6 tools MCP por stdio (JSON-RPC mínimo)
- [x] `packages/crm`: tipos + store em memória (leads, contatos, empresas, negócios, histórico)
- [x] `packages/tasks`: tarefas com dono, prazo, aceitar/devolver, escalonamento, digest diário
- [x] `packages/memory`: grafo + vetores, 3 escopos, aprovação, validade temporal, top-8
- [x] `packages/automations`: fluxos orçamento→Pix e agendamento como dados
- [x] `packages/notifications`: roteamento WhatsApp/e-mail/in-app
- [x] `packages/email`: interface + 6 templates em português
- [x] `packages/whatsapp`: cliente real da Cloud API (texto/template) com `fetch`
- [x] `packages/llm`: interface BYO + medidor de custo em BRL com pausa no limite
- [x] Docs: arquitetura, memória, setup, roadmap

## v0.2 — Persistência e primeiro atendimento real

- [ ] SQLite local no lugar dos stores em memória (um arquivo, `DATABASE_PATH`)
- [ ] Verificação HMAC do webhook (`X-Hub-Signature-256`)
- [ ] Processamento da mensagem no webhook: lead → contexto top-8 → LLM → resposta
- [ ] Cliente LLM real para um provedor (OpenAI primeiro)
- [ ] Envio real de WhatsApp no fluxo (hoje o MCP só registra a intenção)
- [ ] Log de auditoria (90 dias) com número de referência

## v0.3 — Automações e tarefas vivas

- [ ] Motor de automações (agendador dos passos com atraso e condição)
- [ ] Cobrança Pix: gerar cobrança e confirmar pagamento (integração Pix do banco do usuário — TODO de desenho)
- [ ] Google Agenda via OAuth do usuário
- [ ] Envio real de e-mail (Gmail OAuth / SMTP)
- [ ] Digest diário e lembretes por WhatsApp
- [ ] Migrar o MCP para o SDK oficial (`@modelcontextprotocol/sdk`)

## v0.4 — Memória de verdade

- [ ] Embeddings locais (ONNX) + busca híbrida no `VectorStore`
- [ ] Adaptador Mem0
- [ ] Adaptador Graphiti (grafo temporal)
- [ ] Exportar/importar memória por escopo
- [ ] Auditoria de aprovações, invalidações e esquecimentos

## Depois (não prometer prazo)

- [ ] Painel web simples para o dono (aprovar, ver pipeline, ver tarefas)
- [ ] Postgres opcional para multi-usuário
- [ ] Testes automatizados por pacote
- [ ] Publicação de templates de WhatsApp em português

## O que o ZapKit não vai ser

- Outro agente genérico, outro construtor de chatbot ou outro framework de agentes.
- Um SaaS com cobrança por conversa: o custo é sempre do usuário, direto com Meta e com o provedor de LLM.
- Uma ferramenta que envia mensagem sem aprovação para ações irreversíveis.
