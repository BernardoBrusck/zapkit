/**
 * @zapkit/whatsapp — Cliente da WhatsApp Business Cloud API (oficial, Meta).
 *
 * SOMENTE API oficial. Não há, e nunca haverá, suporte a conexão
 * não oficial (baileys e similares): ela viola os termos do WhatsApp
 * e corre risco de banimento do número.
 *
 * Estado v0.1: cliente com `fetch` nativo, sem dependências externas.
 * TODO: verificar assinatura do webhook (X-Hub-Signature-256) com
 * WHATSAPP_APP_SECRET, e tratar erros/retries da API do Meta.
 */

export interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
  verifyToken: string;
  appSecret?: string;
  /** Versão da Graph API. Fixar para não quebrar com mudanças do Meta. */
  apiVersion?: string;
}

export interface WhatsAppTextMessage {
  to: string; // E.164, ex.: +5511999999999
  body: string;
}

export interface WhatsAppTemplateMessage {
  to: string;
  templateName: string;
  languageCode?: string;
  parameters?: string[];
}

export interface WhatsAppSendResult {
  messageId: string;
}

const DEFAULT_API_VERSION = "v21.0";

export class WhatsAppClient {
  constructor(private config: WhatsAppConfig) {}

  private baseUrl(): string {
    return `https://graph.facebook.com/${this.config.apiVersion ?? DEFAULT_API_VERSION}/${this.config.phoneNumberId}/messages`;
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.accessToken}`,
      "Content-Type": "application/json",
    };
  }

  async sendText(message: WhatsAppTextMessage): Promise<WhatsAppSendResult> {
    const res = await fetch(this.baseUrl(), {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: message.to,
        type: "text",
        text: { body: message.body, preview_url: false },
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`WhatsApp API erro ${res.status}: ${text}`);
    }
    const data = (await res.json()) as { messages?: Array<{ id: string }> };
    const messageId = data.messages?.[0]?.id;
    if (!messageId) throw new Error("WhatsApp API não retornou id da mensagem.");
    return { messageId };
  }

  async sendTemplate(message: WhatsAppTemplateMessage): Promise<WhatsAppSendResult> {
    const res = await fetch(this.baseUrl(), {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: message.to,
        type: "template",
        template: {
          name: message.templateName,
          language: { code: message.languageCode ?? "pt_BR" },
          components: message.parameters
            ? [{ type: "body", parameters: message.parameters.map((p) => ({ type: "text", text: p })) }]
            : undefined,
        },
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`WhatsApp API erro ${res.status}: ${text}`);
    }
    const data = (await res.json()) as { messages?: Array<{ id: string }> };
    const messageId = data.messages?.[0]?.id;
    if (!messageId) throw new Error("WhatsApp API não retornou id da mensagem.");
    return { messageId };
  }
}

/** Verificação do webhook (GET do Meta). Devolve o challenge se o token bater. */
export function verifyWebhook(
  mode: string | undefined,
  token: string | undefined,
  challenge: string | undefined,
  expectedVerifyToken: string,
): string | null {
  if (mode === "subscribe" && token === expectedVerifyToken && challenge) return challenge;
  return null;
}

/** TODO: verificar X-Hub-Signature-256 com HMAC-SHA256 e WHATSAPP_APP_SECRET. */
export function verifySignature(_rawBody: string, _signature: string | undefined, _appSecret: string): boolean {
  throw new Error("TODO: implementar verificação de assinatura do webhook (HMAC-SHA256).");
}
