# Insights pós-treino orientados à meta

A primeira tela deve responder, em poucos segundos, **“O que consegui hoje, quanto falta para minha meta e o que faz sentido tentar depois?”** Hoje, o Body Up abre com avatar e XP, apresenta cinco comparações da sessão e três do período, e só então chega às metas. Como a prioridade escolhida foi **acompanhar metas**, a principal mudança é trazer um resultado concreto do exercício e sua meta para o primeiro campo de visão. Os gráficos detalhados continuam acessíveis logo abaixo.

## O que a pesquisa sustenta

| Evidência | Decisão para o Body Up |
|---|---|
| Em um estudo de musculação com 30 praticantes durante oito treinos, o grupo que recebeu um mapa muscular acompanhado de sugestões avaliou melhor a experiência. Nove dos dez participantes desse grupo relataram usar as sugestões para escolher exercícios. O estudo mediu uso durante a intervenção e intenção de continuar. [Estudo Gymstory](https://www.mdpi.com/2075-4663/11/9/170) | Colocar **uma ação relevante junto ao gráfico**. Quem vê que chegou a 9 reps deve conseguir acompanhar a décima como meta naquele mesmo cartão. |
| Em um ensaio de oito semanas com praticantes treinados, aumentar repetições e aumentar carga foram estratégias viáveis de progressão. O resultado de uma sessão ganha significado quando se sabe o que foi mantido constante. [Plotkin e colaboradores](https://pubmed.ncbi.nlm.nih.gov/36199287/) | Dar destaque a **mais reps com a mesma carga** e **mais carga para o mesmo número de reps**. Exibir o volume como medida de trabalho realizado e reservar afirmações sobre evolução para comparações identificáveis. |
| Experimentos de percepção gráfica mostram que posição em uma escala comum e comprimento permitem comparações quantitativas precisas. A eficácia também depende da tarefa que a pessoa precisa executar. [Heer e Bostock](https://idl.uw.edu/papers/crowdsourcing-graphical-perception), [Saket e colaboradores](https://arxiv.org/abs/1709.08546) | Usar **barras para comparar duas sessões**, **pontos no tempo para reconhecer uma tendência** e **uma marca de alvo para mostrar quanto falta**. Escrever os valores junto às marcas. |
| Revisões de apps de atividade física identificam preferência por acompanhamento do progresso, metas pessoais e gráficos fáceis de ler. Os efeitos de gamificação variam e tendem a diminuir no acompanhamento. A evidência disponível deixa em aberto qual gráfico gera mais retorno entre praticantes de musculação. [Revisão de experiências de usuários](https://humanfactors.jmir.org/2022/2/e34278), [meta-análise de gamificação](https://www.jmir.org/2022/1/e26779/) | Tratar **“ver progresso pessoal e saber o próximo passo aumenta o retorno à meta”** como hipótese de produto. Manter o avatar e o XP como recompensa e medir se a pessoa volta para acompanhar a meta. |

## Primeira tela no celular

Exemplo ilustrativo para alguém que fez supino com 40 kg e tem uma meta ativa de 10 repetições:

```text
Treino A · Hoje                         +75 XP

Supino reto · 40 kg
Você fez 1 repetição a mais
8 → 9 reps                              +12,5%

Anterior          Hoje                 Meta
   ○───────────────●────────────────────◇
 8 reps          9 reps              10 reps

Falta 1 repetição com 40 kg.
[ Ver trajetória da meta ]

Comparar a sessão                         ⌄
Últimos 7 dias                            ⌄
```

- **Escolha do destaque.** Mostrar primeiro uma meta atingida naquela sessão, depois uma meta ativa de exercício realizado, depois um recorde comparável. Se houver várias metas ativas elegíveis, priorizar a de prazo mais próximo e usar a ordem dos exercícios na ficha como desempate. Oferecer **Outras metas** no mesmo cartão.
- **Uma ação por estado.** Meta em andamento abre **Ver trajetória**. Uma sugestão fundamentada oferece **Aceitar meta**, com opções secundárias de ajustar ou dispensar. Meta atingida mostra a sessão que a comprovou e o XP recebido. Na primeira sessão, mostrar **Primeira referência · 8 reps com 40 kg** e oferecer **Definir meta**.
- **Avatar junto ao resultado.** Preservar a estátua chibi, os níveis e as regras de XP. O avatar celebra o acontecimento descrito ao lado. Em resultado misto, o texto nomeia os dois movimentos, por exemplo **“Você subiu de 40 para 42 kg e fez 2 reps a menos”**. Em manutenção, usar expressão neutra e mostrar a referência mantida. Reservar a celebração máxima ao critério de prêmio máximo já existente.

## Qual gráfico usar em cada situação

| Pergunta do praticante | Métrica e representação | O que aparece na tela |
|---|---|---|
| **Quanto falta para minha meta?** | Escala horizontal na unidade escolhida, com marcador vazado para o anterior, lilás sólido para o atual e losango amarelo contornado para o alvo. Posições proporcionais aos valores. | **Falta 1 rep com 40 kg**. Para metas de carga, mostrar também as reps exigidas. Para volume, usar o volume daquele exercício. Se anterior e atual coincidirem, compartilhar a marca e rotular **Manteve**. |
| **Estou avançando ao longo dos treinos?** | Pontos por sessão ligados por linha fina, com datas no eixo horizontal e alvo indicado por linha tracejada. Para metas com prazo, marcar também a data limite. | Mostrar até as oito últimas observações comparáveis e identificar o valor mais recente. Com uma observação, mostrar um ponto. Interromper a linha em sessões do exercício sem valor comparável. Distinguir **faltam 3 reps até a meta** de **ritmo estimado por sessão**. |
| **O que mudou desde a última ficha?** | Barras horizontais pareadas a partir de zero, com uma escala por métrica. Abrir com volume e reps. Um toque revela carga média por repetição, séries e exercícios. | **Volume de treino · 2.400 → 2.640 kg·reps · +240 · +10%**. Quando a composição mudar, sinalizar **2 exercícios em comum** e permitir inspecioná-los. Identificar nominalmente a ficha anterior e a data. |
| **Qual exercício explica o resultado?** | Lista curta de exercícios com o melhor comparativo legível por linha. Priorizar o exercício da meta, seguido de ganhos e quedas comparáveis na ordem da ficha. | **Supino · 8 → 9 reps a 40 kg** ou **Terra · 80 → 85 kg para 5 reps**. Um toque abre séries e histórico. Diferenciar **melhor que a sessão anterior** de **recorde no histórico**. |
| **Como foi meu período?** | Faixa de sete dias com dias treinados marcados e pontos de volume por sessão. Para janelas acima de 28 dias, agrupar visualmente por semana e identificar semanas parciais. | Começar por **3 sessões nesta semana · 2 na anterior**. Mostrar volume médio por sessão junto ao volume acumulado para explicar aumentos causados por maior frequência. Manter o intervalo de 1 a 90 dias ancorado na data da ficha aberta. |

O lilás identifica o realizado, o amarelo destaca alvo e conquista, e o contorno identifica a referência anterior. Forma, texto e sinal numérico repetem o significado das cores. Os valores essenciais ficam visíveis sem toque. Teclado, leitor de tela e movimento reduzido devem dar acesso à mesma conclusão.

## Implementação e validação

1. **Reorganizar o resumo atual** em quatro blocos: destaque da meta, trajetória, comparação da sessão e período. Reutilizar o histórico, as metas, os recordes e o cálculo de XP já existentes. Acrescentar ao modelo de apresentação a sessão de referência, o valor comparável, o alvo e a distância restante. Ao abrir uma ficha antiga, reconstruir o destaque com os dados disponíveis naquela data e identificar separadamente o estado atual da meta.
2. **Validar compreensão antes de medir retenção.** Testar o desenho atual e o proposto, alternando a ordem, com 12 praticantes divididos entre iniciantes e experientes. Pedir que identifiquem o que mudou, quanto falta e qual seria o próximo passo. Critério proposto para a primeira tela: pelo menos 10 de 12 identificam o exercício, a direção da mudança e a distância até a meta em até dez segundos. Incluir primeira sessão, platô, menos reps com mais carga, meta superada e troca de ficha.
3. **Medir retorno à mesma meta.** Em um piloto consentido, comparar as duas versões pela proporção de praticantes que, após consultar uma meta ativa, voltam a consultá-la em outro dia dentro de 28 dias. Contar cada praticante uma vez por versão. Acompanhar separadamente quem registrou outra sessão elegível, quem aceitou uma sugestão e quem voltou após um treino de manutenção. Assim será possível descobrir se a tela continua útil também nas semanas sem recordes.

A decisão central é fazer da meta um objeto visual que a pessoa reconheça a cada visita: **o mesmo exercício, a mesma unidade, a marca do último treino e um alvo visível**. Isso dá ao praticante uma razão concreta para voltar e permite ao Body Up medir se o desenho cumpriu seu propósito.
