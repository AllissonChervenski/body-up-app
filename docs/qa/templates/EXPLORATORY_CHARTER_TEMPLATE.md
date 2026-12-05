# Sessão de Teste Exploratório (SBTM — Session-Based Test Management)

> **Como usar:** Copie este template para `docs/qa/sessions/SBTM-XX-nome-da-sessao.md` ao puxar um card de teste exploratório (`QA-04`, `QA-05` ou validação exploratória de uma feature).

---

## 1. Charter da Sessão

| Campo | Detalhe |
| :--- | :--- |
| **Issue no Kanban** | `#___` (ex.: `[QA-04]`) |
| **Data e Hora** | `YYYY-MM-DD HH:MM` |
| **Timebox** | `45 min` (sugerido: 30–45 min focado, sem interrupções) |
| **Tester (QA)** | Seu nome |
| **Ambiente / Versão** | Ex.: Web Mobile Viewport (`390×844` Chromium) + FastAPI local (`commit ...`) ou Android APK `v1.2.1` |
| **Charter** | **Explorar** `[módulo/fluxo do BodyUp]` **com** `[recursos/massa/condições]` **para descobrir** `[tipos de risco/defeitos]` |

### Heurísticas Ativadas nesta Sessão
Marque as heurísticas escolhidas para guiar a exploração:
- [ ] **Dados extremos e limites:** 0, negativos (assistência), decimais (`.25`, `.333`), strings longas, caracteres especiais/acentos, datas futuras/passadas
- [ ] **Transição de estados:** rascunho criado → reload → retomado → descartado; cronômetro iniciado → pausado → `+30s` → pulado; ficha ativa → arquivada → restaurada
- [ ] **Interrupções e resiliência:** reload no meio da edição, perda de conexão / API lenta ou retornando 500, duplo clique em Salvar, botão Voltar do navegador/Android
- [ ] **Usabilidade & Mobile (360–390px):** teclado virtual, toque em botões próximos, rolagem horizontal de tabelas, foco por teclado (Tab/Enter/Esc), contraste e rótulos

---

## 2. Notas da Sessão (Linha do Tempo)

| Minuto | O que testei / Variação aplicada | Observação | Tipo (`OK` / `BUG` / `DUVIDA` / `MELHORIA`) |
| :---: | :--- | :--- | :---: |
| `00–10` | Ex.: Criei treino com aquecimento + 2 quedas de dropset em viewport 390px | ... | `OK` |
| `10–20` | Ex.: Recarreguei a página com cronômetro rodando e rascunho aberto | ... | `BUG` |
| `20–35` | ... | ... | ... |
| `35–45` | ... | ... | ... |

---

## 3. Defeitos Encontrados (Abrir com `bug_report.yml`)

| Bug Issue | Severidade | Prioridade | Resumo Curto |
| :---: | :---: | :---: | :--- |
| `#___` | Critical / Major / Minor | P0 / P1 / P2 | ... |

---

## 4. Dúvidas para PO / Dev e Sugestões de Melhoria

- **Dúvida de regra de negócio (PO):** ...
- **Oportunidade de teste automatizado (QA Engineer):** ...

---

## 5. Debriefing (Métricas da Sessão SBTM)

- **Distribuição aproximada do tempo (soma = 100%):**
  - Setup / Massa de dados: `___%`
  - Execução & Design exploratório: `___%`
  - Investigação e registro de bugs: `___%`
- **Conclusão de QA:** `[ ] Área saudável` | `[ ] Riscos médios mapeados` | `[ ] Área crítica — exige correção antes da release`
- **Próxima ação no Kanban:** (ex.: abrir bugs `#X`, `#Y`, mover card para `Done` e atualizar `Done Date`).
