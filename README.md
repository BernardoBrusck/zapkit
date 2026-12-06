# ZapKit

> **Kit open source para atendimento com agente de IA no WhatsApp — para o pequeno negócio brasileiro.**
>
> O negócio usa **a sua própria conta** do WhatsApp Business (API oficial do Meta) e **a sua própria chave** de LLM. O ZapKit não cobra por conversa, não cobra por token e não fica com os seus dados: os custos de WhatsApp e de IA são do usuário (BYO — *bring your own*), com limite em reais e pausa quando o limite é atingido.

> **English summary:** ZapKit is an open-source kit for a Brazilian small business to run AI-agent customer service on WhatsApp. It uses only the official Meta WhatsApp Business Cloud API and the user's own LLM key (OpenAI / Anthropic / Gemini). Costs are BYO, capped in BRL. It ships a CRM, tasks/reminders, graph + vector memory (lead / owner / organisation scopes), automations (quote → follow-up → Pix → confirmation → review), an MCP server so any AI can manage attendances, and human handoff at every level. Portuguese-first, LGPD by design. This is a **v0.1 scaffold**: real types and interfaces, working skeletons, stubs clearly marked `TODO`.

## O que o ZapKit faz

| Módulo | O que faz |
| --- | --- |
| **Agentes** | Agente de atendimento configurável: regras, tom, o que pode e o que não pode fazer, e portões de aprovação para ações irreversíveis. |
| **Conexões** | WhatsApp oficial, LLM (BYO), Google Agenda, Gmail. |
| **Automações** | Orçamento → follow-up em 24h → cobrança Pix → confirmação de pagamento → pedido de avaliação; agendamento. |
| **CRM** | Leads, contatos, empresas/organizações, pipeline, valor do negócio, tags e histórico completo da conversa. |
| **Tarefas e lembretes** | Tarefa com dono nomeado, prazo, aceitar/devolver, dono reserva, lembrete no WhatsApp e digest diário do que ainda está aberto. |
| **Memória e contexto** | Grafo + vetores, em três escopos separados — lead, usuário/dono, organização/empresa. Fato com origem, validade temporal e aprovação humana. Baixo custo por padrão: SQLite + embeddings locais, busca híbrida, só os 8 fatos mais relevantes entram no contexto. Adaptadores plugáveis para Mem0, Graphiti e Cognee (ver `docs/MEMORY.md`). |
| **Notificações** | WhatsApp, e-mail e digest no painel. |
| **E-mail** | Gmail / SMTP com a conta do usuário, templates em português. |
| **MCP** | Servidor MCP para que qualquer IA (Claude Code, ChatGPT, OpenClaw) gerencie atendimentos. |

## Por que ele existe

A pesquisa que originou o projeto mostrou que, no Brasil, o WhatsApp é o canal principal de vendas para 82% das micro e pequenas empresas (Sebrae, 2026), e o Pix já é o meio de pagamento do dia a dia — mas as ferramentas existentes são fechadas, cobradas por conversa e feitas para equipes com fila de suporte, não para um negócio de uma pessoa. E os agentes esquecem: memória é a reclamação nº 1 dos usuários de agentes de IA.

O ZapKit é o oposto disso: pequeno, auto-hospedado, em português, com o custo sob controle do dono.

## Custo: BYO, em reais

Nada aqui é cobrado pelo ZapKit. Você paga diretamente:

1. **WhatsApp (Meta):** você cria o app no Meta for Developers, conecta seu número e sua WABA. O Meta cobra por conversa/template conforme a tabela dele.
2. **IA (LLM):** você usa a sua chave da OpenAI, Anthropic ou Gemini. O ZapKit estima o custo **antes** de rodar, registra um recibo por tarefa (tokens, modelo, custo em R$) e **pausa** o agente quando o limite diário/mensal em reais é atingido.

Sem chave, sem WhatsApp, nada funciona — e é assim por desenho. Não há credencial no repositório. Ver `docs/SETUP.md`.

## Conformidade (Brasil)

- **Somente API oficial do WhatsApp Business Cloud API.** Nada de conexão não oficial (ex.: baileys), que corre risco de banimento.
- **É o agente do próprio negócio**, não um assistente genérico — o que a Meta permite para atendimento da própria empresa.
- **Handoff humano em todos os níveis:** o cliente pode pedir "falar com humano" a qualquer momento; cada atendimento tem número de referência e log retido por 90 dias (Decreto 13.135/2026).
- **LGPD por desenho:** local-first sempre que possível, consentimento explícito para memória, minimização de dados, e o dono pode apagar memórias e conversas.

## Quickstart (v0.1 — scaffold)

> Esta versão é um esqueleto funcional: tipos, interfaces e servidores que sobem, com as integrações reais marcadas como `TODO`. Não coloque em produção ainda.

```bash
# Pré-requisitos: Node.js 20+ e npm
git clone https://github.com/BernardoBrusck/zapkit.git
cd zapkit
npm install
npm run build
npm run dev        # sobe apps/server na porta 3000 (health em /health)
```

```bash
# Servidor MCP (stdio, para Claude Code / OpenClaw / etc.)
npm --workspace @zapkit/mcp-server run start
```

Variáveis de ambiente (copie e preencha — nunca commite o arquivo real):

```bash
cp .env.example .env   # TODO: .env.example será adicionado com as chaves abaixo
# WHATSAPP_ACCESS_TOKEN=
# WHATSAPP_PHONE_NUMBER_ID=
# WHATSAPP_VERIFY_TOKEN=
# WHATSAPP_APP_SECRET=
# LLM_PROVIDER=openai|anthropic|gemini
# LLM_API_KEY=
# LLM_DAILY_CAP_BRL=20
# DATABASE_PATH=./data/zapkit.db
```

## Estrutura do repositório

```
zapkit/
  apps/server/        API + webhook do WhatsApp (Node http, sem framework pesado)
  apps/mcp-server/    Servidor MCP (tools: list_leads, get_lead, list_tasks, ...)
  packages/crm/       Leads, empresas, negócios, pipeline
  packages/tasks/     Tarefas, lembretes, dono e escalonamento
  packages/memory/    Memória com grafo + vetores, 3 escopos, aprovação
  packages/automations/ Fluxos: follow-up, Pix, agenda (como dados, não integração viva)
  packages/notifications/ Interface de notificação + canais WhatsApp/e-mail
  packages/email/     Gmail/SMTP + templates em português
  packages/whatsapp/  Cliente da Cloud API oficial (enviar texto/template, verificar webhook)
  packages/llm/       Cliente LLM BYO + medidor de custo em BRL
  docs/               ARCHITECTURE.md, MEMORY.md, SETUP.md, ROADMAP.md
```

## Documentação

- [`docs/SETUP.md`](docs/SETUP.md) — como conseguir as credenciais do Meta e a chave de LLM, passo a passo, em português.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — arquitetura, módulos, fluxos e decisões.
- [`docs/MEMORY.md`](docs/MEMORY.md) — o modelo de memória (grafo + vetores, escopos, validade temporal) e os adaptadores Mem0 / Graphiti / Cognee.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — o que é v0.1, o que falta e a sequência sugerida.

## Contribuindo

Contribuições são bem-vindas. Leia o roadmap, abra uma issue antes de mudanças grandes e mantenha o padrão do projeto: português primeiro na documentação e nos prompts, nada de credencial no código, todo stub marcado com `TODO` explicando o que falta, e nenhum dado de usuário saindo da máquina sem consentimento.

Licença: [MIT](LICENSE).
