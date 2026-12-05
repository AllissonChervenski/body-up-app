# Guia Passo a Passo — Processo Kanban para Analista de QA / QA Engineer (BodyUp)

> **Produto:** BodyUp (`AllissonChervenski/body-up-app`) — Diário de musculação Full Stack (React/Vite + FastAPI/SQLAlchemy/MySQL + Android Capacitor offline).
> **Versão Baseline → Alvo:** `v1.2.1` (`versionCode 7`) → `v1.3.0` (`versionCode 8`).
> **Referência técnica complementar:** [`README.md`](../../README.md) (regras do produto) e [`ROTEIRO_QA.md`](../../ROTEIRO_QA.md) (fundamentos, técnicas de teste e riscos P0/P1/P2).

---

## 1. Cenário da Simulação e Objetivo

Este guia conduz você por **um ciclo completo e fiel à realidade da indústria de software** no papel de **Analista de QA / QA Engineer** dentro de um fluxo **Kanban**.

- **80% do foco — Engenharia e Garantia de Qualidade (QA):** *Shift-Left*, análise de riscos, critérios BDD (*Dado–Quando–Então*), sessões exploratórias (SBTM), triagem e ciclo de vida de defeitos, automação em camadas (Unitário, Componente, API/Contrato, Migração MySQL, Playwright E2E real, Android/Maestro), CI/CD gates, Go/No-Go e métricas de fluxo Kanban.
- **20% do foco — Desenvolvimento Leve Orientado a Testes (ATDD/TDD):** correções de hardening (`SEC-01`, `HARD-01`) e 3 pequenas funcionalidades de produto (`FEAT-01`, `FEAT-02`, `FEAT-03`) construídas **sempre após o QA garantir a qualidade pré-implementação** (especificação BDD + testes falhando na fase **RED** antes do código de produção).

### Mapa Rápido dos Artefatos do Processo

| Artefato | Localização | Para que serve |
| :--- | :--- | :--- |
| **Quadro Kanban** | GitHub Projects (`BodyUp — QA Kanban Board`) | Gestão visual do fluxo, limites de WIP, datas e métricas |
| **Diário de Dailys** | [`docs/qa/DAILY_LOG.md`](DAILY_LOG.md) | Registro diário das *Daily Kanban Meetings* (direita → esquerda) |
| **Template de Daily** | [`docs/qa/templates/DAILY_LOG_TEMPLATE.md`](templates/DAILY_LOG_TEMPLATE.md) | Bloco padrão para copiar a cada dia de trabalho |
| **Template de Plano de Testes** | [`docs/qa/templates/TEST_PLAN_TEMPLATE.md`](templates/TEST_PLAN_TEMPLATE.md) | Base para o Plano de Testes Master (`[QA-02]`) |
| **Template Exploratório SBTM** | [`docs/qa/templates/EXPLORATORY_CHARTER_TEMPLATE.md`](templates/EXPLORATORY_CHARTER_TEMPLATE.md) | Registro estruturado das sessões exploratórias (`[QA-04]`, `[QA-05]`) |
| **Template Go/No-Go** | [`docs/qa/templates/RELEASE_GONOGO_TEMPLATE.md`](templates/RELEASE_GONOGO_TEMPLATE.md) | Relatório final de qualidade, métricas Kanban e decisão de release (`[QA-13]`) |
| **Issue Forms** | `.github/ISSUE_TEMPLATE/` (`bug_report.yml`, `qa_task.yml`, `feature_light.yml`) | Abertura padronizada de bugs, tarefas de QA e features leves |
| **PR Template** | [`.github/pull_request_template.md`](../../.github/pull_request_template.md) | Checklist obrigatório de Shift-Left, TDD, riscos do BodyUp e parecer de QA |

---

## 2. Os Papéis do Kanban (e como usar cada "Chapéu")

No método Kanban profissional (David J. Anderson), papéis garantem que o **fluxo** não pare e a **qualidade** não seja negociada. Mesmo executando a simulação sozinho(a), você alternará conscientemente entre os chapéus abaixo:

| Papel | Sigla | Foco Principal | Quando você veste este chapéu no BodyUp |
| :--- | :---: | :--- | :--- |
| **QA Analyst / QA Engineer** | **QA** | Prevenir defeitos (*Shift-Left*), desenhar casos, explorar riscos, automatizar testes, validar correções e dar parecer de qualidade. | **Seu papel principal.** Atua em `Refinement`, `In QA`, `Bug / Rework` (retestes), automação e `Ready for Release`. |
| **Service Delivery Manager** | **SDM** | Proteger o **fluxo contínuo**, fazer cumprir limites de WIP, destravar impedimentos, facilitar Dailys e analisar métricas (*Cycle Time*, *Lead Time*, *Throughput*). | **10–15 min no início do dia** (Daily Kanban) e no fechamento de fase (Retrospectiva / métricas). |
| **Service Request Manager / PO** | **PO** | Priorizar o Backlog por valor de negócio, aprovar regras do produto (com base no `README.md`), definir Classes de Serviço e decidir prioridades na *Bug Triage*. | No **Replenishment** (puxar próxima fase do `Backlog`) e na **Bug Triage** (decidir o que corrige agora vs. depois). |
| **Software Engineer** | **DEV** | Implementar hardening (`SEC-01`, `HARD-01`), correções de bugs e features leves (`FEAT-01..03`) seguindo o ciclo **Red → Green → Refactor**. | Apenas na coluna **`In Dev`** e em correções de **`Bug / Rework`**. |
| **Tech Lead / Reviewer** | **REV** | Revisar Pull Requests com olhar crítico (segurança, legibilidade, aderência aos testes, CI verde). | Antes de aprovar um PR e movê-lo de `In Dev` para `Ready for QA` (via *self-review* rigoroso usando o PR template). |
| **Release Manager** | **REL** | Conduzir a decisão formal de **Go/No-Go**, validar artefato Android (`versionCode 8`, assinatura) e publicar release notes `v1.3.0`. | Na coluna **`Ready for Release`** durante a Fase 4 (`[QA-10]` e `[QA-13]`). |

