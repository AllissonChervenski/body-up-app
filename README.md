# BodyUp - Workout Tracker 🏋️‍♂️

> Uma aplicação Full Stack para gerenciamento e monitoramento de treinos de musculação, focado em progressão de carga e volume de treino.

![Status do Projeto](https://img.shields.io/badge/Status-Em_Desenvolvimento-yellow)
![License](https://img.shields.io/badge/License-MIT-blue)

## 📋 Sobre o Projeto

O **BodyUp** é um diário de musculação para registrar treinos, reutilizar fichas e acompanhar a evolução de carga e volume. Na web, os dados ficam na API. No Android, o app funciona offline e guarda treinos, rascunhos e fichas no aparelho.

## 🚀 Tecnologias Utilizadas

### Frontend
- **React.js** (Vite)
- **Tailwind CSS** (Estilização e Responsividade)
- **Lucide React** (Ícones)
- **Fetch API** (Integração com Backend)
- **Capacitor** (Aplicativo Android e armazenamento local)

### Backend
- **Python 3.10+**
- **FastAPI** (API REST performática)
- **SQLAlchemy** (ORM)
- **Pydantic** (Validação de Dados e Schemas)
- **MySQL** (Banco de Dados Relacional)

---

## ✨ Funcionalidades Principais

### Registro e histórico

- Comece um treino do zero, importe uma ficha ou repita o último treino. O rascunho é guardado durante o registro e pode ser retomado ou descartado.
- Informe data, atleta e nome, classifique o treino por metodologia e grupos musculares e busque ou cadastre exercícios. Adicione, repita ou remova séries. Cada série tem rótulos para **Série**, **Repetições** e **Carga (kg)**.
- Consulte o resumo do último treino e abra os detalhes dos exercícios e séries no histórico paginado. Use **Editar** ou **Excluir** para gerenciar treinos salvos.
- Marque séries como **Aquecimento** para mantê-las no histórico e na referência da sessão anterior. Elas ficam fora dos indicadores de séries de trabalho, repetições, volume e progressão. Ao concluir um aquecimento, o descanso sugerido é de **30 segundos**, com duração editável. As séries de trabalho usam a sugestão baseada no esforço e na comparação entre séries.
- Ative **Dropset** e use **Adicionar queda** para registrar várias etapas com cargas e repetições próprias. Um dropset de trabalho conta como uma série. O volume soma carga × repetições da etapa inicial e de todas as quedas. Por exemplo, `10 × 50 kg + 6 × 35 kg + 4 × 20 kg` corresponde a **1 série, 20 repetições e 790 kg de volume**, dos quais **290 kg** vêm das quedas.
- Consulte a sessão anterior do mesmo atleta, treino e exercício. Se não houver uma sessão com o mesmo nome de treino, a referência mostra o último registro daquele exercício para o atleta. As séries são alinhadas por tipo e ordem, e a referência mostra cargas e repetições, inclusive das quedas.
- Registre o esforço percebido e compare a série atual com a primeira ou a última série concluída do mesmo tipo na sessão. Use o guia percentual para ajustar a carga ou as repetições da próxima série. Inicie, pause ou retome o cronômetro, acrescente 30 segundos ou pule o descanso.

### Meus treinos

- Crie uma ficha do zero em **Nova ficha** ou encontre uma existente por atleta, nome, grupo muscular e metodologia. Na edição, reordene ou remova exercícios, ajuste as séries planejadas, arquive, desarquive ou exclua a ficha.
- Organize fichas por atleta, metodologia e grupos musculares. No histórico, abra qualquer treino salvo e selecione **Salvar como ficha**. Ao reutilizar o mesmo nome para o mesmo atleta, o app pede confirmação para substituir a ficha existente.
- Use **Iniciar treino com esta ficha** no editor ou **Importar ficha** no registro. A ficha preserva a ordem dos exercícios, os grupos, a metodologia, a posição dos aquecimentos e a quantidade de quedas por série. Ao iniciar um treino pela ficha, as cargas e repetições de todas as etapas começam vazias. Os valores registrados anteriormente aparecem na referência.
- No editor móvel, **Séries planejadas** fica abaixo do nome do exercício. Aumentar a quantidade adiciona séries comuns ao fim. Ao reduzir, o app pede confirmação se a mudança remover aquecimentos ou dropsets planejados.

### Gerenciar catálogo

Em **Meus treinos**, abra **Gerenciar catálogo** para buscar ou cadastrar exercícios, grupos musculares e metodologias. Cadastros próprios podem ser editados. Exercícios aceitam equipamento opcional e associação a grupos musculares. Exercícios e grupos próprios podem ser excluídos. Itens padrão e metodologias próprias podem ser ocultados e restaurados. Os treinos salvos continuam no histórico.

### Evolução

- A aba abre nos **últimos 7 dias** e oferece janelas de 30, 90, 180 e 365 dias ou um intervalo personalizado. Filtre por atleta, exercício, grupo muscular ou metodologia e compare com o período anterior de mesma duração.
- Os cartões e o gráfico de barras acompanham volume de carga, repetições, séries de trabalho, sessões e volume médio por sessão. As barras têm eixos rotulados, escalas e valores visíveis. Abra **Ver dados do gráfico** para consultar os números em tabela. Quando a data atual está representada, o gráfico destaca e rola até o dia ou intervalo de **Hoje**.
- A dispersão mostra uma bolinha por metodologia, com **volume de trabalho (kg)** no eixo X e **séries de trabalho** no eixo Y. A legenda permite selecionar uma metodologia. As cores seguem a ordem de cadastro, usando uma paleta inicial de 24 cores, e permanecem estáveis ao filtrar ou arquivar. Para cadastros antigos sem data de criação, a ordem é alfabética. Metodologias padrão têm cores reservadas e **Sem metodologia** usa cinza.
- **Séries de trabalho e dropsets** mostra quantidade de séries, séries com dropset, volume total e acréscimo das quedas em kg e em percentual sobre o volume das etapas iniciais. Agrupe por metodologia, exercício ou grupo muscular.
- **Comparar metodologias** mostra volume total, volume médio por sessão e número de sessões para o mesmo exercício ou grupo muscular. Inclui diferenças de total e média em kg e percentual quando houver base de comparação. A média considera sessões com séries de trabalho no exercício ou grupo. Escolha as duas metodologias dentro desse painel. Os demais filtros continuam valendo.
- **Análise por exercício:** ao selecionar um exercício, veja a maior carga no período e o recorde até a data final. Escolha uma quantidade de repetições para comparar a maior carga, ou uma carga para comparar o maior número de repetições. A tela mostra a diferença entre as melhores séries dos dois períodos e, quando há notas registradas, o esforço percebido de 0 a 10 nas séries comparáveis. A comparação usa a etapa inicial dos dropsets de trabalho.
- **Metas e progressão:** ao selecionar um atleta, defina a faixa de repetições e o incremento de carga por exercício. A sugestão de progressão usa o histórico de séries comparáveis e pode indicar manter a carga, tentar mais repetições ou testar um incremento.
- As tabelas têm valores centralizados, cabeçalhos curtos e rolagem horizontal em telas estreitas.

### Android

- A versão **1.3.0** (`versionCode` **9**) pode ser instalada por cima da versão anterior compatível. Abra o APK no aparelho e toque em **Atualizar** para preservar os dados locais.
- **Widgets e tela de bloqueio:** adicione os widgets **Body Up · Treino ativo (4×2)** ou **Body Up · Compacto (4×1)** na tela inicial para ajustar repetições, carga (com botão rápido de incremento `0,5` / `1` / `2,5` / `5 kg`), concluir séries e acompanhar o descanso. Durante um treino ativo, a notificação interativa mantém os controles na tela de bloqueio sem exigir desbloqueio, com contagem regressiva, avanço automático após o descanso e alerta sonoro/tátil ao concluir o intervalo.
- **Pós-treino e Story:** ao finalizar um treino, consulte os insights da sessão e compartilhe o card de resumo diretamente para o Instagram Stories ou salve na galeria.
- Para gerar futuras atualizações, mantenha o identificador `br.com.bodyup.diario` e a chave original, aumente o `versionCode` e execute `npm run android:apk` em `frontend`. O build verifica a assinatura antes de empacotar. [Instruções de geração e instalação do APK](frontend/README.md#aplicativo-android).


## Fluxos do BodyUp

```mermaid
flowchart TD
    A["Abrir BodyUp"] --> R["Registrar treino"]
    A --> H["Histórico"]
    A --> F["Meus treinos"]
    A --> E["Evolução"]

    R --> O["Começar do zero, continuar rascunho, repetir último treino ou importar ficha"]
    O --> S["Identificar e classificar o treino, buscar ou cadastrar exercícios"]
    S --> W["Registrar séries de trabalho, aquecimentos e quedas de dropset"]
    W --> I["Consultar referências, comparar séries, ajustar a próxima e controlar o descanso"]
    W --> V["Salvar treino"]
    I --> V
    W --> D["Retomar ou descartar o rascunho"]
    D -->|Retomar| O
    V --> H

    H --> J["Consultar último treino e abrir detalhes no histórico paginado"]
    J --> K["Editar ou excluir treino"]
    K -->|Editar| S
    J --> X["Salvar como ficha"]
    X --> F

    F --> T["Criar ficha ou buscar por atleta, nome, grupo e metodologia"]
    T --> P["Editar exercícios e séries planejadas, arquivar ou excluir"]
    P -->|Iniciar com a ficha| O
    F --> C["Gerenciar catálogo de exercícios, grupos e metodologias"]
    C --> S
    C --> P

    H --> E
    E --> B["Filtrar período, atleta, exercício, grupo e metodologia"]
    B --> G["Ver indicadores, barras e dispersão por metodologia"]
    B --> Q["Analisar dropsets e comparar metodologias"]
    B --> M["Consultar recordes, séries comparáveis, esforço, metas e progressão"]

    A -.-> L["Web usa a API. Android guarda os dados no aparelho"]
    L -.-> U["Atualizar o Android com APK da mesma assinatura e versão superior"]
```

---

## 📂 Estrutura do Projeto

O projeto é um Monorepo organizado da seguinte forma:

```bash
body-up-project/
├── backend/      # API em Python/FastAPI
├── frontend/     # Interface em React/Vite
└── README.md     # Documentação
```

## Qualidade de software

- O [roteiro técnico de QA aplicado ao BodyUp](ROTEIRO_QA.md) reúne conceitos, técnicas de desenho de casos, riscos P0/P1/P2 e comandos de laboratório para web, API e Android.
- O [guia do processo Kanban para Analista de QA / QA Engineer](docs/qa/GUIA_KANBAN_QA.md) detalha os papéis, colunas, limites de WIP, ciclo pré-implementação (Shift-Left + ATDD/TDD), cadências (incluindo Dailys em [DAILY_LOG.md](docs/qa/DAILY_LOG.md)) e o passo a passo completo conectado ao GitHub Projects.

## 🔧 Instalação e Execução

Siga os passos abaixo para configurar o ambiente de desenvolvimento.

### Pré-requisitos
Certifique-se de ter instalado em sua máquina:
- **Node.js** (20.19+ na linha 20 ou 22.12+) e **npm**
- **Python** (v3.10 ou superior)
- **MySQL Server** rodando localmente

---

### 1. Configurando o Banco de Dados
Acesse seu terminal MySQL (ou Workbench) e crie um banco de dados vazio:

```sql
CREATE DATABASE bodyup;
```
---
### 2. Configurando o Backend (API)
- Entre na pasta do backend
```bash
cd backend
```
- Crie um ambiente virtual (Recomendado)
```bash
python3 -m venv venv
```
- Ative o ambiente virtual
- No Linux/Mac:
```bash
source venv/bin/activate
```
- No Windows:
```console
 venv\Scripts\activate
```

- Instale as dependências listadas
```bash
pip install -r requirements.txt
```
- Configure as variáveis de ambiente
- Crie um arquivo .env na pasta backend e adicione sua conexão MySQL:

```python
DATABASE_URL="mysql+pymysql://USUARIO:SENHA@localhost/bodyup"
```
- Inicie o servidor
```bash
uvicorn app.main:app --reload
```
A API fica disponível em `http://127.0.0.1:8000`. Em uma atualização web, inicie o backend antes de publicar o frontend. A inicialização aplica as migrações do banco, incluindo os campos de aquecimento e quedas. Séries antigas continuam sendo tratadas como séries de trabalho comuns.

---

### 3. Rodando o Frontend

- Entre na pasta do frontend
```bash
cd frontend
```

- Instale as dependências
```bash
npm ci
```
- Rode o projeto
```bash
npm run dev
```
 O Frontend estará rodando em: http://localhost:5173 (ou porta similar)

---

### 🛣️ Próximos Passos (Roadmap)
- [ ] Implementar Autenticação (Login/JWT).
### 🤝 Contribuição
Este é um projeto de portfólio desenvolvido por ***Allisson Chervenski***. Sugestões e feedbacks são bem-vindos!
