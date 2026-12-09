# Roteiro de QA aplicado ao BodyUp

**Objetivo:** aprender a transformar riscos em critérios verificáveis, escolher o nível de teste adequado e reunir evidências para publicar com confiança. Use dados fictícios e um banco descartável durante os exercícios.

## 1. Entenda o que QA faz

| Conceito                  | O que significa                                                                     | Exemplo no BodyUp                                                                      |
| ------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Qualidade de software     | Atender às necessidades das pessoas com comportamento correto e previsível.         | O atleta atualiza o APK e continua vendo seus treinos.                                 |
| QA, garantia da qualidade | Prevenir defeitos por meio de critérios, revisão, automação e melhoria do processo. | Definir antes da implementação como aquecimentos entram nos indicadores.               |
| QC, controle da qualidade | Inspecionar um resultado para identificar defeitos.                                 | Conferir uma ficha exportada e o APK gerado.                                           |
| Verificação               | Conferir se a solução satisfaz uma especificação.                                   | O cálculo retorna 790 kg para a série de referência.                                   |
| Validação                 | Conferir se a solução resolve a necessidade real.                                   | Uma pessoa consegue registrar três quedas durante o treino sem criar séries extras.    |
| Shift-left e shift-right  | Antecipar verificações no desenvolvimento e observar a qualidade após publicar.     | Revisar a regra de volume antes do PR e monitorar erros de gravação depois da entrega. |
|                           |                                                                                     |                                                                                        |

**Exercício:** escreva três critérios de aceitação para **Salvar como ficha**. Um deles deve distinguir estrutura planejada de valores executados. Exemplo no formato Dado–Quando–Então: 0,

## 2. Escolha o nível de teste

| Nível | O que verificar | Onde aplicar |
| --- | --- | --- |
| Estático | Código, requisitos ou configuração sem executar a funcionalidade. | Revisão de PR, ESLint, análise de segurança e inspeção do manifesto Android. |
| Unitário | Uma regra em isolamento, com entrada e saída previsíveis. | Node em `frontend/tests/trainingStats.test.js` para volume, datas e descanso. |
| Componente | Comportamento visível de uma parte da interface. | Vitest e Testing Library para buscar controles por nome acessível e testar interações em `frontend/tests/`. |
| Integração | Interação entre partes reais ou fronteiras bem definidas. | FastAPI com SQLAlchemy e banco descartável em `backend/tests/`. Android com o plugin nativo e armazenamento. |
| Contrato | Formatos e comportamentos esperados na fronteira entre dois sistemas. | Conferir que a API devolve `warmup`, `drops`, decimais e paginação como o frontend espera, inclusive para dados antigos. |
| Ponta a ponta (E2E) | Resultado de uma jornada pelo ponto de entrada real do usuário. | Playwright para a jornada web e o roteiro em `frontend/e2e/android/` para instalação e uso offline. Distinguir API simulada de integração real com MySQL. |
| Aceitação | Evidência de que o fluxo atende à necessidade do usuário. | Registrar um treino no aparelho e conferir se a ficha importada e a Evolução são compreensíveis. |

**Pirâmide de testes.** Use muitos testes rápidos de regras, alguns de integração nas fronteiras críticas e poucos E2E que atravessem jornadas completas. Se um defeito de arredondamento pode ser reproduzido em uma função, cubra a regra ali. Use E2E para provar que os dados chegam da tela ao armazenamento e voltam corretamente.

**Tipos de execução.** *Smoke* verifica se uma versão abre e os fluxos essenciais respondem. *Confirmação* prova que um defeito específico foi corrigido. *Regressão* procura efeitos colaterais em recursos existentes. *Exploratório* investiga um risco com objetivo e tempo definidos. Faça, por exemplo, 20 minutos de registro móvel variando teclado, orientação e retomada do rascunho. Use automação para cenários repetíveis e exploração para observar usabilidade e comportamentos ainda desconhecidos.

## 3. Aprenda a desenhar bons casos