### Matriz RACI por Etapa do Fluxo

| Atividade | QA | SDM | PO | DEV | REV | REL |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: |
| Priorizar Backlog e Classe de Serviço (*Replenishment*) | C | C | **A/R** | I | I | I |
| Escrever critérios BDD, riscos e plano pré-implementação (`Refinement`) | **A/R** | I | C | C | I | I |
| Conduzir Daily Kanban Meeting e monitorar WIP / Bloqueios | C | **A/R** | I | C | I | I |
| Escrever testes RED + implementar código mínimo GREEN (`In Dev`) | C | I | I | **R** | **A** | I |
| Executar testes exploratórios, automação e parecer no PR (`In QA`) | **A/R** | I | I | C | I | I |
| Triagem de Defeitos (*Bug Triage*: Severidade × Prioridade) | **R** | C | **A** | C | I | I |
| Aprovação de Release `v1.3.0` (*Go/No-Go*) | **R** | C | C | I | I | **A** |

*(R = Responsável pela execução | A = Aprovador final | C = Consultado | I = Informado)*

---

## 3. Arquitetura do Board no GitHub Projects

### 3.1 Fluxo Visual e Colunas

```mermaid
flowchart LR
    B["1. Backlog\n(Sem WIP)"] --> R["2. Refinement (Shift-Left)\nWIP <= 3"]
    R --> RD["3. Ready\nWIP <= 5"]
    RD --> DEV["4. In Dev (ATDD/TDD)\nWIP <= 2"]
    RD -.->|"Cards 100% QA"| RQA
    DEV --> RQA["5. Ready for QA\nWIP <= 3"]
    RQA --> QA["6. In QA\nWIP <= 2"]
    QA -->|"Defeito encontrado"| BUG["7. Bug / Rework\nWIP <= 2"]
    BUG -->|"Fix + Regressão"| RQA
    QA -->|"Aprovado c/ evidência"| REL["8. Ready for Release\nWIP <= 3"]
    REL --> DONE["9. Done\nEm main / Validado"]
```

### 3.2 Políticas Explícitas (Limites de WIP, DoR, Pull Policies e DoD)

> **Regra de ouro do Kanban:** Limite de WIP **não é sugestão**. Se `In QA` já está em `2/2`, você **não puxa** um terceiro card de `Ready for QA` — primeiro termina ou desbloqueia um dos dois em andamento (*Stop Starting, Start Finishing*).

| Coluna (`Status`) | WIP Max | Entrada (*Pull Policy* / DoR) | Saída (*Exit Criteria*) |
| :--- | :---: | :--- | :--- |
| **`Backlog`** | — | Issue aberta via template com contexto mínimo do BodyUp. | Selecionada pelo PO no *Replenishment*. |
| **`Refinement (Shift-Left)`** | **3** | Card priorizado para análise de *Three Amigos* (PO + QA + Dev). | **DoR cumprido:** escopo fechado, riscos mapeados, **BDD (Dado–Quando–Então)** e estratégia de testes pré-implementação escritos; campos do Project preenchidos. |
| **`Ready`** | **5** | 100% do DoR validado; sem bloqueios (`Blocked = No`). | Puxado para `In Dev` (se altera código de produção) ou para `Ready for QA` / `In QA` (se é tarefa pura de QA). |
| **`In Dev`** | **2** | Branch criada (`feat/`, `fix/`, `qa/`), **`Start Date` preenchida**, especificações Shift-Left prontas. | **Ciclo TDD concluído (RED → GREEN → REFACTOR)**, suíte local verde, PR aberto com `pull_request_template.md`, CI verde e *self-review* (REV) aprovado. |
| **`Ready for QA`** | **3** | PR revisado e com CI verde (ou card puro de QA aguardando puxada). | QA puxa para `In QA` respeitando WIP ≤ 2 e prioridade da *Class of Service*. |
| **`In QA`** | **2** | Ambiente/massa sintética preparada; **`Start Date` preenchida** (para cards que pularam `In Dev`). | Todos os critérios BDD verificados, testes automatizados/exploratórios executados, evidências anexadas na issue/PR e **0 bugs P0/P1 abertos**. |
| **`Bug / Rework`** | **2** | Defeito confirmado em `In QA` ou PR reprovado; issue de Bug aberta com `bug_report.yml` e linkada. | Correção implementada + **teste de regressão automatizado** provando que o bug não volta; retorna para `Ready for QA` para **Confirmation Testing**. |
| **`Ready for Release`** | **3** | Parecer de QA **Aprovado** no PR/issue com todas as evidências anexadas. | Merge na `main` verde (ou checklist **Go/No-Go** aprovado para itens de release `v1.3.0`). |
| **`Done`** | — | **DoD completo:** merge na `main` / artefato validado, **`Done Date` preenchida**, issue fechada com resumo final de evidências. | Contabilizado nas métricas de *Throughput*, *Cycle Time* e *Lead Time*. |

