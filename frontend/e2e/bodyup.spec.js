import { Buffer } from 'node:buffer';
import { expect, test } from '@playwright/test';

test.describe('BodyUp Web E2E', () => {
  test.beforeEach(async ({ page }) => {
    const workouts = [];
    const library = [];
    let nextId = 1;

    await page.route('**/workouts**', async route => {
      const url = new URL(route.request().url());
      const method = route.request().method();

      if (method === 'GET') {
        const pageNum = Number(url.searchParams.get('page') ?? 1);
        const limit = Number(url.searchParams.get('limit') ?? 10);
        const start = (pageNum - 1) * limit;
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ data: workouts.slice(start, start + limit), total: workouts.length, page: pageNum, limit }),
        });
      }

      if (method === 'POST') {
        const payload = route.request().postDataJSON();
        const created = { ...payload, id: nextId++ };
        workouts.unshift(created);
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(created) });
      }

      if (method === 'DELETE') {
        const id = Number(url.pathname.split('/').pop());
        const idx = workouts.findIndex(w => w.id === id);
        if (idx >= 0) workouts.splice(idx, 1);
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'ok' }) });
      }

      return route.continue();
    });

    await page.route('**/library**', async route => {
      const method = route.request().method();
      if (method === 'GET') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(library) });
      }
      if (method === 'POST') {
        const payload = route.request().postDataJSON();
        const created = { ...payload, id: `lib-${Date.now()}` };
        library.push(created);
        return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(created) });
      }
      return route.continue();
    });
  });

  test('navigates main tabs and persists draft across reload', async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('draft-seeded')) return;
      sessionStorage.setItem('draft-seeded', 'true');
      localStorage.setItem('body-up.workout-draft', JSON.stringify({
        date: '2026-12-02',
        athlete: 'Ana',
        workoutName: 'Rascunho E2E',
        exercises: [{ name: 'Supino reto com barra', groups: ['Peitoral'], sets: [{ label: 'Série 1', rep: 10, load: 40 }] }],
      }));
    });
    await page.goto('/');
    await expect(page.getByRole('link', { name: /Body Up, início/i })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /Continuar registro/i }).first()).toBeVisible();

    await page.getByRole('link', { name: /Meus treinos/i }).click();
    await expect(page.getByRole('button', { name: /Nova ficha/i })).toBeVisible();

    await page.getByRole('link', { name: /Evolução/i }).click();
    await expect(page.getByText(/Indicador do gráfico/i)).toBeVisible();
  });

  test('opens saved session insights and restores the comparison period', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('body-up.workout-draft', JSON.stringify({
        date: '2026-12-02', athlete: 'Ana', workoutName: 'Terra A',
        exercises: [{ name: 'Levantamento terra', sets: [{ label: 'Série 1', rep: 5, load: 40 }] }],
      }));
    });
    await page.goto('/');
    await page.getByRole('button', { name: /Continuar registro/i }).first().click();
    await page.getByRole('button', { name: 'Salvar treino' }).click();
    await page.getByRole('region', { name: 'Treino registrado' }).getByRole('button', { name: 'Ver insights do treino' }).click();
    const insights = page.getByRole('dialog', { name: 'Insights do treino' });
    await expect(insights.getByText('+50 XP · Nível 1')).toBeVisible();
    await expect(insights.getByRole('heading', { name: 'Primeira referência · 5 reps com 40 kg' })).toBeVisible();
    const mascot = insights.locator('.post-avatar[data-mascot-state="neutral"] img');
    await expect(mascot).toHaveAttribute('src', '/mascot/mascot-neutral.webp');
    await expect.poll(() => mascot.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await insights.getByText('Últimos 7 dias', { exact: true }).click();
    await insights.getByLabel('Dias', { exact: true }).fill('14');
    await insights.getByRole('button', { name: 'Aplicar período' }).click();
    await expect(insights.getByRole('heading', { name: 'Últimos 14 dias' })).toBeVisible();
    await insights.getByRole('button', { name: 'Fechar' }).click();
    await page.getByRole('button', { name: /Terra A/ }).click();
    await page.getByRole('button', { name: 'Ver insights do treino' }).last().click();
    await expect(insights.getByRole('heading', { name: 'Últimos 14 dias' })).toBeVisible();
    await insights.getByRole('button', { name: 'Definir meta', exact: true }).click();
    await insights.getByLabel('Alvo (reps)').fill('6');
    await insights.getByRole('button', { name: 'Salvar meta' }).click();
    await expect(insights.getByRole('button', { name: 'Ver trajetória da meta' })).toBeVisible();
    await expect(insights.getByText('6 reps', { exact: true })).toBeVisible();
  });

  test('shows historical progress, current goal status, and the comparable trajectory', async ({ page }) => {
    const session = (id, date, workoutName, load, rep) => ({
      id, date, workoutName, athlete: 'Ana',
      exercises: [{ name: 'Supino reto', sets: [{ label: 'Série 1', load, rep }] }],
    });
    const workouts = [
      session(4, '2026-12-09', 'Ficha recente', 40, 11),
      session(3, '2026-12-08', 'Ficha aberta', 40, 9),
      session(2, '2026-12-05', 'Ficha B', 42, 6),
      session(1, '2026-12-02', 'Ficha A', 40, 8),
    ];
    await page.clock.setFixedTime(new Date('2026-12-09T12:00:00'));
    await page.route('**/workouts?**', route => route.fulfill({ json: { data: workouts, total: workouts.length, page: 1 } }));
    await page.addInitScript(() => {
      const goal = { id: 'supino-reps', exercise: 'Supino reto', athlete: 'Ana', metric: 'reps', fixed: 40,
        target: 10, existingIds: [1], anchorId: 1, createdDay: '2026-12-02', deadline: '2026-12-20' };
      localStorage.setItem('body-up.post-workout', JSON.stringify({
        goals: [goal, { ...goal, id: 'supino-volume', metric: 'volume', fixed: 0, target: 600, deadline: '2026-12-21' }],
      }));
    });

    await page.goto('/');
    await page.getByRole('button', { name: /Ficha aberta/ }).click();
    await page.getByRole('button', { name: 'Ver insights do treino' }).click();
    const insights = page.getByRole('dialog', { name: 'Insights do treino' });
    await expect(insights.getByRole('heading', { name: 'Você fez 1 repetição a mais' })).toBeInViewport();
    await expect(insights.getByText('Falta 1 repetição', { exact: true })).toBeInViewport();
    await expect(insights.getByText('Situação atual · Atingida')).toBeVisible();
    await insights.getByRole('button', { name: 'Ver trajetória da meta' }).click();
    const trajectory = insights.locator('#post-trajectory');
    await expect(trajectory.getByText('Mais recente · 9 reps')).toBeVisible();
    await trajectory.getByText('Observações da trajetória').click();
    await expect(trajectory.getByText('05/12/2026 · Ficha B · Sem valor comparável')).toBeVisible();

    await insights.getByText('Outras metas', { exact: true }).click();
    await insights.getByRole('button', { name: /Supino reto · 600 kg·reps/ }).click();
    await expect(insights.getByText('Faltam 240 kg·reps', { exact: true })).toBeVisible();
    await insights.getByRole('button', { name: 'Fechar' }).click();
    await page.getByRole('button', { name: /Ficha recente/ }).click();
    await page.getByRole('button', { name: 'Ver insights do treino' }).click();
    await expect(insights.getByText('Meta atingida', { exact: true })).toBeVisible();
    await expect(insights.getByText(/\+25 XP por metas nesta sessão/)).toBeVisible();
  });

  test('exports workout insights as a 1080x1920 Instagram Story with optional background photo', async ({ page }) => {
    const workouts = [
      {
        id: 2, date: '2026-12-09', athlete: 'Ana', workoutName: 'Treino A',
        exercises: [
          { name: 'Supino reto', sets: [{ label: 'Série 1', load: 55, rep: 12 }] },
          { name: 'Tríceps corda', sets: [{ label: 'Série 1', load: 25, rep: 12 }] },
        ],
      },
      {
        id: 1, date: '2026-12-05', athlete: 'Ana', workoutName: 'Treino A',
        exercises: [
          { name: 'Supino reto', sets: [{ label: 'Série 1', load: 50, rep: 10 }] },
          { name: 'Tríceps corda', sets: [{ label: 'Série 1', load: 22.5, rep: 10 }] },
        ],
      },
    ];
    await page.route('**/workouts?**', route => route.fulfill({ json: { data: workouts, total: workouts.length, page: 1 } }));
    await page.goto('/');
    await page.getByRole('button', { name: /Treino A/ }).first().click();
    await page.getByRole('button', { name: 'Ver insights do treino' }).click();

    const insights = page.getByRole('dialog', { name: 'Insights do treino' });
    await insights.getByRole('button', { name: /Exportar Story/i }).click();

    const storyDialog = page.getByRole('dialog', { name: 'Exportar Story' });
    const preview = storyDialog.locator('img.post-story-preview');
    await expect(preview).toBeVisible();
    await expect.poll(() => preview.evaluate(img => ({ w: img.naturalWidth, h: img.naturalHeight }))).toEqual({ w: 1080, h: 1920 });

    // Upload a tiny 1x1 PNG as custom background photo
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64',
    );
    await storyDialog.locator('input[type="file"]').setInputFiles({
      name: 'academia.png',
      mimeType: 'image/png',
      buffer: png1x1,
    });
    await expect(storyDialog.getByText(/Foto ativa: academia\.png/)).toBeVisible();
    await expect(storyDialog.getByRole('button', { name: /Remover foto/i })).toBeVisible();

    await storyDialog.getByLabel('Fundo dos cartões transparente').check();
    await expect(storyDialog.getByText('Opacidade dos cartões · 0%')).toBeVisible();
    await storyDialog.getByLabel(/Tamanho do conteúdo/).fill('75');
    await expect(storyDialog.getByText('Tamanho do conteúdo · 75%')).toBeVisible();

    await storyDialog.getByLabel('Mostrar cargas (kg)').uncheck();
    await storyDialog.getByLabel('Mostrar XP e nível').uncheck();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      storyDialog.getByRole('button', { name: /Baixar PNG/i }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('body-up-story-2026-12-09-treino-a.png');
  });

});
