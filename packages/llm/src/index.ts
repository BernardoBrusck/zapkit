/**
 * @zapkit/llm — Cliente LLM BYO + medidor de custo em BRL.
 *
 * O usuário traz a própria chave (OpenAI / Anthropic / Gemini) e paga
 * direto ao provedor. O ZapKit só: estima o custo antes de rodar,
 * registra um recibo por tarefa e pausa o agente quando o limite
 * em reais é atingido. Sem chave, nada roda.
 *
 * Estado v0.1: interface + medidor de custo com preços de referência
 * (TODO: atualizar a tabela com os preços vigentes de cada provedor
 * e buscar o câmbio USD→BRL de uma fonte configurável; hoje o câmbio
 * é um valor fixo de configuração, nunca inventado em tempo de execução).
 */

export type LlmProvider = "openai" | "anthropic" | "gemini";

export interface LlmConfig {
  provider: LlmProvider;
  apiKey: string;
  model: string;
  /** Taxa de câmbio USD→BRL configurada pelo usuário. */
  usdToBrl: number;
}

export interface LlmRequest {
  systemPrompt: string;
  userMessage: string;
  maxTokens?: number;
}

export interface LlmResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface CostReceipt {
  taskId: string;
  provider: LlmProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** Custo em reais, calculado com a tabela de preços configurada. */
  costBrl: number;
  createdAt: string;
}

export interface LlmClient {
  complete(request: LlmRequest): Promise<LlmResponse>;
}

/**
 * Medidor de custo: estima antes, registra depois, pausa no limite.
 * Preços por 1M de tokens (USD) — valores de referência, DEVEM ser
 * revisados pelo usuário em produção (TODO: tabela por modelo/provedor).
 */
export class CostMeter {
  private spentBrl = 0;
  private receipts: CostReceipt[] = [];

  constructor(
    private dailyCapBrl: number,
    private monthlyCapBrl: number,
    private usdToBrl: number,
  ) {}

  get spentTodayBrl(): number {
    return this.spentBrl;
  }

  get paused(): boolean {
    return this.spentBrl >= this.dailyCapBrl;
  }

  estimateCostBrl(inputTokens: number, outputTokens: number, inputUsdPerM: number, outputUsdPerM: number): number {
    return ((inputTokens * inputUsdPerM + outputTokens * outputUsdPerM) / 1_000_000) * this.usdToBrl;
  }

  record(receipt: Omit<CostReceipt, "createdAt">): CostReceipt {
    const full: CostReceipt = { ...receipt, createdAt: new Date().toISOString() };
    this.receipts.push(full);
    this.spentBrl += receipt.costBrl;
    return full;
  }

  listReceipts(): CostReceipt[] {
    return [...this.receipts];
  }
}

/**
 * TODO: implementar OpenAiClient, AnthropicClient e GeminiClient
 * chamando a API de cada provedor com a chave do usuário.
 * Nenhuma chamada é feita nesta versão scaffold.
 */
export class NotImplementedLlmClient implements LlmClient {
  constructor(private config: LlmConfig) {}

  async complete(_request: LlmRequest): Promise<LlmResponse> {
    throw new Error(
      `Cliente LLM (${this.config.provider}/${this.config.model}) não implementado: conecte a sua chave em .env. Ver docs/SETUP.md.`,
    );
  }
}