### 3.3 Classes de Serviço (*Classes of Service*)

| Classe | Política no Board | Exemplo no BodyUp |
| :--- | :--- | :--- |
| **`Expedite (P0)`** | **Máximo 1 item ativo no board inteiro.** Fura fila; pausa trabalho `Standard` até ser mitigado. | `[SEC-01]` CORS amplo com credentials; `[QA-06]` risco de perda de dados em migração MySQL; perda de treinos no upgrade Android. |
| **`Fixed Date`** | Possui data-alvo de entrega; sobe prioridade se o prazo ameaçar estourar. | `[QA-10]` Validação de upgrade APK `7 → 8`; `[QA-13]` Go/No-Go `v1.3.0`. |
| **`Standard`** | Fluxo normal em ordem de prioridade (`P1 → P2 → P3`) respeitando WIP. | Maioria dos cards de automação, exploratório e features leves (`FEAT-01..03`). |
| **`Intangible`** | Trabalho preventivo que evita dívida técnica virar `Expedite` no futuro (~15% do tempo). | `[QA-12]` Upload de relatórios na CI e endurecimento do workflow `qa.yml`. |

### 3.4 Checklist Rápido na UI do GitHub Projects (3 minutos — fazer no Dia 1)

O GitHub Project **`BodyUp — QA Kanban Board`** já foi criado com as 9 colunas, os 10 campos customizados, labels, milestones e as 18 issues populadas. Como a API pública do GitHub não cria layouts de Views nem ativa Workflows internos, finalize estes 5 cliques na interface web:

1. **Abrir o projeto:** acesse a aba **Projects** no repositório `AllissonChervenski/body-up-app` e clique em **`BodyUp — QA Kanban Board`**.
2. **View 1 (`Kanban Board`):** clique no menu da View 1 → mude o layout de *Table* para **Board** → renomeie para `Kanban Board` → em *Fields*, habilite visualização nos cards para: `Priority`, `Class of Service`, `Work Type`, `QA Layer` e `Blocked` → clique em **Save changes**.
   - *(Opcional mas recomendado)* Clique nos `...` de cada coluna no Board e defina o **Column limit** (WIP Limit): `Refinement (Shift-Left): 3`, `Ready: 5`, `In Dev: 2`, `Ready for QA: 3`, `In QA: 2`, `Bug / Rework: 2`, `Ready for Release: 3`.
3. **View 2 (`Backlog & Refinement`):** clique em `+ New view` → layout **Table** → filtro `status:Backlog,"Refinement (Shift-Left)",Ready` → ordene por `Priority` → salve.
4. **View 3 (`Bug Triage & Blocked`):** clique em `+ New view` → layout **Table** → filtro `work-type:"QA - Bug / Defect"` (ou crie outra rápida para `blocked:"Yes - Env/Infra","Yes - Dependency","Yes - Spec/PO"`) → salve.
5. **View 4 (`Release v1.3.0 Timeline`):** clique em `+ New view` → layout **Roadmap** → configure campos de data `Start Date` e `Done Date` → agrupe por `Milestone` → salve.
6. **Workflows automáticos:** clique em `...` (canto superior direito do Project) → **Workflows**:
   - Ative **Item closed** → mover automaticamente para `Done`.
   - Ative **Auto-add to project** → filtro `repo:AllissonChervenski/body-up-app is:issue` (para que todo novo Bug Report que você abrir entre automaticamente no board!).

---

## 4. Ciclo de Desenvolvimento Orientado a Testes (QA Shift-Left + ATDD/TDD)

> **Princípio inegociável deste processo:** Nenhuma alteração de código de produção (`SEC-01`, `HARD-01`, `FEAT-01`, `FEAT-02`, `FEAT-03` ou correções de bugs) pode ser implementada "no escuro". **O QA garante a qualidade ANTES da implementação.**

```mermaid
flowchart TD
    S1["1. Shift-Left (Refinement)\nQA + PO definem BDD (Dado-Quando-Então),\nlimites, negativos e riscos"] --> S2["2. Portão DoR -> Ready\nSem BDD + Plano de Teste = BLOQUEADO"]
    S2 --> S3["3. Fase RED (In Dev)\nEscrever testes automatizados PRIMEIRO\ne confirmar que falham pelo motivo certo"]
    S3 --> S4["4. Fase GREEN (In Dev)\nImplementar o mínimo de código\npara os novos testes + regressão passarem"]
    S4 --> S5["5. Fase REFACTOR + PR\nRefatorar, rodar lint/build/suítes,\nabrir PR com evidências -> Ready for QA"]
    S5 --> S6["6. Validação Independente (In QA)\nTeste exploratório, bordas reais, API/UI,\nevidências -> Aprovado ou Bug/Rework"]
```

