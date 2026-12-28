# Anime Legends Defense (protótipo)

Tower defense anime no universo ECLIPSE. 6 fases, cada uma com regra própria, minichefe e chefe, 28 heróis e torres, 10 categorias de inimigo, invocação com cristais ganhos jogando, loja de fragmentos, missões diárias, desafios por fase, coleção e esquadrão de 6. O progresso fica no navegador (`localStorage`).

```
npm start     # http://localhost:8080 (módulos ES não abrem via file://)
npm test      # simulação + balanceamento (Node 22, sem dependências)
```

| Arquivo | Conteúdo |
|---|---|
| `src/heroes.js` | Os 28 heróis e torres: especialidade (`job`), números, 3 caminhos de 4 melhorias e suprema |
| `src/data.js` | Inimigos, regra e custo dos caminhos, limites |
| `src/text.js` | Frases de atributos e melhorias, geradas dos números |
| `src/stages.js` / `src/themes.js` | Fases (rota, regra, ondas, dificuldade) e a aparência de cada uma. A regra de cada fase é o campo `rule`, aplicado em `combat.js` e `sim.js` |
| `src/meta.js` | Invocação, garantias, recompensas, esquadrão e progresso salvo (sem DOM) |
| `src/hub.js` / `src/sheet.js` | Telas de fases, invocação e coleção; ficha de herói |
| `src/combat.js` | Atributos, alvo, dano, status |
| `src/sim.js` | Estado, comandos, ondas, chefe (determinístico, sem DOM) |
| `src/render.js` / `src/ui.js` / `src/icons.js` | Cenário e heróis em canvas, HUD, entrada, ícones |
| `src/fx.js` | Efeitos: ataque de cada herói, impactos por elemento, mortes e supremas (só lê eventos) |
| `src/sprites.js` / `assets/` | Heróis (idle, ataque, suprema, retrato) e inimigos (`foe-*`), recortados das folhas de arte |
| `tools/bot.js` | Jogador automático usado nos testes de balanceamento |
| `docs/DESIGN.md` | Análise, arquitetura, modelo de dados, plano e riscos |

## Papéis e caminhos

Cada personagem tem uma especialidade só dele (congelar, explodir, puxar, gerar ouro...) e três caminhos: **Dano**, **Especialidade** e **Apoio**. Como em Bloons TD 6, só dois podem ser abertos: um vai até o nível 4, o outro para no 2. As regras ficam em `upgradeBlock` (`sim.js`) e `PATHS` (`data.js`); chefes não são movidos nem finalizados, e cada empurrão no mesmo inimigo rende menos que o anterior. Os três secretos têm supremas que mudam uma regra da partida por alguns segundos (`rule` em `heroes.js`, `g.rules` em `sim.js`).
