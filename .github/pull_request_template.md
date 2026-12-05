## Resumo e Vínculo com o Kanban

- **Issue vinculada:** Closes #
- **Coluna atual no Board:** `In Dev` → `Ready for QA`
- **Tipo de mudança:**
  - [ ] QA — Automação / Testes / Documentação
  - [ ] Dev-Light — Nova funcionalidade orientada a testes (ATDD/TDD)
  - [ ] Dev-Light — Correção de bug (`Bug / Rework`) ou Hardening de segurança/contrato
  - [ ] CI/CD / Infraestrutura de Qualidade

### O que mudou?
<!-- Descreva objetivamente a alteração e os arquivos principais impactados -->

---

## Portão Pré-Implementação (Shift-Left & TDD/ATDD)

> Para qualquer alteração em código de produção (feature leve, fix ou hardening):
- [ ] Critérios de aceitação (**Dado–Quando–Então**) foram definidos e revisados por QA **antes** da implementação
- [ ] **Fase RED:** Testes automatizados foram escritos primeiro (ou reproduzindo o bug) e confirmados falhando antes da implementação
- [ ] **Fase GREEN & REFACTOR:** Código implementado com mínimo escopo e suíte completa mantida verde

---

## Matriz de Riscos do BodyUp Verificados

Marque os riscos avaliados nesta mudança (ou marque N/A se não impactado):
- [ ] **Regras de treino:** Aquecimento fora dos indicadores de trabalho; dropset conta 1 série e soma quedas (oráculo `790 kg`)
- [ ] **Fichas e catálogo:** Estrutura preservada (ordem, aquecimentos, quedas) sem vazar cargas executadas; conflito de nome tratado
- [ ] **API / Contrato / Segurança:** Validação Pydantic rigorosa, CORS restrito, sem dados sensíveis em logs
- [ ] **Banco de Dados / Migração MySQL:** Compatibilidade com registros legados e idempotência de migração
- [ ] **Android / Offline:** Persistência no `WorkoutStorage`, compatibilidade de upgrade (`versionCode`) e funcionamento offline

---

## Evidências de Verificação Executadas

Marque e cole abaixo a saída resumida dos comandos executados localmente:
- [ ] Backend Pytest: `cd backend && pytest -v`
- [ ] Frontend Unitários: `cd frontend && npm test`
- [ ] Frontend Componentes (Vitest): `cd frontend && npm run test:ui`
- [ ] Frontend Lint & Build: `cd frontend && npm run lint && npm run build`
- [ ] Frontend E2E (Playwright): `cd frontend && npm run test:e2e`
- [ ] Android (se aplicável): `./gradlew test assembleDebug` / Maestro `upgrade_and_offline.yaml`

```text
# Cole aqui o resumo das evidências (ex.: X passed, 0 failed)
```

---

## Parecer de QA (preenchido na coluna `In QA`)

- **Decisão:** [ ] Aprovado para `Ready for Release` | [ ] Reprovado — mover para `Bug / Rework` (Bug #___)
- **Observações / Evidências adicionais (exploratório, regressão, confirmation test):**