### Checklist Prático do Ciclo Pré-Implementação (usar em toda Feature Light e Hardening)

1. **Na coluna `Refinement (Shift-Left)` (Chapéu QA + PO):**
   - Ler o código relacionado antes de especificar (ex.: `backend/app/schemas.py`, `backend/app/routers/workout.py`, `frontend/src/data/workoutStore.js`).
   - Escrever na issue pelo menos **3 cenários BDD (`Dado–Quando–Então`)**: caminho feliz, valor-limite e cenário negativo/erro.
   - Listar explicitamente o impacto em **dados legados** (sem `warmup`/`drops`/`groups`), **MySQL vs. SQLite** e **Android offline (`WorkoutStorage`)**.
   - Só mover para `Ready` quando o checklist `[Shift-Left / DoR]` estiver 100% marcado.
2. **Na coluna `In Dev` — Fase RED (Chapéu QA Engineer / Dev):**
   - Criar a branch a partir da `main` (ex.: `feat/health-endpoint`, `fix/cors-hardening`).
   - **Commit 1 (RED):** escrever primeiro os testes automatizados (Pytest / Node / Vitest / Playwright) que codificam os critérios BDD. Rodar os testes e **confirmar a falha esperada** (ex.: `404 Not Found` para `GET /health` ou `200` onde deveria retornar `422`).
3. **Na coluna `In Dev` — Fases GREEN e REFACTOR (Chapéu Dev):**
   - **Commit 2 (GREEN):** implementar a solução limpa e enxuta até toda a suíte passar (`pytest -v`, `npm test`, `npm run test:ui`, `npm run lint`, `npm run build`).
   - **Commit 3 (REFACTOR, se necessário):** melhorar clareza sem alterar comportamento, mantendo 100% dos testes verdes.
   - Abrir Pull Request preenchendo `.github/pull_request_template.md` com as evidências e mover o card para `Ready for QA`.
4. **Na coluna `In QA` (Chapéu QA Analyst / QA Engineer):**
   - Trocar conscientemente do chapéu Dev para o chapéu **QA cético**: testar cenários que *não* foram pensados no desenvolvimento (strings vazias, acentos, viewport mobile, reload no meio do fluxo, dados legados).
   - Se encontrar defeito: abrir issue com `bug_report.yml`, registrar parecer **Reprovado** no PR e mover o card para `Bug / Rework`.
   - Se tudo passar: registrar parecer **Aprovado** com evidências no PR e mover para `Ready for Release`.

---

## 5. Manual das Cadências (Rotina Real da Indústria)

### 5.1 Daily Kanban Meeting (10 a 15 minutos — TODO dia de trabalho)

Diferente do Scrum tradicional ("o que fiz ontem / o que farei hoje"), a **Daily do Kanban** olha para o **trabalho no quadro**, não para pessoas, sempre caminhando **da DIREITA para a ESQUERDA**:

```
Ready for Release  →  Bug / Rework  →  In QA  →  Ready for QA  →  In Dev  →  Ready
```

#### Passo a passo da sua Daily (10–15 min)
1. **Abra o GitHub Project (`Kanban Board`) e o [`docs/qa/DAILY_LOG.md`](DAILY_LOG.md).**
2. **Copie o bloco do [`DAILY_LOG_TEMPLATE.md`](templates/DAILY_LOG_TEMPLATE.md)** para o `DAILY_LOG.md`.
3. **Preencha a tabela de WIP** contando quantos cards estão em cada coluna. Se alguma coluna estiver acima do limite, pare tudo e defina como drená-la hoje.
4. **Caminhe da direita para a esquerda respondendo às 5 perguntas de fluxo:**
   - Existe algum item **`Expedite (P0)`**? *(Se sim, ele tem prioridade absoluta.)*
   - Existe algum item com **`Blocked != No`**? *(Qual ação concreta destrava hoje?)*
   - Existe algum card **envelhecendo (*Aging WIP*)** há mais de 2 dias úteis na mesma coluna ativa (`In Dev`, `In QA`, `Bug / Rework`)? *(Fatiar, investigar ou pedir decisão de PO.)*
   - O que está mais perto de **`Done`** (`Ready for Release`, `Bug / Rework`, `In QA`) que consigo fechar hoje antes de puxar trabalho novo?
   - Existe algum handoff pendente (ex.: PR verde parado em `Ready for QA` esperando execução)?
5. **Defina 1 a 2 metas objetivas de movimentação no board** e comece a trabalhar.
6. **Ao fim do dia (2 min):** atualize o status dos cards, preencha `Start Date` / `Done Date` no GitHub Project e feche o bloco do dia no `DAILY_LOG.md`.

#### Exemplo Real de Daily Preenchida no BodyUp

