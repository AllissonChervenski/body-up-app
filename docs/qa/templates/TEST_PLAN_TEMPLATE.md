# Plano de Testes Master — BodyUp (`v1.3.0`)

> **Documento vivo (QA Shift-Left)** — Preencha e versione em `docs/qa/TEST_PLAN_v1.3.0.md` durante a issue `[QA-02]`.
> Referência técnica base: [`README.md`](../../../README.md) e [`ROTEIRO_QA.md`](../../../ROTEIRO_QA.md).

---

## 1. Identificação e Escopo

| Campo | Valor |
| :--- | :--- |
| **Produto** | BodyUp — Workout Tracker (Web + API + Android Offline) |
| **Versão Alvo** | `v1.3.0` (Android `versionCode 8`, pacote `br.com.bodyup.diario`) |
| **Versão Baseline** | `v1.2.1` (Android `versionCode 7`) |
| **Responsável QA** | Analista de QA / QA Engineer |
| **Data de Criação** | `YYYY-MM-DD` |
| **Status** | Em Elaboração / Aprovado |

### 1.1 O que está NO Escopo (*In Scope*)
- **Registro de Treino & Histórico:** rascunho persistente, aquecimento (`warmup`), dropsets (múltiplas quedas), carga assistida negativa, esforço (0–10), cronômetro de descanso, referência da sessão anterior, paginação, edição e exclusão.
- **Meus Treinos & Catálogo:** CRUD de fichas, *Salvar como ficha*, *Importar ficha* / *Iniciar treino com esta ficha* (estrutura preservada sem vazar cargas), conflito de nome, confirmação ao reduzir séries planejadas, catálogo de exercícios/grupos/metodologias (ocultar/restaurar).
- **Evolução & Insights:** janelas de 7/30/90/180/365 dias e personalizado, gráfico de barras + destaque **Hoje**, dispersão por metodologia (paleta estável de 24 cores), painel de dropsets, comparação de metodologias, recordes/séries comparáveis, metas e sugestão de progressão.
- **Backend API & MySQL:** contratos REST (`/workouts`, `/library`, `/health`), validação Pydantic, CORS restrito, migração idempotente com dados legados (`backend/app/migrate.py`).
- **Android Offline & Upgrade:** armazenamento via plugin `WorkoutStorage`, funcionamento 100% offline, *force stop*, atualização por cima (`versionCode 7 → 8`) com assinatura original preservada.
- **Evoluções Leves (`v1.3.0`):** `GET /health`, filtro de histórico por atleta/busca e exportação de Backup JSON.

### 1.2 O que está FORA do Escopo (*Out of Scope*)
- Autenticação multiusuário / Login JWT (item futuro do Roadmap no `README.md`).
- Sincronização em nuvem entre Android e Web (arquitetura atual mantém dados locais no Android e API na Web).
- Publicação na Google Play Store (distribuição atual via APK assinado).

---

## 2. Matriz de Riscos (Baseada em Probabilidade × Impacto)

| ID | Prioridade | Área | Risco | Estratégia de Mitigação / Nível de Teste | Evidência Obrigatória |
| :-: | :-: | :--- | :--- | :--- | :--- |
| R01 | **P0** | Segurança / API | CORS amplo (`*` + `allow_credentials=True`) expondo dados | Hardening via `CORS_ORIGINS` + testes automatizados de cabeçalhos CORS (Pytest) | Output `pytest` + validação de headers |
| R02 | **P0** | Android / Upgrade | Perda de treinos/fichas/rascunhos ao atualizar APK `7 → 8` | Ensaio de upgrade com APK anterior + massa de teste + Maestro `upgrade_and_offline.yaml` | Evidência de `versionCode`, assinatura e reabertura offline |
| R03 | **P0** | Banco / MySQL | Migração corromper registros legados ou alterar precisão decimal | Ensaio backup → migração (2x idempotente) → restore em MySQL 8.0 descartável | Log `pytest` MySQL + conferência de contagens e `Numeric(18,3)` |
| R04 | **P1** | Regras de Negócio | Divergência no cálculo de volume, aquecimento, dropset e assistência | Oráculo compartilhado (`790 kg` / `290 kg` quedas) + tabela de decisão em Node e Pytest | Output `npm test` + `pytest` |
| R05 | **P1** | Fichas / E2E | Ficha exportada vazar cargas ou perder posição de aquecimento/quedas | E2E Playwright contra API real (sem mocks) + Vitest em confirmações | Trace/relatório Playwright + `npm run test:ui` |
| R06 | **P1** | API / Contrato | Aceitar entradas inválidas (`rep <= 0`, data inválida, nome em branco) | ATDD/TDD no Pydantic (`schemas.py`) com partição de equivalência e valor-limite | Output `pytest` (422 esperado) |
| R07 | **P1** | UX / Acessibilidade | Interface difícil de operar em tela estreita durante treino real | Sessões exploratórias SBTM em viewport mobile + checks de rótulos/foco/teclado | Relatório SBTM + bugs abertos |
| R08 | **P2** | Performance | Lentidão na listagem e na Evolução com histórico longo | Massa sintética de 500 treinos / 5.000 séries + medição de latência API e UI | Tabela de tempos (p50/p95) |