| Técnica | Como aplicar no BodyUp |
| --- | --- |
| Partição de equivalência | Divida as entradas em classes com a mesma regra. Use exemplos de carga positiva, zero e carga assistida negativa. |
| Valor-limite | Teste o limite e seus vizinhos. Para esforço de 0 a 10, cubra 0 e 10 aceitos e −1 e 11 rejeitados. |
| Tabela de decisão | Cruze aquecimento e dropset. Uma série de trabalho com quedas conta uma vez e soma as etapas. Um aquecimento fica fora do progresso com ou sem quedas. |
| Transição de estados | Modele rascunho criado → salvo → reaberto, cronômetro iniciado → pausado → retomado e ficha ativa → arquivada → restaurada. |
| Teste negativo | Forneça uma queda incompleta, data inválida ou ficha duplicada. Verifique a mensagem e o estado persistido após a tentativa. |
| Teste baseado em propriedades | Expresse invariantes para várias entradas. Adicionar aquecimento nunca aumenta o volume de trabalho. Use quando exemplos isolados deixarem combinações relevantes descobertas. |
| Combinação por pares | Para uma matriz grande, combine pares como viewport e origem do treino. Preserve casos explícitos para riscos que dependam de três ou mais condições. |
| Dados legados | Comece com registros sem os campos novos. Verifique leitura, edição e migração, incluindo uma segunda execução da migração. |

**Estrutura do teste.** Prepare os dados, execute uma ação e verifique o resultado observável (*Arrange–Act–Assert*). Uma *fixture* prepara o estado. Um *stub* fornece uma resposta controlada. Um *mock* substitui uma dependência e pode verificar interações. Um *oráculo* define o resultado correto. Para volume, calcule o exemplo esperado à mão e use o valor literal na asserção. Fixe data e fuso nos testes temporais, isole dados por caso e aguarde condições observáveis em testes de interface.

**Exemplo de referência.** `10 × 50 + 6 × 35 + 4 × 20` resulta em **790 kg**, **20 repetições** e **1 série de trabalho**. As quedas acrescentam **290 kg**. Se a mesma série for aquecimento, os indicadores de trabalho recebem zero e o histórico conserva o registro.

## 4. Aplique por risco no repositório

| Prioridade | Risco | Ação e evidência |
| --- | --- | --- |
| P0 | API web exposta ou com dados acessíveis sem autorização | Manter uso privado. Validar autenticação no proxy para a implantação remota, bloqueio de acesso direto, origens permitidas e rejeição de entradas inválidas. A configuração atual ainda contém CORS amplo. |
| P0 | Perda de treinos durante atualização Android | Usar um emulador com o APK anterior e dados de teste. Instalar o candidato por cima, conferir pacote, assinatura, código de versão e reabertura offline de treino, ficha, rascunho e metas. Validar a política de backup definida no plano. |
| P0 | Migração MySQL com perda ou alteração de registros | Ensaiar backup, migração e restauração em banco separado. Comparar contagens, valores decimais e relacionamentos. A suíte rápida de API usa SQLite. Complementar com o cenário MySQL da CI. |
| P1 | Divergência de volume e progressão | Compartilhar exemplos de referência entre Node e API. Cobrir aquecimento, múltiplas quedas, assistência, arredondamento, grupos múltiplos e comparação com base zero. |
| P1 | Ficha exportada com estrutura errada | Testar o ciclo treino → ficha → treino novo. Conferir posição dos aquecimentos, quedas e campos vazios, além do efeito de um conflito de nome. |
| P1 | Interface difícil de usar no treino | Verificar rótulos, ordem de foco, contraste, teclado, controles por toque e tabelas roláveis. Testar **Hoje**, pontos sobrepostos e legenda em tela estreita. Emulação de viewport complementa a verificação no aparelho. |
| P2 | Lentidão com histórico longo | Medir com uma massa de dados representativa. Registrar volume da massa, ambiente e tempo de resposta da API e da Evolução antes de definir um limite para a CI. |

**Segurança e confiabilidade.** Use análise estática de código, análise de dependências e detecção de segredos como controles complementares. Em ambiente de teste, verifique autorização, limites de entrada, dados gravados após falha e restauração. Prefira dados sintéticos em logs, relatórios e capturas. Triagem de segurança leva em conta gravidade, alcance e aplicabilidade ao produto.

**Compatibilidade.** Combine navegador desktop e viewport móvel no Playwright, MySQL descartável para diferença de dialeto e emulador Android para integração com o sistema. A compilação de um APK e o teste unitário do plugin são evidências diferentes da instalação por cima.

## 5. Pratique em cinco etapas

1. **Regras do produto.** Leia `frontend/src/data/trainingStats.js` e mapeie três regras para testes existentes. Escreva a tabela de decisão de aquecimento e dropset e identifique um caso ausente.
2. **Integração e contrato.** Leia `backend/tests/conftest.py`. Trace um treino da requisição ao banco e de volta à resposta. Confira como distinguir uma falha de validação de uma falha de persistência.
3. **Interface e E2E.** Leia `frontend/e2e/bodyup.spec.js` e marque as chamadas que usam respostas simuladas. Desenhe um cenário com API real que grave um treino, exporte a ficha e confirme o resultado após recarregar.
4. **Release Android.** Leia `frontend/e2e/android/upgrade_and_offline.yaml`. Prepare os artefatos anterior e candidato e registre as evidências que permitem distinguir atualização, reinstalação e perda de dados.
5. **CI e melhoria contínua.** Leia `.github/workflows/qa.yml`. Associe cada tarefa ao risco que cobre. Proponha um bloqueio de publicação ligado a uma evidência concreta, como a falha no teste de atualização do APK.