> **Dia 06 — Fase 2 (Exemplo de referência)**
> - **WIP:** `Ready for Release (0/3)`, `Bug / Rework (1/2: #19)`, `In QA (1/2: #6 SEC-01)`, `Ready for QA (1/3: #8 HARD-01)`, `In Dev (0/2)`, `Ready (2/5)`.
> - **Walk the Board (Direita → Esquerda):**
>   - `Bug / Rework`: `#19` (*[BUG] Queda incompleta de dropset salva NaN no totalExerciseLoad*, aberto na SBTM `#4`). **Prioridade 1 hoje:** escrever teste de regressão RED em `trainingStats.test.js`, corrigir e mover para `Ready for QA`.
>   - `In QA`: `#6 [SEC-01]` (CORS restrito via `CORS_ORIGINS`, classe **`Expedite P0`**). **Prioridade absoluta antes do `#19`:** validar headers `Access-Control-Allow-Origin` com origem autorizada e origem maliciosa, anexar evidência no PR e mover para `Ready for Release` → `Done`.
>   - `Ready for QA`: `#8 [HARD-01]` está aguardando; **NÃO puxar ainda** até fechar `#6` para manter `In QA` dentro do WIP (≤ 2).
> - **Bloqueios:** Nenhum (`Blocked = No`).
> - **Meta do dia:** Fechar `#6` em `Done` (preencher `Done Date`) + mover `#19` para `Ready for QA` com teste de regressão automatizado.

---

### 5.2 Replenishment & Three Amigos (No início de cada Fase ou 1x/semana — 30 min)

Execute esta cadência sempre que `Ready` cair para **≤ 1 card**:
1. Vista o chapéu **PO** e abra a View `Backlog & Refinement`.
2. Selecione 3–4 cards prioritários da fase atual e mova de `Backlog` → `Refinement (Shift-Left)` (respeitando WIP ≤ 3).
3. Vista os chapéus **QA + PO + Dev (Three Amigos)** para cada card em `Refinement`:
   - Revise os arquivos reais do BodyUp afetados.
   - Escreva/valide critérios **Dado–Quando–Então**, tabela de decisão / valores-limite e estratégia de testes pré-implementação (RED).
   - Confirme `Priority`, `Class of Service`, `QA Layer` e `Estimate`.
4. Mova os cards com **DoR 100% cumprido** para `Ready`.

---

### 5.3 Bug Triage & Ciclo de Vida de Defeitos (2x/semana ou ao encontrar bugs — 15 min)

Quando encontrar um bug em qualquer teste (exploratório, API, E2E ou regressão):
1. **Abra uma issue usando `Bug Report (QA)`** (`.github/ISSUE_TEMPLATE/bug_report.yml`) com dados sintéticos, passos, esperado vs. observado e evidência.
2. **Classifique Severidade × Prioridade** (matriz aplicada ao BodyUp):

| Severidade \ Prioridade | **P0 — `Expedite`** | **P1 — `Standard` (Corrigir na Release)** | **P2/P3 — `Standard` (Backlog)** |
| :--- | :--- | :--- | :--- |
| **Blocker** (perda de treino, corrupção DB/APK, crash total) | Sempre `Expedite` — para fila | — | — |
| **Critical** (falha de segurança CORS, cálculo principal errado sem contorno) | Se exposto em produção | Corrigir antes do Go/No-Go | — |
| **Major** (ficha exportada com erro, filtro quebrado com contorno) | — | Corrigir no ciclo atual | Se baixa frequência |
| **Minor** (alinhamento mobile, typo, contraste leve) | — | Se atrapalha fluxo principal | Backlog / oportunidade |

3. **Ciclo de Vida do Defeito no Board:**
   - Bug confirmado → entra em `Bug / Rework` (ou `Ready` se P2/P3) vinculado à issue de origem.
   - Dev cria teste automatizado **RED** reproduzindo exatamente o bug → corrige (**GREEN**) → abre PR com `Closes #<bug>` → move para `Ready for QA`.
   - QA executa **Confirmation Testing** (reproduz os passos originais e prova que foi corrigido) + **Regressão** da área afetada em `In QA`.
   - Passou? Move para `Ready for Release` → `Done`! Falhou? Reabre (registra reabertura para métrica!) e devolve para `Bug / Rework`.

---

### 5.4 Go/No-Go Review & Service Delivery Review (Fim da Fase 4 — 45 min)

Ao concluir os cards das Fases 1 a 4:
1. Preencha o [`RELEASE_GONOGO_TEMPLATE.md`](templates/RELEASE_GONOGO_TEMPLATE.md) como `docs/qa/RELEASE_GONOGO_v1.3.0.md`.
2. Calcule suas **métricas reais** usando as colunas `Start Date` e `Done Date` do GitHub Project:
   - **Lead Time** = `Done Date - Data de criação da issue` (tempo total desde o pedido até a entrega).
   - **Cycle Time** = `Done Date - Start Date` (tempo efetivo de trabalho após puxado).
   - **Throughput** = quantidade de cards levados a `Done` por semana / fase.
   - **Taxa de Reabertura de Bugs** = `Bugs devolvidos de In QA para Bug/Rework ÷ Total de bugs`.
   - **Aderência Shift-Left / TDD** = `% de features/fixes com BDD + fase RED comprovada antes do código`.
3. Registre ao menos **2 ações concretas de melhoria (Kaizen)** para o próximo ciclo (`v1.4.0`).

---