---

## 3. Estratégia por Camada da Pirâmide de Testes

| Camada | Ferramenta no Repositório | Comando | Quando Rodar |
| :--- | :--- | :--- | :--- |
| **Estático** | ESLint + Revisão de PR + Checklist Shift-Left | `cd frontend && npm run lint` | Todo PR / commit |
| **Unitário (Regras)** | Node Test Runner (`frontend/tests/trainingStats.test.js`) | `cd frontend && npm test` | Ciclo TDD local + CI |
| **Componente (UI)** | Vitest + Testing Library (`frontend/tests/*.test.jsx`) | `cd frontend && npm run test:ui` | Ciclo TDD local + CI |
| **API / Contrato / DB** | Pytest + FastAPI TestClient + SQLite/MySQL (`backend/tests/`) | `cd backend && pytest -v` | Ciclo TDD local + CI (MySQL 8.0) |
| **E2E Web** | Playwright (`frontend/e2e/`) | `cd frontend && npm run test:e2e` | `In QA` + CI |
| **Android / Offline** | JUnit (`WorkoutStoragePluginTest.java`) + Gradle + Maestro | `./gradlew test assembleDebug` + `maestro test` | Fase de Release / mudanças Android |
| **Exploratório (SBTM)** | Charter estruturado (30–45 min) | Manual com registro em `docs/qa/` | Em novas features e regressão |

---

## 4. Política Pré-Implementação (Shift-Left & ATDD/TDD)

Nenhuma tarefa de código (`Dev - Feature (Light)` ou `Dev - Fix / Hardening`) entra em `In Dev` sem:
1. Critérios de aceitação em formato **Dado–Quando–Então** validados no card.
2. Casos de valor-limite, teste negativo e impacto em dados legados listados.
3. Compromisso de ciclo **Red → Green → Refactor**: escrever primeiro o teste automatizado falhando a partir dos critérios de QA, só então implementar o código mínimo para passar.

---

## 5. Massa de Dados e Ambientes

- **Dados 100% sintéticos:** usar atletas fictícios (`Ana`, `Bruno`, `Carla`), nunca dados reais de terceiros.
- **Banco descartável:** SQLite em memória para feedback rápido; MySQL 8.0 descartável (`bodyup_test`) para validação de dialeto e migração.
- **Oráculo oficial de cálculo:** `10 × 50 kg + 6 × 35 kg + 4 × 20 kg` = **1 série de trabalho, 20 repetições, 790 kg de volume total (290 kg das quedas)**. Quando `warmup = true`, contribui com **0** nos indicadores de trabalho e permanece no histórico.

---

## 6. Critérios de Entrada, Saída e Suspensão

- **Entrada em `In QA`:** PR aberto com template completo, CI verde, ambiente/massa disponíveis, fase TDD concluída.
- **Saída (`Ready for Release` → `Done`):** 100% dos critérios BDD verificados, testes automatizados de regressão passando, evidências anexadas, **0 bugs P0/Blocker/Critical** abertos.
- **Suspensão de Testes:** ambiente/banco quebrado, build falhando no CI ou defeito Blocker impedindo acesso à jornada principal (mover card para `Blocked` e tratar na Daily).
