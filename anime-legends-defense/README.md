# Anime Legends Defense (protótipo)

Tower defense anime no universo ECLIPSE. 6 fases com chefe, 28 heróis e torres, 10 categorias de inimigo, invocação com cristais ganhos jogando, coleção e esquadrão de 6. O progresso fica no navegador (`localStorage`).

```
npm start     # http://localhost:8080 (módulos ES não abrem via file://)
npm test      # simulação + balanceamento (Node 22, sem dependências)
```

| Arquivo | Conteúdo |
|---|---|
| `src/data.js` | Heróis, torres, inimigos e seus números |
| `src/stages.js` / `src/themes.js` | Fases (rota, ondas, dificuldade) e a aparência de cada uma |
| `src/meta.js` | Invocação, garantias, recompensas, esquadrão e progresso salvo (sem DOM) |
| `src/hub.js` / `src/sheet.js` | Telas de fases, invocação e coleção; ficha de herói |
| `src/combat.js` | Atributos, alvo, dano, status |
| `src/sim.js` | Estado, comandos, ondas, chefe (determinístico, sem DOM) |
| `src/render.js` / `src/ui.js` / `src/icons.js` | Cenário e heróis em canvas, HUD, entrada, ícones |
| `src/fx.js` | Efeitos: ataque de cada herói, impactos por elemento, mortes e supremas (só lê eventos) |
| `src/sprites.js` / `assets/` | Quadros idle, ataque e suprema e retratos, recortados da folha de arte |
| `tools/bot.js` | Jogador automático usado nos testes de balanceamento |
| `docs/DESIGN.md` | Análise, arquitetura, modelo de dados, plano e riscos |