## 6. Playbook Passo a Passo — Do Dia 1 até a Release `v1.3.0`

### Convenção de Git & Branches para a Simulação

- **Branches:**
  - `qa/qa-02-test-plan`, `qa/qa-08-e2e-real-api` (tarefas de documentação/automação QA)
  - `fix/sec-01-cors-hardening`, `fix/bug-19-dropset-nan` (hardening e correções de bug)
  - `feat/feat-01-health-endpoint`, `feat/feat-02-history-filter`, `feat/feat-03-json-backup` (features leves)
- **Commits convencionais (deixando o ciclo TDD visível no histórico!):**
  - `test(api): add failing tests for GET /health contract (RED)`
  - `feat(api): implement GET /health with db check and version (GREEN)`
  - `refactor(api): extract health check helper`
  - `docs(qa): add master test plan and risk matrix for v1.3.0`
- **Pull Requests:** sempre abra PR da branch para `main` usando o template `.github/pull_request_template.md`, aguarde a CI `.github/workflows/qa.yml` ficar verde e registre o parecer de QA antes do merge.

---

### Fase 1 — Discovery, Shift-Left & Baseline QA *(Já iniciada em `Ready` no Dia 0!)*

> **Objetivo da Fase:** Conhecer profundamente o BodyUp, diagnosticar a saúde real das suítes existentes, estruturar o Plano de Testes Master, escrever critérios BDD e realizar testes exploratórios profissionais (SBTM) que provavelmente revelarão bugs reais para você triar!

| Card | Caminho no Board | O que fazer na prática | Comandos / Arquivos-chave | Evidência para `Done` |
| :--- | :--- | :--- | :--- | :--- |
| **`[QA-01]`** Baseline do ambiente e diagnóstico de saúde | `Ready` → `In QA` → `Done` | Subir backend (SQLite/MySQL) e frontend; rodar **todas** as suítes já presentes no repo; documentar o que passa, o que falha, o que está mockado e lacunas reais. | `cd backend && pytest -v`<br>`cd frontend && npm test && npm run test:ui && npm run lint && npm run build && npm run test:e2e` | Comentário estruturado na issue com tabela de resultados reais + lista de lacunas encontradas. |
| **`[QA-02]`** Plano de Testes Master e Matriz de Riscos | `Ready` → `In QA` → `Ready for Release` → `Done` | Copiar `docs/qa/templates/TEST_PLAN_TEMPLATE.md` para `docs/qa/TEST_PLAN_v1.3.0.md`, revisar riscos com base nos achados do `[QA-01]`, `README.md` e `ROTEIRO_QA.md`. | `docs/qa/TEST_PLAN_v1.3.0.md`<br>`ROTEIRO_QA.md` | PR mergeado com `TEST_PLAN_v1.3.0.md` aprovado. |
| **`[QA-03]`** Critérios BDD e Tabela de Decisão (Core) | `Ready` → `In QA` → `Ready for Release` → `Done` | Escrever critérios *Dado–Quando–Então* e tabela de decisão completa cruzando **Aquecimento × Dropset × Carga Assistida Negativa** e ciclo **Salvar/Importar Ficha** (incluindo oráculo `790 kg` / `290 kg` quedas). | `frontend/src/data/trainingStats.js`<br>`docs/qa/BDD_CORE_RULES.md` | Documento BDD versionado + identificação explícita de casos ainda sem teste automatizado. |
| **`[QA-04]`** Sessão Exploratória SBTM — Registro Mobile | `Ready` → `In QA` → `Done` | Executar sessão focada de 45 min em viewport mobile (`390×844`): registro de treino, aquecimento, dropset, rascunho + reload, cronômetro (`+30s`/pausa/pular). **Abrir Bug Reports reais** para cada defeito encontrado! | `docs/qa/templates/EXPLORATORY_CHARTER_TEMPLATE.md` → `docs/qa/sessions/SBTM-01-registro-mobile.md` | Charter preenchido + debriefing + eventuais issues `[BUG]` abertas e triadas. |
| **`[QA-05]`** Sessão Exploratória SBTM — Evolução & Comparação | `Ready` → `In QA` → `Done` | Sessão de 45 min na aba **Evolução**: janelas de 7–365 dias e personalizada, destaque **Hoje**, dispersão de metodologias (cores estáveis ao arquivar), comparação de metodologias com base zero, metas e tabelas em tela estreita. | `docs/qa/sessions/SBTM-02-evolucao.md`<br>`frontend/src/components/evolution.jsx` | Charter preenchido + evidências + eventuais bugs abertos. |

> **Checkpoint de Cadência ao fim da Fase 1:** Faça um **Replenishment & Three Amigos** (30 min) para puxar os cards da Fase 2 de `Backlog` → `Refinement (Shift-Left)` → `Ready`!

---

### Fase 2 — Hardening P0/P1 & Automação em Camadas

> **Objetivo da Fase:** Mitigar riscos P0 (segurança CORS e migração MySQL), endurecer o contrato da API seguindo **ATDD/TDD pré-implementação** e construir automação sólida na pirâmide de testes (Unitário, Componente, API, Playwright contra API real).

