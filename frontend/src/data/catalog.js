import { nameKey } from './trainingStats.js';

export const builtInMethods = ['PPL', 'Full Body', 'Upper/Lower', 'Isolado', 'ABC'];

const exerciseGroups = {
  Peitoral: ['Supino reto com barra', 'Supino reto com halteres', 'Supino inclinado', 'Crucifixo', 'Flexão'],
  Costas: ['Puxada na frente', 'Barra fixa', 'Remada curvada', 'Remada baixa', 'Remada unilateral', 'Levantamento terra'],
  Ombros: ['Desenvolvimento com halteres', 'Desenvolvimento com barra', 'Elevação lateral', 'Elevação frontal', 'Crucifixo inverso', 'Face pull'],
  Bíceps: ['Rosca direta', 'Rosca alternada', 'Rosca martelo', 'Rosca Scott'],
  Tríceps: ['Tríceps na polia', 'Tríceps testa', 'Tríceps francês', 'Mergulho nas paralelas'],
  Antebraços: ['Rosca de punho', 'Rosca inversa'],
  Quadríceps: ['Agachamento livre', 'Agachamento frontal', 'Leg press', 'Cadeira extensora', 'Afundo', 'Agachamento búlgaro'],
  'Posteriores de coxa': ['Stiff', 'Terra romeno', 'Mesa flexora', 'Cadeira flexora', 'Levantamento terra'],
  Glúteos: ['Elevação pélvica', 'Glúteo na polia', 'Agachamento livre', 'Afundo', 'Agachamento búlgaro', 'Terra romeno'],
  Adutores: ['Cadeira adutora', 'Agachamento sumô'],
  Abdutores: ['Cadeira abdutora', 'Abdução de quadril na polia'],
  Panturrilhas: ['Panturrilha em pé', 'Panturrilha sentada', 'Panturrilha no leg press'],
  'Abdômen/core': ['Abdominal na polia', 'Abdominal bicicleta', 'Elevação de pernas', 'Abdominal reverso'],
};

export const builtInGroups = Object.keys(exerciseGroups);
const catalog = new Map();
for (const [group, names] of Object.entries(exerciseGroups)) {
  for (const name of names) {
    if (!catalog.has(name)) catalog.set(name, { kind: 'exercise', name, groups: [] });
    catalog.get(name).groups.push(group);
  }
}

export const builtInExercises = [...catalog.values()];

export function searchKey(value) {
  return (value ?? '').normalize('NFD').replace(/\p{M}/gu, '')
    .toLocaleLowerCase('pt-BR').trim().replace(/\s+/g, ' ');
}

export function matchesSearch(value, query) {
  const candidate = searchKey(value);
  return searchKey(query).split(' ').every(word => candidate.includes(word));
}

export function exerciseOptions(library, query) {
  return [...library.exercises.values()]
    .filter(item => matchesSearch(`${item.name} ${item.equipment ?? ''}`, query))
    .sort((a, b) => Number(searchKey(b.name).startsWith(searchKey(query))) - Number(searchKey(a.name).startsWith(searchKey(query)))
      || a.name.localeCompare(b.name, 'pt-BR'))
    .map(item => ({ key: `exercise-${item.name}`, name: item.name, detail: item.equipment, item }));
}

const methodPalette = [
  '#2563eb', '#be123c', '#047857', '#92400e', '#7e22ce', '#0e7490',
  '#c2410c', '#166534', '#a21caf', '#4338ca', '#a16207', '#0f766e',
  '#9f1239', '#374151', '#6d28d9', '#0369a1', '#9a3412', '#4d7c0f',
  '#be185d', '#334e9d', '#825823', '#115e59', '#86198f', '#3f6212',
];

export function methodColors(entries, history) {
  const unclassified = nameKey('Sem metodologia');
  const keys = new Set(builtInMethods.map(nameKey));
  const methods = entries.filter(entry => entry.kind === 'method' && !keys.has(nameKey(entry.name)));
  methods.sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || nameKey(a.name).localeCompare(nameKey(b.name), 'pt-BR'));
  methods.forEach(method => {
    const key = nameKey(method.name);
    if (key !== unclassified) keys.add(key);
  });
  const colors = new Map([...keys].map((key, index) => [
    key, methodPalette[index] ?? `hsl(${(index * 137.508) % 360} 65% 36%)`,
  ]));
  colors.set(unclassified, '#64748b');
  for (const workout of history) {
    const key = nameKey(workout.methodology);
    if (!key || colors.has(key)) continue;
    const hash = [...key].reduce((value, char) => (Math.imul(value, 31) + char.codePointAt(0)) >>> 0, 0);
    colors.set(key, `hsl(${hash % 360} 50% 32%)`);
  }
  return colors;
}
