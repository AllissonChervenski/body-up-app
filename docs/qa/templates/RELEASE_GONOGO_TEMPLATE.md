# Relatório Final de Qualidade & Decisão Go/No-Go — BodyUp `v1.3.0`

> **Uso:** Preencha este documento na Fase 4 (`[QA-13]`) como artefato final do Release Manager + QA Engineer antes de declarar a release `v1.3.0` (`versionCode 8`) como `Done`.

---

## 1. Resumo Executivo e Decisão

| Campo | Valor |
| :--- | :--- |
| **Versão Candidata** | `v1.3.0` (Web + FastAPI + Android `versionCode 8`) |
| **Commit / Tag RC** | `commit _______` |
| **Data da Avaliação** | `YYYY-MM-DD` |
| **Avaliador (QA Engineer / Release Manager)** | Seu nome |
| **Decisão Final** | `[ ] GO` \| `[ ] GO WITH CONDITIONS` \| `[ ] NO-GO` |

**Justificativa objetiva da decisão:**
> (Resuma em 3–5 linhas por que a versão está apta ou bloqueada para publicação, citando riscos P0/P1 e evidências.)

---

## 2. Cobertura de Riscos Críticos (P0 / P1 / P2)

| Risco | Prioridade | Status | Evidência (Issue / PR / Artefato) |
| :--- | :-: | :-: | :--- |
| CORS restrito e segurança básica da API (`SEC-01`) | P0 | `[ ] OK / [ ] Falha` | `#___` |
| Migração MySQL idempotente + backup/restore legado (`QA-06`) | P0 | `[ ] OK / [ ] Falha` | `#___` |
| Atualização Android APK `code 7 → 8` sem perda offline (`QA-10`) | P0 | `[ ] OK / [ ] Falha` | `#___` |
| Cálculo de volume, aquecimento, dropset e assistência (`QA-07`) | P1 | `[ ] OK / [ ] Falha` | `#___` |
| Contrato Pydantic e validações negativas (`HARD-01`) | P1 | `[ ] OK / [ ] Falha` | `#___` |
| E2E Playwright contra API real: Treino → Ficha → Evolução (`QA-08`) | P1 | `[ ] OK / [ ] Falha` | `#___` |
| Confirmações destrutivas e acessibilidade (`QA-09`) | P1 | `[ ] OK / [ ] Falha` | `#___` |
| Novas funcionalidades `v1.3.0` (`FEAT-01`, `FEAT-02`, `FEAT-03`) | P1 | `[ ] OK / [ ] Falha` | `#___` |
| Desempenho com histórico longo — 500 treinos (`QA-11`) | P2 | `[ ] OK / [ ] Falha` | `#___` |

---

## 3. Resumo da Suíte de Testes e CI/CD

| Suíte / Gate | Resultado | Total / Passou / Falhou | Link / Referência |
| :--- | :---: | :---: | :--- |
| Backend Pytest (SQLite + MySQL 8.0) | PASS / FAIL | `___ / ___ / 0` | Workflow Run / Log |
| Frontend Unitários (`npm test`) | PASS / FAIL | `___ / ___ / 0` | Workflow Run / Log |
| Frontend Componentes (`npm run test:ui`) | PASS / FAIL | `___ / ___ / 0` | Workflow Run / Log |
| Frontend Lint & Build (`npm run lint && npm run build`) | PASS / FAIL | `0 erros` | Workflow Run / Log |
| E2E Web Playwright (`npm run test:e2e`) | PASS / FAIL | `___ / ___ / 0` | Relatório HTML / Trace |
| Android Unit + APK Debug/Update (`./gradlew`) | PASS / FAIL | `versionCode 8` | Log + SHA-256 keystore |
| Android E2E Maestro (`upgrade_and_offline.yaml`) | PASS / FAIL | `PASS` | Log / Captura |

---

## 4. Balanço de Defeitos do Ciclo

| Severidade | Abertos no Ciclo | Corrigidos e Confirmados | Reabertos | Abertos no Go/No-Go |
| :--- | :-: | :-: | :-: | :-: |
| **Blocker (P0)** | `0` | `0` | `0` | **`0` (obrigatório = 0)** |
| **Critical (P0/P1)** | `0` | `0` | `0` | **`0` (obrigatório = 0)** |
| **Major (P1/P2)** | `0` | `0` | `0` | `0` |
| **Minor (P2/P3)** | `0` | `0` | `0` | `0` |

> **Defeitos conhecidos aceitos para próxima versão (se `GO WITH CONDITIONS`):** liste `#ID`, impacto e contorno.

---

## 5. Métricas de Fluxo Kanban & Engenharia de Qualidade (Service Delivery Review)

| Métrica | Fórmula / Fonte (GitHub Projects) | Resultado do Ciclo | Meta / Análise |
| :--- | :--- | :---: | :--- |
| **Throughput** | Total de cards movidos para `Done` no ciclo | `___ cards` | — |
| **Cycle Time Médio** | Média de `(Done Date - Start Date)` | `___ dias` | Quanto menor e mais previsível, melhor |
| **Lead Time Médio** | Média de `(Done Date - Data de Criação da Issue)` | `___ dias` | Inclui tempo em fila (`Backlog`/`Ready`) |
| **Violações de WIP** | Nº de dias com coluna acima do limite de WIP | `___` | Meta: `0` |
| **Taxa de Reabertura de Bugs** | `Bugs reabertos / Total de bugs` | `___%` | Meta: `< 10%` |
| **Defect Escape Rate** | Bugs encontrados após `Ready for Release` / Total | `___%` | Meta: `0%` para P0/P1 |
| **Flaky Test Rate** | Execuções instáveis na CI / Total de runs | `___%` | Meta: `< 2%` |
| **Aderência Shift-Left / TDD** | Features com BDD + fase RED antes do código / Total | `___%` | Meta: `100%` |

---

## 6. Retrospectiva de Melhoria Contínua (Kaizen)

- **O que funcionou muito bem no processo Kanban/QA:**
  - ...
- **Onde houve gargalo (ex.: fila em `Ready for QA`, retrabalho em `Bug / Rework`, setup de ambiente):**
  - ...
- **Ações concretas de melhoria para o próximo ciclo (`v1.4.0`):**
  1. ...
  2. ...
