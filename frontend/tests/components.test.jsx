import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Evolution } from '../src/components/evolution.jsx';
import { Pagination } from '../src/components/pagination.jsx';
import { WorkoutDetails } from '../src/components/workoutDetails.jsx';

afterEach(() => {
  cleanup();
});

describe('UI Components', () => {
  it('disables pagination buttons at boundaries', () => {
    const onNext = vi.fn();
    const onPrevious = vi.fn();
    render(<Pagination currentPage={1} totalPages={2} onNext={onNext} onPrevious={onPrevious} />);

    expect(screen.getByRole('button', { name: /Anterior/i })).toBeDisabled();
    const nextBtn = screen.getByRole('button', { name: /Próxima/i });
    expect(nextBtn).toBeEnabled();
    fireEvent.click(nextBtn);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('renders WorkoutDetails actions and exercise load', () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onExport = vi.fn();
    render(
      <WorkoutDetails
        workout={{
          id: 1,
          totalLoad: 790,
          exercises: [
            {
              name: 'Supino reto com barra',
              groups: ['Peitoral'],
              totalExerciseLoad: 790,
              sets: [{ label: 'Série 1', rep: 10, load: 50, drops: [{ rep: 6, load: 35 }] }],
            },
          ],
        }}
        isDeleting={false}
        onEdit={onEdit}
        onDelete={onDelete}
        onExport={onExport}
      />,
    );

    expect(screen.getByText('Supino reto com barra')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Salvar como ficha/i }));
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it('shows Evolution data table via "Ver dados do gráfico" and highlights Hoje', () => {
    const today = new Date().toLocaleDateString('sv-SE');
    render(
      <Evolution
        history={[
          {
            id: 1,
            date: today,
            athlete: 'Ana',
            workoutName: 'Push A',
            methodology: 'PPL',
            groups: ['Peitoral'],
            totalSets: 1,
            totalLoad: 500,
            exercises: [
              {
                name: 'Supino reto com barra',
                groups: ['Peitoral'],
                totalExerciseLoad: 500,
                sets: [{ label: 'Série 1', rep: 10, load: 50, warmup: false }],
              },
            ],
          },
        ]}
        library={{
          exercises: new Map([['supino reto com barra', { kind: 'exercise', name: 'Supino reto com barra', groups: ['Peitoral'] }]]),
          groups: ['Peitoral'],
          methods: ['PPL'],
          catalogEntries: [],
        }}
        goals={{}}
        onGoal={vi.fn()}
      />,
    );

    expect(screen.getAllByText(/· Hoje/).length).toBeGreaterThan(0);
    const summaries = screen.getAllByText('Ver dados do gráfico');
    expect(summaries.length).toBeGreaterThan(0);
    fireEvent.click(summaries[0]);
    expect(screen.getAllByRole('table').length).toBeGreaterThan(0);
  });
});
