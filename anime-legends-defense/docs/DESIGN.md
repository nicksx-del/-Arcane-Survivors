# Anime Legends Defense — análise e plano técnico

## 1. Análise crítica do pedido
O documento descreve anos de trabalho de um estúdio. O risco principal não é técnico: é construir meta-jogo (gacha, equipamentos, passivas) sobre uma partida que ainda não se provou divertida. Por isso só a Etapa 1 foi implementada. (Atualização: fases, coleção, esquadrão e invocação foram implementados depois, a pedido, em versão local e sem dinheiro real. O risco continua valendo.)

Mudanças recomendadas antes da Etapa 2 (ainda não aprovadas):

1. **Cinco camadas de evolução se sobrepõem.** Level, Ascension, Awakening, Evolution e Mastery → três: Nível, Ascensão (limites) e Despertar (inclui a mudança visual). Mastery vira cosmético e título.
2. **Loot box paga é proibida no Brasil** em jogo dirigido a menores ou com acesso provável por eles ([Lei 15.211/2025](https://www.gov.br/mj/pt-br/assuntos/noticias-1/mjsp-pede-a-anpd-que-monitore-jogos-eletronicos-com-caixas-de-recompensa-que-nao-implementaram-verificacao-de-idade/NotaTcnican55.pdf), em vigor desde 17/03/2026; a definição no art. 2º exige pagamento). Regra de design: **Gems nunca são vendidas**; monetização por compra direta de personagem, cosmético ou passe. Confirmar com advogado antes de qualquer venda.
3. **Poder de conta conflita com ranking.** Modos ranqueados usam atributos normalizados.
4. **Raridade deve mudar complexidade do kit, não multiplicar dano.** Senão a promessa de utilidade para Common não se cumpre.
5. **"Strongest" e "Highest HP" eram redundantes.** Definidos como: maior ameaça do tipo (dano ao núcleo) e maior vida atual.
6. **O pity e as chances** ficam em dados versionados e visíveis na tela de invocação.

## 2. Plataforma e engine

| Opção | A favor | Contra |
|---|---|---|
| **Web (JS + Canvas)** | Testável de ponta a ponta agora; abre no celular por link; a mesma simulação roda no servidor | Co-op, contas e anti-trapaça exigem backend próprio; monetizar e distribuir é mais difícil |
| Godot 4 | Ótimo 2D, exporta para web, desktop e mobile, gratuito | Backend próprio; reescrever o que existe |
| Unity | Maduro em mobile, muitos serviços | Mais pesado; licença e build complexos para este tamanho |
| Roblox (Luau) | Co-op, servidor, salvamento e público de anime TD prontos | Gênero saturado; regras da plataforma; não testável neste ambiente; reescrita total |

**Recomendação: web para validar a diversão.** É uma escolha de protótipo, não do produto final. Se o alvo for Roblox (onde este gênero tem mais público e o co-op sai quase de graça), decidir **antes** da Etapa 2: dados e balanceamento migram, código não.

## 3. Arquitetura

```
entrada (ui) ──comando──▶ sim.command(estado, cmd) ──▶ {ok} | {erro}
relógio ───────────────▶ sim.step(estado, 1/60)  ──▶ estado + eventos ──▶ render / áudio
                          data.js (somente leitura)
```

- Simulação sem DOM, com seed e passo fixo. No co-op, o servidor (Node) roda o mesmo código, valida comandos e é a autoridade; clientes enviam intenções, nunca estado.
- Estado da partida é JSON puro (serve para reconexão e replay).
- Todo número de balanceamento está em `data.js`; limites de atributos em `LIMITS`.

| Sistema | Situação |
|---|---|
| Combat, Character, Enemy, Wave, Path, Ability, UI | Feito no escopo da Etapa 1 |
| Economy | Só ouro da partida |
| Save | Só o recorde local |
| Equipment, Passive, Summon, Progression, Mission, Audio, Multiplayer | Não iniciados |

## 4. Modelo de dados (Etapas 2 e 3)

```ts
CharacterDef  { id, name, rarity, role, job, element, faction, baseStats, attack, ult, passive, paths[3][4] }
OwnedCharacter{ defId, level, ascension, awakening, fragments, passiveId?, gear: {weapon?, armor?, accessory?, relic?} }
ItemDef       { id, slot, rarity, main: Modifier, secondaryPool: Modifier[], effects: Effect[] }
OwnedItem     { uid, defId, level, secondaries: Modifier[] }
PassiveDef    { id, rarity, weight, effects: Effect[] }
Modifier      { stat, mul?, add? }
Effect        { on: 'hit'|'kill'|'ult'|'waveStart', if?: Condition, do: Action }   // sinergias emergentes
Banner        { id, version, pool: [{defId, weight}], pity: {rarity, at}, startsAt, endsAt }
Account       { schema, level, xp, wallet: {gems, essence, materials, relicDust}, characters[], items[], history[], missions[] }
```

Equipamentos e passivas usam o mesmo `Effect`, para mudar comportamento e não só números. Exemplos: arma que converte 40% do dano físico no elemento do portador; passiva em que matar um inimigo marcado carrega a suprema de um aliado.

**Economia** (fonte → uso): Gems (missões, primeiras vitórias → invocação) · Essence (fases repetíveis → nível) · Fragments (duplicatas, eventos → despertar) · Materials (dungeons → fabricação) · Relic Dust (chefes → relíquias). Ouro existe só dentro da partida.

## 5. Plano de implementação

| Etapa | Entrega | Critério para avançar |
|---|---|---|
| 1 ✅ | Partida completa | **Teste com 5 pessoas: ao menos 3 pedem para jogar de novo** |
| 2 | Coleção, níveis, escolha de esquadrão, 3–5 personagens (inclui Summoner), áudio | Duas composições diferentes vencem |
| 3 | Servidor de conta, invocação, equipamentos, passivas, inventário, economia | Simulação de 30 dias sem inflação |
| 4 | Mundos, chefes, Story, Infinite, Challenge, Boss Rush, Dungeon, Nightmare | Cada modo pede uma estratégia diferente |
| 5 | Co-op até 4, reconexão, rankings, eventos | 100 partidas de co-op sem dessincronia |

## 6. Riscos

| Risco | Mitigação |
|---|---|
| Escopo | Portões acima; nada de meta-jogo antes do teste com pessoas |
| Balanceamento | Testes com bot (`tools/bot.js`). O bot não é um jogador: dificuldade real é desconhecida |
| Save e gacha no cliente são editáveis | Aceito enquanto o jogo for local e gratuito. Venda ou co-op exigem levar `meta.js` para um servidor autoritativo |
| Legal (loot box, idade, LGPD) | Item 1.2; revisão jurídica antes de contas e vendas |
| Arte e animação | Heróis e inimigos vêm de folhas de arte, com um desenho por inimigo e movimento por código; animação quadro a quadro é o maior custo futuro |
| Telas pequenas | Toque duplo para posicionar; falta testar em aparelhos reais |
| Determinismo entre máquinas | Servidor é a autoridade; clientes não precisam bater bit a bit |

## 7. Regras atuais de combate
- Físico é reduzido por armadura (`100/(100+armadura)`), penetração reduz a armadura; mágico usa resistência mágica; queimadura ignora ambos.
- Marca: +10% de dano recebido, revela invisíveis; Kaito soma +60%; Haru propaga.
- Auras não acumulam. Até 2 cópias por personagem. Lacaios invocados não dão ouro.
- Voadores seguem a rota tracejada; Kaito e Ryuji não os alcançam.
- Cada fase tem uma regra (santuários, nevasca, erupções, névoa, ventania, fenda) e um minichefe na metade, com um único truque (invoca, escudo, grito, invisível, voa ou se divide).
- Rotas longas com voltas e cruzamentos (cantos arredondados em `stages.js`); voadores usam atalhos próprios (`air`). Menu de pausa: opção "Dinheiro infinito" (ouro da partida; a partida continua valendo cristais).
- Nota da fase de F a SSS pela vida restante do núcleo (`rankOf` em `meta.js`); estrelas seguem só para heróis repetidos.
- Invocação: Raro 30%, Épico 47,5%, Lendário 20%, Mítico 2%, Secreto 0,5%. Lendário garantido em 10, Mítico em 90, Secreto em 200. Perdeu o 50/50 do destaque, o próximo da mesma raridade é ele.
- Cada invocação dá 1 ponto (150 = escolher um herói do destaque). Repetido dá estrela e fragmentos; a loja vende quem falta, menos Secretos. 3★ carrega a suprema 25% mais rápido; 5★ dá aura e título.
- Missões diárias (data local do aparelho, sem servidor) e um desafio de função por fase (+200, uma vez).
