// Os testes de mecânica posicionam heróis por coordenada: usam uma rota fixa, para redesenhar fases sem quebrá-los.
import { STAGES } from '../src/data.js';
import { ROUTES, measure } from '../src/combat.js';

const path = [[-30, 100], [220, 100], [220, 410], [480, 410], [480, 140], [730, 140], [730, 420], [900, 420]];
Object.assign(STAGES[0], { path, air: [path[0], path.at(-1)] });
STAGES[0].rule = { ...STAGES[0].rule, spots: [] };
ROUTES[STAGES[0].id] = { ground: measure(path), air: measure(STAGES[0].air) };
