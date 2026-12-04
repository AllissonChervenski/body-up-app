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
    await page.goto('/');
    await expect(page.getByRole('link', { name: /Body Up, início/i })).toBeVisible();

    await page.evaluate(() => {
      localStorage.setItem('body-up.workout-draft', JSON.stringify({
        date: '2026-12-02',
        athlete: 'Ana',
        workoutName: 'Rascunho E2E',
        exercises: [{ name: 'Supino reto com barra', groups: ['Peitoral'], sets: [{ label: 'Série 1', rep: 10, load: 40 }] }],
      }));
    });
    await page.reload();
    await expect(page.getByRole('button', { name: /Continuar registro/i }).first()).toBeVisible();

    await page.getByRole('link', { name: /Meus treinos/i }).click();
    await expect(page.getByRole('button', { name: /Nova ficha/i })).toBeVisible();

    await page.getByRole('link', { name: /Evolução/i }).click();
    await expect(page.getByText(/Indicador do gráfico/i)).toBeVisible();
  });
});