| Card | Tipo & Fluxo | O que fazer na prática | Arquivos / Comandos | Evidência para `Done` |
| :--- | :--- | :--- | :--- | :--- |
| **`[SEC-01]`** Restringir CORS inseguro (**`Expedite P0`**) | **Dev-Light + QA:** `Refinement` → `Ready` → `In Dev` (RED→GREEN) → `Ready for QA` → `In QA` → `Ready for Release` → `Done` | **Shift-Left:** definir BDD para origens permitidas vs. bloqueadas via `CORS_ORIGINS` (remover `"*"` com `allow_credentials=True`). **RED:** teste Pytest validando headers CORS. **GREEN:** ajustar `backend/app/main.py`. | `backend/app/main.py`<br>`backend/tests/test_security_cors.py` | PR com commits RED→GREEN, `pytest -v` verde e parecer de QA aprovado. |
| **`[QA-06]`** Ensaio Migração MySQL + Backup/Restore (**`Expedite P0`**) | **QA DB:** `Refinement` → `Ready` → `In QA` → `Done` | Subir MySQL 8.0 descartável, popular esquema legado (sem `warmup`, `drops`, `groups`, `methodology`), fazer `mysqldump` backup, rodar `upgrade_workouts` **2 vezes** (idempotência), conferir contagens e `Numeric(18,3)`, e ensaiar restauração do backup. | `backend/app/migrate.py`<br>`backend/tests/test_migrate.py`<br>`TEST_MYSQL_URL=... pytest -v` | Relatório com comandos de backup/restore, saída `pytest` em MySQL 8.0 e conferência de precisão decimal. |
| **`[HARD-01]`** Endurecer validações Pydantic (`schemas.py`) | **Dev-Light + QA:** `Refinement` → `Ready` → `In Dev` (RED→GREEN) → `Ready for QA` → `In QA` → `Ready for Release` → `Done` | **Shift-Left:** tabela de partição/valor-limite (`rep <= 0`, `date` inválida, `athlete`/`workoutName` vazios ou só espaços, `effort` fora de `0..10`, queda incompleta). **RED:** testes negativos esperando `422`. **GREEN:** endurecer `backend/app/schemas.py`. | `backend/app/schemas.py`<br>`backend/tests/test_workouts.py` | Testes de fronteira e negativos verdes no Pytest + compatibilidade confirmada com o frontend. |
| **`[QA-07]`** Expandir testes unitários e oráculo `790 kg` | **QA Automation:** `Refinement` → `Ready` → `In QA` (ou `In Dev` → `In QA`) → `Ready for Release` → `Done` | Automatizar os casos faltantes mapeados no `[QA-03]`: tabela completa Aquecimento × Dropset × Carga Assistida Negativa × Arredondamento × Dados Legados em `trainingStats.test.js` e sincronizar o mesmo oráculo no backend. | `frontend/tests/trainingStats.test.js`<br>`backend/tests/test_workouts.py` | `npm test` + `pytest -v` verdes cobrindo 100% da tabela de decisão. |
| **`[QA-08]`** E2E Playwright contra **API real** (sem mocks) | **QA Automation:** `Refinement` → `Ready` → `In QA` → `Ready for Release` → `Done` | Hoje `frontend/e2e/bodyup.spec.js` usa `page.route` simulado. Criar nova spec E2E rodando contra FastAPI real (banco descartável) validando a jornada: criar treino com aquecimento + dropset → recarregar → salvar como ficha → iniciar treino pela ficha (campos vazios + estrutura preservada) → verificar volume na Evolução. | `frontend/e2e/real-api-journey.spec.js`<br>`frontend/playwright.config.js` | Execução real Playwright verde + trace/relatório anexado ao PR. |
| **`[QA-09]`** Testes de Componente (Vitest) + Acessibilidade | **QA Automation:** `Refinement` → `Ready` → `In QA` → `Ready for Release` → `Done` | Cobrir confirmações destrutivas (reduzir séries planejadas removendo dropset/aquecimento, substituir ficha duplicada, descartar rascunho) e verificações de rótulos acessíveis (`getByRole`/`getByLabel`) e navegação por teclado. | `frontend/tests/components.test.jsx` | `npm run test:ui` verde + evidência dos novos casos. |

---

### Fase 3 — Evolução Funcional Leve (`v1.3.0`) com Ciclo Completo ATDD/TDD

> **Objetivo da Fase:** Vivenciar 3 ciclos ponta a ponta completos de entrega de produto onde **QA lidera a qualidade pré-implementação** (`Refinement (Shift-Left)` → BDD → Fase **RED** → Implementação leve **GREEN/REFACTOR** → PR → `In QA` Exploratório + Regressão → `Done`).