### Comandos para o laboratório

Em `frontend`, instale as dependências com `npm ci`. Depois rode:

```sh
npm test
npm run test:ui
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

Em `backend`, com o ambiente virtual ativo:

```sh
python -m pip install -r requirements.txt pytest httpx
python -m pytest
```

Consulte o workflow para preparar o MySQL de teste e o [guia Android](frontend/README.md#aplicativo-android) para os pré-requisitos do APK. Os comandos acima se referem às suítes encontradas no workspace, incluindo arquivos de QA ainda em andamento. A presença de uma suíte ou workflow não comprova que já passou ou que a branch está protegida.

## 6. Use QA para decidir se uma versão está pronta

- **Critério de entrada:** a mudança tem escopo, riscos, dados de teste e resultados esperados.
- **Critério de saída:** PR revisado, verificações obrigatórias aprovadas e evidência para todo risco crítico afetado. Para mudança de esquema, inclua restauração ensaiada. Para APK, inclua atualização por cima do artefato anterior.
- **Relato de defeito:** registre versão, ambiente, dados de teste, passos, esperado, observado e evidência. *Severidade* descreve o impacto. *Prioridade* indica quando corrigir. Perda de histórico é crítica mesmo quando aparece em um único cenário de atualização.
- **Métricas:** acompanhe riscos cobertos, defeitos que chegaram à distribuição, taxa de testes instáveis e tempo até corrigir falhas. Cobertura de linhas ajuda a encontrar áreas sem exercício. Combine-a com cobertura de regras e jornadas críticas.
- **Depois da publicação:** observe falhas de API, migração e armazenamento. Transforme defeitos confirmados em testes no nível mais simples que detecte a regressão.

## 7. Valide os insights pós-treino com praticantes

### Compreensão da primeira tela

Recrute 12 praticantes, seis iniciantes e seis experientes. Em cada grupo, alterne a ordem das duas versões entre os participantes. Use conjuntos equivalentes de fichas e metas para evitar que lembrar o valor da primeira tela resolva a segunda tarefa.

Comece a cronometrar quando o resumo aparecer. Peça que a pessoa diga o que mudou, quanto falta e o que tentaria a seguir. Registre a primeira resposta, o tempo e se precisou abrir alguma seção. A primeira tela proposta passa no critério do plano se pelo menos 10 de 12 participantes identificarem o exercício, a direção da mudança e a distância até a meta em até dez segundos. Use o cenário de meta ativa como tarefa cronometrada comum. Teste os demais cenários em seguida.

| Cenário | Resultado esperado |
| --- | --- |
| Primeira sessão | Identifica a referência e encontra a ação de definir meta. |
| Platô | Identifica que a referência se manteve e encontra a ação de acompanhar a meta. |
| Mais carga e menos reps | Identifica os dois movimentos da série. |
| Meta superada | Localiza a ficha, a data e o XP da conquista. |
| Troca de ficha | Localiza a ficha de referência e os exercícios em comum. |
| Ficha antiga e meta alcançada depois | Distingue a distância na ficha aberta da conquista posterior. |

### Piloto de retorno em 28 dias

Obtenha consentimento antes de registrar interações. Atribua uma versão a cada participante e mantenha o mesmo critério de contagem nas duas versões. Use um identificador pseudônimo do participante, a versão, um identificador estável da meta, o dia local e o tipo de ocorrência. Registre a consulta deliberada a uma meta ativa, uma nova sessão elegível, o aceite da sugestão e se a consulta ocorreu após um treino de manutenção.

Use a primeira consulta a uma meta ativa como dia inicial. No numerador, conte os participantes que consultarem essa mesma meta em outro dia até o 28º dia inclusive. No denominador, conte os que fizeram a consulta inicial e completaram a janela de observação. Conte cada participante uma vez por versão e apresente numerador, denominador e proporção por versão. Apure separadamente os grupos com nova sessão elegível, aceite de sugestão e retorno após manutenção. O protocolo pode ser executado com uma planilha de pesquisa em sessões acompanhadas.
