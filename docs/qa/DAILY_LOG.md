# Diário de Bordo — Daily Kanban Meetings (BodyUp QA)

> Este é o registro vivo das suas **Daily Kanban Meetings** durante a simulação do BodyUp.
> A cada dia de trabalho, copie o bloco do [`DAILY_LOG_TEMPLATE.md`](templates/DAILY_LOG_TEMPLATE.md) no topo (ordem cronológica inversa) ou ao final e preencha em 10–15 minutos **caminhando o board da direita para a esquerda**.

---

## Dia 0 — Kickoff do Processo Kanban QA (Setup Concluído)

### 1. Retrato de WIP do Board no Kickoff

| Coluna | WIP Atual / Limite | Cards na Coluna | Status |
| :--- | :---: | :--- | :---: |
| `Ready for Release` | `0 / 3` | — | OK |
| `Bug / Rework` | `0 / 2` | — | OK |
| `In QA` | `0 / 2` | — | OK |
| `Ready for QA` | `0 / 3` | — | OK |
| `In Dev` | `0 / 2` | — | OK |
| `Ready` | `5 / 5` | `[QA-01]`, `[QA-02]`, `[QA-03]`, `[QA-04]`, `[QA-05]` (Fase 1 completa) | No limite (OK) |
| `Refinement (Shift-Left)` | `0 / 3` | — | OK |
| `Backlog` | `13 / —` | Fases 2, 3 e 4 (`[SEC-01]` até `[QA-13]`) | OK |

### 2. Decisões de Kickoff
- **Processo ativo:** Kanban voltado a Analista de QA / QA Engineer com políticas explícitas de DoR, Shift-Left (ATDD/TDD pré-implementação), limites de WIP, Classes de Serviço e critérios de Go/No-Go.
- **Próximo passo (Dia 1):**
  1. Finalizar a configuração visual das 4 Views no GitHub Projects (checklist de 3 min na Seção 3 do [`GUIA_KANBAN_QA.md`](GUIA_KANBAN_QA.md)).
  2. Conduzir a **Daily do Dia 1** (caminhar o board da direita para a esquerda).
  3. Puxar `[QA-01]` (Baseline do ambiente e diagnóstico das suítes atuais) de `Ready` → `In QA`, preencher `Start Date` no GitHub Project e iniciar a execução!

---

<!-- Adicione aqui a Daily do Dia 1 usando docs/qa/templates/DAILY_LOG_TEMPLATE.md -->