| Card | Proposta Funcional (Leve) | Pré-Implementação (Shift-Left + RED) | Implementação Leve (GREEN) | Validação `In QA` |
| :--- | :--- | :--- | :--- | :--- |
| **`[FEAT-01]`** Endpoint `GET /health` | Retorna `{ status: "ok", database: "ok", version: "1.3.0" }` (ou `503` se DB indisponível). Base para Smoke Test na CI e *Shift-Right*. | QA define contrato JSON (`200` saudável / `503` DB down) → escreve testes Pytest **RED** primeiro. | Adicionar rota leve em `backend/app/main.py` com query `SELECT 1`. | Testar `200` normal, simular falha de banco (`503`) e validar smoke check. |
| **`[FEAT-02]`** Filtro de Histórico por atleta e busca por nome | Query params opcionais `GET /workouts?athlete=...&q=...` (retrocompatível com paginação) + filtro rápido na aba Histórico (Web e Android offline em `workoutStore.js`). | QA define BDD (case-insensitive, espaços, acentos, paginação resetando para página 1, combinação sem resultados) → testes **RED** em Pytest + Vitest/Playwright. | Atualizar `backend/app/routers/workout.py`, `frontend/src/data/workoutStore.js` e UI de histórico. | Testar Web (API real) + modo offline (`workoutStore.test.jsx`) + regressão de paginação/edição. |
| **`[FEAT-03]`** Exportação de Backup JSON (Treinos + Fichas) | Botão/ação para exportar snapshot JSON estruturado (`schemaVersion`, `exportedAt`, `workouts`, `library`) mitigando o risco P0 de perda/portabilidade de dados. | QA define contrato do JSON, integridade (nenhum treino/queda/ficha perdido, dados legados intactos) → testes **RED** unitário/componente/E2E. | Implementar serialização de backup em `frontend/src/data/workoutStore.js` e botão na UI (Meus Treinos / Histórico). | Validar arquivo gerado, conferir contagem de registros, testar em histórico vazio e populado com dropsets/aquecimentos. |

---

### Fase 4 — Release Candidate `v1.3.0`, Android Upgrade, Performance & Go/No-Go

> **Objetivo da Fase:** Conduzir os rituais finais de QA Engineer e Release Manager para decidir objetivamente se a versão `v1.3.0` (`versionCode 8`) está pronta para distribuição.

| Card | O que fazer na prática | Comandos / Artefatos | Evidência para `Done` |
| :--- | :--- | :--- | :--- |
| **`[QA-10]`** Upgrade Android APK (`code 7 → 8`) & Maestro (`Fixed Date`, `P0`) | Incrementar versão para `1.3.0` / `versionCode 8` em `frontend/android/app/build.gradle`; gerar APK com mesma assinatura (`npm run android:apk`); instalar por cima da `1.2.1` (`code 7`) com massa de treinos/fichas/rascunho; rodar `upgrade_and_offline.yaml` (Maestro) e conferir preservação total offline. | `npm run android:apk`<br>`adb install -r ...`<br>`frontend/e2e/android/upgrade_and_offline.yaml` | Evidência de `versionCode`, pacote `br.com.bodyup.diario`, hash/assinatura e execução Maestro passando. |
| **`[QA-11]`** Teste de Desempenho com Histórico Longo (`P2`) | Gerar script de massa sintética (500 treinos / 5.000 séries) em banco descartável; medir latência de `GET /workouts` e tempo de renderização/filtros na aba **Evolução**; documentar baseline (p50/p95) antes de definir threshold na CI. | Script sintético em `docs/qa/perf/` (não poluir dados reais) | Relatório com ambiente, volume da massa e tempos medidos anexado na issue. |
| **`[QA-12]`** Endurecer CI/CD (`.github/workflows/qa.yml`) (`Intangible`) | Adicionar upload de artefatos de relatório (`actions/upload-artifact` para Playwright report/trace e relatório JUnit do Pytest), smoke check usando `GET /health` e documentar regras recomendadas de Branch Protection na `main`. | `.github/workflows/qa.yml` | PR com CI verde exibindo os artefatos publicados no GitHub Actions. |
| **`[QA-13]`** Relatório Final Go/No-Go `v1.3.0` & Retrospectiva Kanban (`Fixed Date`) | Consolidar cobertura de riscos, balanço de bugs, todas as suítes, calcular métricas reais do Kanban (*Lead Time*, *Cycle Time*, *Throughput*, *Reopen Rate*, *Shift-Left Adherence*), emitir parecer **GO / NO-GO** e escrever Release Notes `v1.3.0`. | `docs/qa/RELEASE_GONOGO_v1.3.0.md` (a partir de `templates/RELEASE_GONOGO_TEMPLATE.md`) | Relatório mergeado, parecer formal registrado e board com todas as issues encerradas em `Done`! |

---

## 7. Transformando a Simulação em Portfólio Real de QA

Ao concluir o projeto até o card `[QA-13]`, você terá evidências verificáveis e de nível sênior/pleno no próprio repositório GitHub:
- **Processo real operando:** GitHub Project Kanban com colunas, limites de WIP, Classes de Serviço, histórico de issues/PRs e `DAILY_LOG.md`.
- **Engenharia de Qualidade comprovada:** `TEST_PLAN_v1.3.0.md`, especificação BDD pré-implementação, histórico Git com commits **RED → GREEN → REFACTOR**, sessões exploratórias SBTM com bugs reais triados e corrigidos.
- **Automação full-stack:** Pytest (SQLite + MySQL 8.0), Node unit tests, Vitest + Testing Library, Playwright E2E com API real, JUnit Android + Maestro e CI no GitHub Actions.
- **Governança de Release:** `RELEASE_GONOGO_v1.3.0.md` com métricas reais de Kanban e QA.
