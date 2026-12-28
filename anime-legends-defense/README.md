# Anime Legends Defense (protótipo, Etapa 1)

Tower defense anime no universo ECLIPSE. 1 arena, 6 personagens, 10 categorias de inimigo, 1 chefe com 3 fases, 15 ondas.

```
npm start     # http://localhost:8080 (módulos ES não abrem via file://)
npm test      # simulação + balanceamento (Node 22, sem dependências)
```

| Arquivo | Conteúdo |
|---|---|
| `src/data.js` | Personagens, inimigos, ondas, mapa e todos os números de balanceamento |
| `src/combat.js` | Atributos, alvo, dano, status |
| `src/sim.js` | Estado, comandos, ondas, chefe (determinístico, sem DOM) |
| `src/render.js` / `src/ui.js` / `src/icons.js` | Cenário e heróis em canvas, HUD, entrada, ícones |
| `src/sprites.js` / `assets/` | Quadros idle, ataque e suprema e retratos, recortados da folha de arte |
| `tools/bot.js` | Jogador automático usado nos testes de balanceamento |
| `docs/DESIGN.md` | Análise, arquitetura, modelo de dados, plano e riscos |
