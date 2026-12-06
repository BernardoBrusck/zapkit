# Memória e contexto — ZapKit

## O problema

Agentes esquecem. É a reclamação nº 1 dos usuários de agentes de IA: você diz "nunca use Redux" ou "meu cliente prefere Pix", e três mensagens depois o agente já esqueceu — ou, pior, lembra de outro cliente. A memória do ZapKit existe para resolver isso sem criar um novo problema (custo alto, dados vazando, fatos errados virando verdade).

## O modelo

### Três escopos separados

| Escopo | Dono | Exemplos |
| --- | --- | --- |
| `lead` | Um lead/cliente | "Prefere atendimento à tarde", "Tem alergia a glúten", "Orçamento de R$ 1.200 aceito" |
| `user` | O dono do negócio | "Meu preço mínimo é R$ 100", "Não trabalho aos domingos", "Meu tom é informal" |
| `organization` | A empresa/organização | "Horário de funcionamento 9h–18h", "Política de troca em 7 dias" |

Os escopos **nunca se misturam** na recuperação: o contexto de um lead nunca inclui fatos de outro lead. A memória da organização pode ser usada como contexto geral; a do lead, só para aquele lead.

### Grafo + vetores

- **Grafo:** nós tipados — `person`, `company`, `product`, `preference`, `decision`, `incident` — ligados por arestas tipadas (`prefere`, `comprou`, `pediu`, `decidiu`, `pertence_a`, `relacionado_a`). O grafo responde "o que está ligado a quê" e "o que mudou".
- **Vetores:** cada fato tem um embedding. A busca é híbrida (vetor + palavra-chave + recência) e devolve **só os 8 fatos mais relevantes** (`CONTEXT_TOP_K = 8`). Isso é o controle de custo: o contexto não cresce com o histórico.

### Validade temporal

Um fato que muda **não é apagado**: ele é marcado como inválido (`validUntil` preenchido, `status: "invalid"`), e o fato novo aponta para o que substituiu (`replacesFactId`). Assim dá para saber o que era verdade antes — essencial para cobrança, agendamento e disputas.

### Aprovação humana

Nada vira memória duradoura sozinho:

1. O agente **propõe** um fato (`status: "pending"`, com origem/proveniência).
2. O dono **aprova** ou **rejeita** (no painel ou pelo MCP: `approve_action`).
3. Só fatos aprovados entram no contexto.

### Esquecer (LGPD)

`forget(factId)` remove o fato de verdade. A exclusão é registrada em log de auditoria (TODO). O embedding correspondente deve ser removido do vector store junto (TODO).

## Baixo custo por padrão

| Decisão | Por quê |
| --- | --- |
| SQLite local | Zero custo de infra; um arquivo, backup por cópia |
| Embeddings locais (ONNX) | Sem chamada de API por fato; funciona offline |
| Extração por regras primeiro | A maior parte dos fatos (pedido, valor, data) sai de padrões, sem LLM |
| Top-8 no contexto | O custo de tokens por resposta fica limitado, mesmo com anos de histórico |
| LLM só quando necessário | Extração complexa usa o modelo barato configurado pelo usuário, com o custo contado |

## Adaptadores plugáveis (não vendados)

O `MemoryStore` e o `VectorStore` são interfaces. O ZapKit não inclui Mem0, Graphiti ou Cognee no repositório — o dono escolhe um adaptador, se quiser. Comparativo (fontes: documentação e repositórios dos projetos, verificados em dez/2026):

| Projeto | Modelo | Licença | Self-host | Quando usar |
| --- | --- | --- | --- | --- |
| **Mem0** ([mem0ai/mem0](https://github.com/mem0ai/mem0)) | Fatos extraídos por LLM + busca vetorial; grafo opcional | Apache 2.0 | Sim, grátis | O mais simples; personalização rápida; quer começar sem operar grafo |
| **Graphiti** ([getzep/graphiti](https://github.com/getzep/graphiti)) | Grafo bi-temporal: cada fato tem janela de validade | Apache 2.0 | Sim (biblioteca) | Fatos que mudam com o tempo; precisa responder "o que era verdade em março?" — mas exige Neo4j ou FalkorDB |
| **Cognee** ([topoteretes/cognee](https://github.com/topoteretes/cognee)) | Grafo + vetores + relacional, a partir de documentos e conversas | Apache 2.0 | Sim (SQLite + LanceDB locais) | Documentos e perguntas multi-hop; quer grafo sem operar Neo4j |
| **Letta** ([letta-ai/letta](https://github.com/letta-ai/letta)) | O agente edita os próprios blocos de memória | Apache 2.0 | Sim | Agentes de longa duração que gerenciam a própria memória |
| **ICM** ([rtk-ai/icm](https://github.com/rtk-ai/icm)) | SQLite, busca híbrida FTS + vetor (ONNX), extração sem LLM | — ver repo | Sim, binário único | Referência de baixo custo: extração em 3 camadas sem custo de LLM, com MCP |
| **GrayMatter** | Binário Go local, top-8 fatos, grafo opcional | — ver repo | Sim | Referência de baixo custo: cortar até 90% dos tokens de contexto |

Recomendação para o v1 do ZapKit: **o padrão local (SQLite + ONNX + top-8)**. Plugar Mem0 ou Graphiti depois, como adaptador, quando o volume ou a necessidade de grafo temporal justificar — sem reescrever o resto.

## O que falta (TODO)

- [ ] Implementação SQLite do `MemoryStore` e do `VectorStore` (hoje: em memória).
- [ ] Embeddings locais (ONNX) e busca híbrida de verdade (hoje: mais recentes primeiro).
- [ ] Adaptador Mem0 (primeiro, por ser o mais simples).
- [ ] Adaptador Graphiti (para validade temporal completa no grafo).
- [ ] Log de auditoria de aprovações, invalidações e esquecimentos.
- [ ] Exportar/importar memória por escopo (para o dono levar os dados embora).
