# Template — Registro de Daily Kanban Meeting

> **Cadência:** Diária (10–15 min no início do bloco de trabalho).
> **Regra de ouro do Kanban:** Caminhe o board **da DIREITA para a ESQUERDA** (`Ready for Release` → `Bug / Rework` → `In QA` → `Ready for QA` → `In Dev` → `Ready`).
> **Foco:** Terminar o que já foi iniciado (*Stop Starting, Start Finishing*), desbloquear impedimentos e proteger os limites de WIP.

---

## Dia `XX` — `YYYY-MM-DD` (Fase `X`)

### 1. Retrato de WIP do Board (antes de puxar novos cards)

| Coluna | WIP Atual / Limite | Cards na Coluna (`#ID`) | Alerta? |
| :--- | :---: | :--- | :---: |
| `Ready for Release` | `0 / 3` | — | OK |
| `Bug / Rework` | `0 / 2` | — | OK |
| `In QA` | `0 / 2` | — | OK |
| `Ready for QA` | `0 / 3` | — | OK |
| `In Dev` | `0 / 2` | — | OK |
| `Ready` | `0 / 5` | — | OK |
| `Refinement (Shift-Left)` | `0 / 3` | — | OK |

### 2. Walk the Board (Direita → Esquerda)
- **Itens `Expedite (P0)` ativos?** Não / Sim (`#___` — ação imediata)
- **Itens bloqueados (`Blocked != No`)?** Não / Sim (`#___` — motivo e plano de desbloqueio hoje)
- **Aging WIP (card parado > 2 dias na mesma coluna ativa)?** Não / Sim (`#___` — o que impede de avançar?)
- **Estouro de WIP em alguma coluna?** Não / Sim (ação para drenar antes de puxar trabalho novo)

### 3. Decisões dos Papéis (Simulação)
- **Chapéu SDM (Fluxo):** Qual card está mais próximo de `Done` e será priorizado para fechamento hoje?
- **Chapéu QA Analyst/Engineer:** Qual execução, automação, refinamento Shift-Left ou Confirmation Test vou fazer hoje?
- **Chapéu Dev / PO (se aplicável):** Algum bug triado para correção ou critério BDD pendente antes de codar?

### 4. Meta Objetiva do Dia (1 a 2 movimentações concretas no Board)
- [ ] Avançar `#___` de `___` → `___` (evidência esperada: `...`)
- [ ] Avançar `#___` de `___` → `___` (evidência esperada: `...`)

### 5. Fechamento do Dia (2 min ao terminar)
- **O que foi concluído / movido:** ...
- **Datas atualizadas no GitHub Project (`Start Date` / `Done Date`)?** `[ ] Sim`
- **Impedimentos ou aprendizados para amanhã:** ...
