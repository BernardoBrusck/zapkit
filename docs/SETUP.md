# Setup — ZapKit

Guia passo a passo, em português, para colocar o ZapKit no ar. Você precisa de duas coisas que são suas: **uma conta no Meta (WhatsApp Business)** e **uma chave de LLM**. O ZapKit não fornece nenhuma das duas — e é assim por desenho.

## 1. Pré-requisitos

- Node.js 20 ou superior (`node --version`)
- npm
- Uma conta no [Meta for Developers](https://developers.facebook.com/) (a mesma conta do Facebook/Instagram do negócio, de preferência)
- Um número de WhatsApp Business (pode ser um número novo, só para o atendimento)

## 2. WhatsApp Business Cloud API (Meta, oficial)

1. Acesse [Meta for Developers](https://developers.facebook.com/) e crie um app do tipo **Business**.
2. No painel do app, adicione o produto **WhatsApp**.
3. Em **API Setup**, anote:
   - **Phone number ID** (`WHATSAPP_PHONE_NUMBER_ID`)
   - **Temporary access token** — serve para testar; para produção, crie um **token permanente** (System User) em Configurações do Negócio → Usuários do sistema.
   - **WhatsApp Business Account ID** (`WHATSAPP_BUSINESS_ACCOUNT_ID`)
4. Adicione o seu número como destinatário de teste e envie uma mensagem de teste pelo painel do Meta.
5. **Webhook:** em Configuração do WhatsApp → Webhook, cadastre a URL pública do seu servidor (ex.: `https://seu-servidor/webhook/whatsapp`) e:
   - **Verify token:** crie uma senha qualquer e guarde como `WHATSAPP_VERIFY_TOKEN` — é ela que o Meta usa para confirmar que o webhook é seu.
   - Assine os eventos `messages`.
   - Guarde o **App Secret** (Configurações do app → Básico) como `WHATSAPP_APP_SECRET` — ele verifica a assinatura das mensagens.
6. **Templates:** mensagens que o negócio inicia (fora da janela de 24h) precisam de um template aprovado pelo Meta. Crie os templates em português no painel (ex.: `follow_up_orcamento`, `lembrete_pix`) e use os mesmos nomes em `packages/automations`.

> ⚠️ Use somente a API oficial. Conexões não oficiais (baileys e similares) violam os termos do WhatsApp e podem banir o número.

## 3. Chave de LLM (BYO)

Escolha um provedor e crie a chave no painel dele. O custo é direto com o provedor, na conta dele:

| Provedor | Onde criar a chave | Variável |
| --- | --- | --- |
| OpenAI | platform.openai.com → API keys | `LLM_PROVIDER=openai` |
| Anthropic (Claude) | console.anthropic.com → API keys | `LLM_PROVIDER=anthropic` |
| Google Gemini | aistudio.google.com → API keys | `LLM_PROVIDER=gemini` |

Defina o limite em reais no `.env`:

```bash
LLM_DAILY_CAP_BRL=20
LLM_MONTHLY_CAP_BRL=300
```

Quando o limite diário é atingido, o agente pausa e avisa o dono — nada é cobrado além do limite configurado aqui.

## 4. E-mail (Gmail ou SMTP)

- **Gmail:** use OAuth (TODO: fluxo de autorização no painel) — nunca senha direta.
- **SMTP:** preencha `EMAIL_SMTP_HOST`, `EMAIL_SMTP_PORT`, `EMAIL_SMTP_USER` e `EMAIL_SMTP_PASS` no `.env` com os dados do seu provedor.

## 5. Google Agenda (opcional, para agendamento)

TODO: fluxo OAuth do usuário para conectar a agenda. Por enquanto, o fluxo de agendamento registra a intenção e não cria o evento.

## 6. Rodar localmente

```bash
git clone https://github.com/BernardoBrusck/zapkit.git
cd zapkit
npm install
cp .env.example .env   # preencha com as suas chaves — nunca commite o .env
npm run build
npm run dev            # http://localhost:3000/health
```

Para expor o webhook localmente ao Meta durante os testes, use um túnel (ex.: `ngrok http 3000`) e cadastre a URL pública no painel do Meta.

## 7. Servidor MCP (para Claude Code, ChatGPT, OpenClaw)

```bash
npm --workspace @zapkit/mcp-server run start
```

O servidor fala MCP por stdio. Aponte o seu cliente MCP para ele e use as tools `list_leads`, `get_lead`, `list_tasks`, `create_task`, `approve_action` e `send_message`. TODO: migrar para o SDK oficial do MCP.

## 8. Checklist antes de atender de verdade

- [ ] Token permanente do WhatsApp criado (não o temporário de teste)
- [ ] Webhook verificado pelo Meta e assinatura HMAC implementada (TODO no código)
- [ ] Templates aprovados pelo Meta
- [ ] Limite diário em BRL definido
- [ ] Regras do agente revisadas (`apps/server/src/agent.ts`)
- [ ] LGPD: consentimento para memória explicado ao cliente; forma de pedir exclusão definida
