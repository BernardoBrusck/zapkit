# Arquitetura — ZapKit v0.1

## Princípios

1. **API oficial, sempre.** Só a WhatsApp Business Cloud API do Meta. Nada de conexão não oficial.
2. **Custo BYO.** O ZapKit não tem conta de WhatsApp nem de LLM. O usuário traz as chaves dele; o custo é dele, com limite em reais e pausa.
3. **Local-first e LGPD.** Dados na máquina do dono sempre que possível; memória só com aprovação; nada sai sem consentimento.
4. **Humano no comando.** Notificação não é dono; ação irreversível exige aprovação; handoff humano em todos os níveis.
5. **Pequeno e legível.** TypeScript, Node 20+, `http` nativo no servidor, dependências mínimas. Cada pacote tem uma responsabilidade.

## Visão geral

```
Cliente WhatsApp ──► Meta Cloud API ──► apps/server (webhook)
                                          │  ├─ CRM (leads, empresas, pipeline)
                                          │  ├─ Memória (grafo + vetores, 3 escopos)
                                          │  ├─ Agente (regras, tom, portão de aprovação)
                                          │  ├─ LLM BYO + medidor de custo em BRL
                                          │  ├─ Automações (follow-up, Pix, agenda)
                                          │  ├─ Tarefas (dono, prazo, escalonamento)
                                          │  └─ Notificações + E-mail
Claude Code / ChatGPT / OpenClaw ──► apps/mcp-server (MCP, stdio)
Google Agenda / Gmail ──► conexões do usuário (OAuth/SMTP)
```

## Módulos

| Pacote/app | Responsabilidade | Estado v0.1 |
| --- | --- | --- |
| `apps/server` | API + webhook WhatsApp, health, configuração do agente | Esqueleto funcional; webhook GET implementado, POST registra e devolve 200 |
| `apps/mcp-server` | Servidor MCP (stdio) com 6 tools | JSON-RPC mínimo funcional; TODO migrar para o SDK oficial |
| `packages/crm` | Leads, contatos, empresas, negócios, pipeline, histórico | Tipos + store em memória |
| `packages/tasks` | Tarefas com dono, prazo, aceitar/devolver, escalonamento, digest | Tipos + store em memória + digest |
| `packages/memory` | Memória grafo + vetores, 3 escopos, aprovação, validade temporal | Tipos + store em memória; vector store é interface |
| `packages/automations` | Fluxos como dados (orçamento→Pix, agendamento) | Definições prontas; motor de execução é TODO |
| `packages/notifications` | Roteamento WhatsApp/e-mail/in-app | Interface + roteador + sender de log |
| `packages/email` | Gmail/SMTP + templates em português | Interface + 6 templates; envio é TODO |
| `packages/whatsapp` | Cliente da Cloud API (texto, template, verificação) | Cliente real com `fetch`; verificação de assinatura é TODO |
| `packages/llm` | Cliente LLM BYO + medidor de custo em BRL | Interface + CostMeter; clientes por provedor são TODO |

## Fluxo de uma mensagem recebida

1. Meta chama `POST /webhook/whatsapp` (TODO: verificar assinatura HMAC).
2. O servidor identifica o lead pelo telefone (CRM) ou cria um lead novo.
3. Recupera o contexto: até 8 fatos aprovados e válidos, do escopo do lead + do escopo da organização (nunca do escopo de outro lead).
4. Monta o system prompt a partir da `AgentConfig` (regras, tom, o que pode/não pode).
5. Estima o custo em BRL; se o limite diário foi atingido, pausa e avisa o dono.
6. Chama o LLM com a chave do usuário; registra o recibo (tokens, modelo, R$).
7. Se a resposta propõe ação irreversível (cobrança, cancelamento, desconto), cria uma tarefa de aprovação — nada é executado sem o dono aprovar.
8. Responde no WhatsApp e registra a mensagem no histórico do lead, com número de referência.

## Fluxo de handoff humano

- O cliente pode pedir "falar com humano" a qualquer momento (palavra-chave ou botão).
- O agente para, registra o atendimento com número de referência e notifica o dono no WhatsApp.
- O histórico (90 dias) fica disponível para o humano continuar de onde parou.
- Nenhum nível tem mais de 5 passos sem opção humana (Decreto 13.135/2026).

## Dados e persistência

- **v0.1:** stores em memória (se perdem ao reiniciar). É um scaffold — não use em produção.
- **Próximo passo:** SQLite local (`DATABASE_PATH`, padrão `./data/zapkit.db`), um arquivo por instalação, backup por cópia do arquivo.
- **Depois:** Postgres opcional para multi-usuário, sem mudar as interfaces dos pacotes.
- **Memória vetorial:** embeddings locais por padrão (ONNX); o vector store é uma interface, para trocar o backend sem tocar no resto.

## Segurança

- Nenhuma credencial no repositório (`.env` está no `.gitignore`; use `.env.example`).
- Verificação de assinatura do webhook (TODO, marcado no código).
- Tokens e chaves só em variáveis de ambiente.
- Logs nunca incluem corpo de mensagem completo em produção (TODO: redigir PII nos logs).
- Aprovação humana para ações irreversíveis; portão de aprovação no MCP e no servidor.

## Decisões que não foram tomadas (de propósito)

- **Nenhum framework web pesado** no servidor: `http` nativo basta para webhook + API pequena.
- **Nenhum banco gerenciado obrigatório**: SQLite local primeiro; o dono controla os dados.
- **Nenhum provedor de LLM fixo**: a interface é por provedor, e o usuário escolhe.
- **Nenhum SaaS do ZapKit**: não há servidor central, conta compartilhada ou cobrança por uso.
