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
