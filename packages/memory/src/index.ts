/**
 * @zapkit/memory — Memória e contexto do ZapKit.
 *
 * Modelo (ver docs/MEMORY.md para o detalhe):
 * - Três escopos separados, que nunca se misturam: lead, usuário/dono, organização/empresa.
 * - Grafo: nós (pessoa, empresa, produto, preferência, decisão, incidente)
 *   ligados por arestas tipadas.
 * - Vetores: cada fato tem embedding; a busca devolve só os 8 fatos
 *   mais relevantes (top-8), para não estourar o contexto nem o custo.
 * - Validade temporal: um fato que muda é marcado como inválido
 *   (validUntil), nunca apagado — dá para saber o que era verdade antes.
 * - Aprovação humana: nada vira memória duradoura sem o dono aprovar.
 *   Propostas ficam em `pending` até `approve` / `reject`.
 * - Baixo custo por padrão: SQLite + embeddings locais, extração por
 *   regras; LLM só quando necessário e com o custo contado em BRL.
 *
 * Estado v0.1: tipos + store em memória + interface do vector store.
 * TODO: implementação SQLite (better-sqlite3 ou sqlite local), embeddings
 * locais (ONNX) e adaptadores Mem0 / Graphiti / Cognee.
 */

export type MemoryScope = "lead" | "user" | "organization";

export type NodeType = "person" | "company" | "product" | "preference" | "decision" | "incident";

export interface MemoryNode {
  id: string;
  scope: MemoryScope;
  /** Id do dono do escopo: leadId, userId ou organizationId. */
  scopeId: string;
  type: NodeType;
  label: string;
  createdAt: string;
}

export type EdgeType =
  | "prefere"
  | "comprou"
  | "pediu"
  | "decidiu"
  | "pertence_a"
  | "relacionado_a";

export interface MemoryEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  type: EdgeType;
  createdAt: string;
}

export type FactStatus = "pending" | "approved" | "invalid" | "forgotten";

export interface MemoryFact {
  id: string;
  scope: MemoryScope;
  scopeId: string;
  /** Fato curto e autocontido, ex.: "Lead prefere atendimento à tarde." */
  text: string;
  /** De onde veio: conversa, e-mail, decisão do dono, etc. */
  provenance: string;
  /** Confiança: unverified | inferred | verified. */
  confidence: "unverified" | "inferred" | "verified";
  status: FactStatus;
  nodeIds: string[];
  /** Validade temporal: quando o fato deixa de valer. null = ainda vale. */
  validFrom: string;
  validUntil: string | null;
  /** O que este fato substituiu, quando houver (nunca apaga o anterior). */
  replacesFactId?: string;
  createdAt: string;
  updatedAt: string;
}

/** Proposta de memória aguardando aprovação humana. */
export interface PendingMemory extends Omit<MemoryFact, "status"> {
  status: "pending";
}

export interface VectorStore {
  /** Guarda o embedding de um fato. TODO: implementação local (ONNX / sqlite-vec). */
  upsert(factId: string, embedding: number[]): Promise<void>;
  /** Devolve os ids dos fatos mais próximos do embedding da consulta. */
  search(queryEmbedding: number[], topK?: number): Promise<string[]>;
}

/** Quantos fatos entram no contexto por vez. O teto é o controle de custo. */
export const CONTEXT_TOP_K = 8;

export interface MemoryStore {
  propose(fact: Omit<MemoryFact, "id" | "status" | "createdAt" | "updatedAt">): MemoryFact;
  approve(factId: string): MemoryFact | undefined;
  reject(factId: string): MemoryFact | undefined;
  /** Invalida um fato (marca validUntil), sem apagar o histórico. */
  invalidate(factId: string, reason: string): MemoryFact | undefined;
  /** Esquecer de verdade (LGPD): remove o fato. Registrar em log de auditoria. */
  forget(factId: string): boolean;
  listPending(scope: MemoryScope, scopeId: string): MemoryFact[];
  /** Recupera os fatos aprovados e ainda válidos de um escopo. */
  recall(scope: MemoryScope, scopeId: string, topK?: number): MemoryFact[];
  addNode(node: Omit<MemoryNode, "id" | "createdAt">): MemoryNode;
  addEdge(edge: Omit<MemoryEdge, "id" | "createdAt">): MemoryEdge;
}

function nowIso(): string {
  return new Date().toISOString();
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export class InMemoryMemoryStore implements MemoryStore {
  private facts = new Map<string, MemoryFact>();
  private nodes = new Map<string, MemoryNode>();
  private edges = new Map<string, MemoryEdge>();

  propose(input: Omit<MemoryFact, "id" | "status" | "createdAt" | "updatedAt">): MemoryFact {
    const fact: MemoryFact = {
      ...input,
      id: newId("fact"),
      status: "pending",
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    this.facts.set(fact.id, fact);
    return fact;
  }

  approve(factId: string): MemoryFact | undefined {
    return this.setStatus(factId, "approved");
  }

  reject(factId: string): MemoryFact | undefined {
    return this.setStatus(factId, "invalid");
  }

  invalidate(factId: string, _reason: string): MemoryFact | undefined {
    const fact = this.facts.get(factId);
    if (!fact) return undefined;
    // TODO: registrar `reason` em log de auditoria.
    const updated: MemoryFact = { ...fact, status: "invalid", validUntil: nowIso(), updatedAt: nowIso() };
    this.facts.set(factId, updated);
    return updated;
  }

  forget(factId: string): boolean {
    // TODO: registrar a exclusão em log de auditoria (LGPD) e remover o embedding do vector store.
    return this.facts.delete(factId);
  }

  listPending(scope: MemoryScope, scopeId: string): MemoryFact[] {
    return [...this.facts.values()].filter(
      (f) => f.status === "pending" && f.scope === scope && f.scopeId === scopeId,
    );
  }

  recall(scope: MemoryScope, scopeId: string, topK: number = CONTEXT_TOP_K): MemoryFact[] {
    // TODO: ordenar por relevância (busca híbrida vetor + palavra-chave + recência)
    // usando o VectorStore; por enquanto, devolve os mais recentes aprovados e válidos.
    return [...this.facts.values()]
      .filter(
        (f) =>
          f.status === "approved" &&
          f.scope === scope &&
          f.scopeId === scopeId &&
          f.validUntil === null,
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, topK);
  }

  addNode(input: Omit<MemoryNode, "id" | "createdAt">): MemoryNode {
    const node: MemoryNode = { ...input, id: newId("node"), createdAt: nowIso() };
    this.nodes.set(node.id, node);
    return node;
  }

  addEdge(input: Omit<MemoryEdge, "id" | "createdAt">): MemoryEdge {
    const edge: MemoryEdge = { ...input, id: newId("edge"), createdAt: nowIso() };
    this.edges.set(edge.id, edge);
    return edge;
  }

  private setStatus(factId: string, status: FactStatus): MemoryFact | undefined {
    const fact = this.facts.get(factId);
    if (!fact) return undefined;
    const updated: MemoryFact = { ...fact, status, updatedAt: nowIso() };
    this.facts.set(factId, updated);
    return updated;
  }
}
