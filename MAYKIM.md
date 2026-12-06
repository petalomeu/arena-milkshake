# Maykim do Grau

Maykim acelera e troca de direção mais rápido, avança com dois toques para frente e ameaça o adversário no ar. **Investida do Grau**, **Tio Patinhas** e **Corte de Giro** continuam disponíveis.

| Golpe | Teclado padrão | Resultado |
| --- | --- | --- |
| Giro do Grau | E, frente, E | O soco forte precisa acertar para sair o chute giratório. |
| Bicicleta Voadora | Pule e pressione D no ar | Chute aéreo com avanço e derrubada. |
| Grau Relâmpago | Frente, frente, S | Cancela a arrancada em um chute médio. Abre continuação ao acertar. |

Frente acompanha o lado do adversário. No controle, volte o analógico ao centro entre os dois toques. O jogo mostra os comandos conforme o remapeamento no guia interativo e na pausa.

## Arte

Os dois atlas PNG têm 1920 × 1120, com seis células de 640 × 560 em cada. As poses usam a mesma referência de ancoragem. A arte original dos especiais continua nas duas habilidades originais.

- [Movimentação](game/frames/2-maykim-motion.png) reúne preparação, arrancada, passada de corrida, transição, pulo e pouso.
- [Técnicas](game/frames/2-maykim-techniques.png) reúne preparação, extensão e recuperação do giro e da bicicleta.

A ferramenta ImageGen integrada criou as duas folhas com referência nas poses originais `2-hd-guard.webp` e `2-hd-idle.webp`. Os encaixes e o alfa foram preparados para os atlas do jogo. As faíscas e os rastros lilases são desenhados pela engine.

## Prompts de produção

### Movimentação

> Use case: identity-preserving production sprite sheet. Source images are identity and art references for Maykim do Grau, a user-owned 2D fighter. Draw a 3-column by 2-row tightly organized animation atlas of exactly SIX unique full-body cutouts, with one complete pose per equal cell. Row-major sequence: (1) acceleration preload, hips back, knee bent, front guard pulled in; (2) dynamic forward accelerating stride, right lead knee high, left foot pushing off, body tilted modestly forward; (3) forward sprint passing pose, opposite limbs and close guard; (4) long recovery stride with shoes planted, body still in rightward motion; (5) jump launch, both bent arms guarding and tightly tucked knees clearly leaving ground; (6) landing crouch, both knees absorbing weight, one fist guarding. Every pose faces RIGHT in consistent profile-three-quarter view. Same exact round broad body, facial identity, short tightly curled dark hair, trimmed full beard, navy T-shirt with tiny original white chest lettering, charcoal loose trousers, black low-top white-sole trainers, warm skin, painterly-realistic rendering and lighting as references. Each head, hand and shoe completely inside its own cell, large consistent 80% cell height body scale, comfortable transparent gutters on all sides, all grounded poses rest at the same cell-local sole baseline. Jump uses matching overall character scale. Genuine TRANSPARENT alpha everywhere outside figures. No visible grid, no type labels, no added props, no shadows, no effects, no energy. Wide landscape sheet with each individual cell square as much as possible. Each pose must look distinct when played in sequence.

### Técnicas

> Use case: identity-preserving game sprites. Create an animation atlas of exactly SIX equally sized isolated cutouts, precisely THREE columns × TWO rows, equal cells, every figure fully in own cell including extended toes. The user-owned game character Maykim do Grau references determine his exact round broad build, facial features, short tight dark curls, low beard, dark navy T-shirt with tiny original white chest lettering, loose black charcoal trousers, black trainers with white soles, warm skin and painterly realistic fighting-game art. All poses are oriented toward screen RIGHT from consistent profile 3/4, same art and body scale. Row 1 left-to-right: (1) winding up a grounded spinning kick with arms drawing in and a bent chambered leg, one solid support sneaker; (2) full extension of the horizontal spinning kick, with distinctive over-the-shoulder head and leg pointed to screen right; (3) withdrawing extended kick, heel pulled back, recovering to wide grounded stance. Row 2: (4) explosive acrobatic bicycle-jump preparation, weight loaded and a bent knee lifting; (5) midair bicycle kick with full extended leading sneaker striking right and up and arms open for balance, entire clean silhouette; (6) descending bicycle kick recovery, both knees folding in, arms recoiling into guard. Artwork fills around 75–80% of cell height per pose with consistent size and generous transparent gutters, grounded soles along shared local baseline. Genuine transparent RGBA background. No words, numbering, panel lines, no cast shadow, no weapons, no motorcycle and no visual magic, because energy is drawn independently in the game. Wide sheet. Focus on continuous anatomical weight and consistent likeness.
