# Maykim do Grau

Maykim acelera e troca de direção mais rápido, avança com dois toques para frente e ameaça o adversário no ar. A forma normal tem 33 entradas, com a mesma distribuição por categoria do Pedro Berranteiro. A aba Ursão Supremo acrescenta os comandos da transformação.

| Golpe | Teclado padrão | Resultado |
| --- | --- | --- |
| Giro do Grau | E, frente, E | O soco forte precisa acertar para sair o chute giratório. |
| Bicicleta Voadora | Pule e pressione D no ar | Chute aéreo com avanço e derrubada. |
| Grau Relâmpago | Frente, frente, S | Cancela a arrancada em um chute médio. Abre continuação ao acertar. |
| Joelhada do Grau | Segure frente + S | Intercepta aproximações com uma joelhada. |
| Contramão | Segure trás + W | Gancho curto para responder ao avanço. |
| Rasteira de Garagem | Segure ↓ + A | Varre o chão com o calcanhar. |
| Subida de Giro | ↓, frente, Q | Lança o adversário e permite seguir com um pulo após o acerto. |
| Freio de Mão | S, trás, W | Confirme o chute médio para ligar o gancho. |
| Troca de Marcha | Q, Q, S | Soco de abertura, joelhada e golpe de fechamento. |
| Curva Fechada | W, ↓, E | Soco médio, rasteira e chute giratório. |
| Giro Aéreo | ↓, frente, Q, pulo, Q, W | Lançamento com dois golpes aéreos. |
| Chave de Pista | Segure frente + E | Agarrão de perto. O alvo pode escapar com defesa + soco fraco no início da captura. |
| Descarga do Grau | ↓, trás, D com 100 de energia | Descarga rasteira que lança. |
| Fúria do Ursão | Automática com a Fúria cheia | Transforma Maykim no Ursão Supremo. |
| No Embalo | Passiva do Grau Relâmpago | O acerto concede quatro pontos de energia adicionais. |
| Grau Supremo | Segure defesa e pressione F + G com 100 de energia | Moto espectral e chute descendente. Pode ser defendido em pé. |

A defesa do perfil principal usa Shift esquerdo por padrão. Frente acompanha o lado do adversário. No controle, volte o analógico ao centro entre os dois toques. O jogo mostra os comandos conforme o remapeamento no guia interativo e na pausa.

## Ursão Supremo

Maykim se transforma automaticamente quando a barra de Fúria chega a 100%. Se estiver no ar, atordoado ou terminando um golpe, a barra cheia aguarda a primeira oportunidade para a transformação. Ela consome a Fúria e dura 20 segundos de combate. O Ursão anda com peso, rola com dois toques de direção, tem um salto mais baixo e usa a bengala para segurar espaço. Pelúcia Blindada reduz o dano recebido em 20% e acrescenta 1,4 ponto de Fúria por ponto de vida perdido. O retrato do campeão muda e a barra rosa mostra o tempo restante.

| Golpe | Teclado padrão do P1 | Resultado |
| --- | --- | --- |
| Patada, Patada Giratória, Bengalada | Q, W, E respectivamente | Ataques de mão curta, giro e alcance longo da bengala. |
| Pisão, Barrigada, Rasteira | A, S, D respectivamente | Impacto baixo, choque de corpo com avanço e ataque que derruba. |
| Bengalada Suprema | ↓, frente, E ou F | O impacto da bengala derruba os adversários no chão dentro da área. |
| Rolo Compressor | Frente, frente, W ou G | Avança em forma de bola e empurra o oponente. |
| Terremoto de Pelúcia | ↓, frente, D | Pequeno salto e queda sentada com impacto nos dois lados. |
| Tranco de Pelúcia | Q, W, E | A Patada abre a sequência de Barrigada e Bengalada quando acerta. |
| O Despertar do Ursão | ↓, frente, frente, E ou segure defesa e aperte F + G | Cena de salto e impacto com a bengala. A sequência aceita até 1 segundo no total e até 0,4 segundo entre os toques. Um comando concluído nos últimos instantes da entrada ou da recuperação fica na fila por até 14 frames. A forma termina após a cena. |

Frente é sempre a direção do oponente. Com 100 de energia, a forma humana ainda pode usar o Grau Supremo em defesa + F + G. A transformação é decidida pelo anfitrião nas partidas online. Em duplas, o tempo continua diminuindo quando Maykim vai para a reserva.

### Sprites da transformação

Cinco atlas PNG transparentes de 1536 × 1024 somam 30 poses da forma Ursão. A engine mantém pivôs para apoiar as patas no chão, espelha as poses conforme o lado do adversário e desenha as ondas, a poeira e os arcos cor-de-rosa pelo sistema de partículas.

- [Locomoção terrestre](game/frames/2-urso-ground.png) reúne duas guardas em repouso, três passadas e recuo com a bengala.
- [Rolamento e salto](game/frames/2-urso-air.png) reúne o encolhimento, duas orientações da bola de pelúcia, subida, descida e pouso.
- [Golpes básicos](game/frames/2-urso-strike.png) reúne os seis contatos dos botões Q/W/E e A/S/D.
- [Defesa e reação](game/frames/2-urso-react.png) reúne defesa em pé e agachada, recuo de dano, queda, levantar e preparação com a bengala.
- [Especiais e Ultra](game/frames/2-urso-power.png) reúne bengala levantada, impacto no solo, salto encolhido, queda sentada, concentração e ataque descendente.

A produção usou o ImageGen integrado com a ficha visual enviada e o sprite humano de Maykim como referências. O prompt comum definiu rosto humano visível no capuz, pelúcia rosa, barriga bege, bengala de madeira com anel de latão, vista de três quartos para a direita e seis poses de corpo inteiro por folha, com alfa verdadeiro. As sequências acima foram solicitadas separadamente. Os atlas de golpes e defesa receberam uma edição de fundo para limpar os vãos e contornos.

## Arte

Os três atlas anteriores têm 1920 × 1120, com seis células de 640 × 560 em cada. Os dois novos atlas PNG têm 1536 × 1024, seis poses cada e pivôs por pose para alinhar os pés. A arte da moto e do caminhão segue nos dois especiais.

- [Movimentação](game/frames/2-maykim-motion.png) reúne preparação, arrancada, passada de corrida, transição, pulo e pouso.
- [Técnicas](game/frames/2-maykim-techniques.png) reúne preparação, extensão e recuperação do giro e da bicicleta.
- [Agarrão e finalização](game/frames/2-maykim-finish.png) reúne rasteira, joelhada, captura, preparação, chute descendente e aterrissagem.
- [Arrancada e contra-ataque](game/frames/2-maykim-footwork.png) acrescenta o primeiro passo com a guarda alta, recuo, freada, preparação do gancho, contato do gancho e soco ascendente. A Subida de Giro passa a exibir esse soco na janela ativa do lançador.
- [Grau Supremo](game/frames/2-maykim-supreme.png) reúne preparação, arrancada, salto, suspensão, chute descendente e pouso. A animação usa a contagem de frames do supremo. Fumaça de pneu, eletricidade no calcanhar e moedas no pouso usam o pool de VFX da arena.

A ferramenta ImageGen integrada criou os novos atlas usando `2-hd-guard.webp` para a aparência e `2-maykim-finish.png` para o estilo e o enquadramento. Os novos PNGs têm transparência nas bordas. O Canvas desenha os rastros elétricos usando pontos de referência das mãos, joelhos e pés, com espelhamento automático pelo lado do adversário. O rastro da arrancada usa a pose do atlas.

## Validação

- As 46 demonstrações das duas formas passaram no Chrome. As 38 com contato exibiram pelo menos três quadros distintos. O Grau Supremo exibiu sete quadros e O Despertar do Ursão exibiu seis, com a pancada da bengala no mesmo quadro do impacto. A Chave de Pista passou a exibir captura, tração, projeção e recuperação.
- O Despertar saiu com toques espaçados de 200 ms, dos dois lados da arena, pela rota do controle e com o atalho de defesa. O teste também confirmou a fila no fim da transformação e na recuperação da Patada, a sequência fora do alcance e a rejeição de direções erradas ou atrasadas. Uma sala Chrome e Edge confirmou o dano, o retorno à forma humana e o choque contra Pedro.
- As 13 entradas do Ursão foram exercitadas no guia. Tranco de Pelúcia confirmou três impactos. Pelúcia Blindada reduziu um dano de referência de 11 para 8,8 e carregou Fúria. A forma encerrou após 1200 passos fixos. Em duplas, uma troca de cinco segundos devolveu 10 dos 15 segundos restantes ao titular. O encontro entre O Despertar do Ursão e O Último Berrante acertou os dois campeões.
- Em sala local com Chrome e Edge, o convidado ativou a transformação e O Despertar do Ursão. Os dois lados desenharam o novo atlas, concordaram com 33,55 pontos de dano e voltaram à forma humana no fim da cena.
- O Chrome confirmou a paridade das 33 entradas em cada categoria do guia e executou 16 demonstrações, incluindo os combos próprios, os dois especiais e o Grau Supremo. Conferi a transparência dos dois atlas e a escolha das poses de arrancada, recuo, freada e lançador.
- Em uma sala local, o convidado no Edge acionou o Grau Supremo com o Chrome como anfitrião. Os dois navegadores desenharam as seis poses da cena e registraram os mesmos 30,8 pontos de dano. O roteiro antigo de regressão usa a função removida `combat2.selected()`. A verificação da sala usou a interface atual.

## Prompts de produção

### Arrancada, contra-ataque e Grau Supremo

> Create a runtime sprite atlas for the user's original Arena MilkShake fighter Maykim do Grau. Reference 1 locks exact facial likeness, heavy broad rounded build, short tightly curled hair, dark beard, tan skin, navy tee and small original white chest marking, charcoal trousers and black trainers with white soles. Reference 2 locks realistic painted rendering, camera, and isolated full-body pose layout. Use TRUE transparent alpha. Precisely 3 columns by 2 rows of SIX isolated complete full-body sprites in equal cells, read in row-major order; generous transparent gutters between figures, all footwear and hands completely inside their cells, consistent head size and anatomy. Fighter oriented toward the RIGHT in three-quarter side view. Same balanced studio illumination and clothing throughout. Landscape aspect ratio 3:2. No text, grid, shadows, visual effects, props, background or other people. Output the sheet only.

> Combat footwork and counter atlas. Top row left to right: (1) weight shifts into a low forward guarded stance, lead foot lifted just off ground ready to step and both fists high; (2) retreating guard, sharply leaning back with front foot light and rear leg taking load, hands guarding; (3) braking after a sprint, torso still forward, heel digs in, feet staggered, hands returning to guard. Bottom row left to right: (4) left shoulder recoils back and hands shift to chamber a compact rotating boxing hook; (5) same fighter driving one distinctive bent-arm rightward hook across his chest with the other hand guarding, torso visibly rotated; (6) full upward uppercut rising onto the ball of his rear foot, fist leads above the head and knees extending. Every single pose is anatomically plausible, expressive and unmistakably different. Feet of grounded poses sit at a shared local baseline.

> Supreme move cinematic atlas. Top row left to right: (1) compressed preparation with clenched fists low near waist and bent knees, chin down and fiercely focused; (2) strides to the right with both hands raised forward in a loose motorcycle-handlebar gesture, still running on his feet, entirely alone with no actual object; (3) rightward aerial ascent with body angled diagonally up and both knees tightly tucked, arm guards head. Bottom row: (4) jump apex facing right, one leg chambered high with heel above hip and the hands balancing; (5) fully extended acute diagonal RIGHT and DOWN heel strike toward floor, one leg outstretched visibly downwards with the other knee folded, entire figure airborne and expressive; (6) landing with planted sneakers, deep compressed knees, one fist guarding and opposite hand balanced forward. All six belong to the same continuous acrobatic sequence. Maintain body bulk and clothes. Airborne poses also maintain character anatomy and all limbs inside their individual cells.

### Movimentação

> Use case: identity-preserving production sprite sheet. Source images are identity and art references for Maykim do Grau, a user-owned 2D fighter. Draw a 3-column by 2-row tightly organized animation atlas of exactly SIX unique full-body cutouts, with one complete pose per equal cell. Row-major sequence: (1) acceleration preload, hips back, knee bent, front guard pulled in; (2) dynamic forward accelerating stride, right lead knee high, left foot pushing off, body tilted modestly forward; (3) forward sprint passing pose, opposite limbs and close guard; (4) long recovery stride with shoes planted, body still in rightward motion; (5) jump launch, both bent arms guarding and tightly tucked knees clearly leaving ground; (6) landing crouch, both knees absorbing weight, one fist guarding. Every pose faces RIGHT in consistent profile-three-quarter view. Same exact round broad body, facial identity, short tightly curled dark hair, trimmed full beard, navy T-shirt with tiny original white chest lettering, charcoal loose trousers, black low-top white-sole trainers, warm skin, painterly-realistic rendering and lighting as references. Each head, hand and shoe completely inside its own cell, large consistent 80% cell height body scale, comfortable transparent gutters on all sides, all grounded poses rest at the same cell-local sole baseline. Jump uses matching overall character scale. Genuine TRANSPARENT alpha everywhere outside figures. No visible grid, no type labels, no added props, no shadows, no effects, no energy. Wide landscape sheet with each individual cell square as much as possible. Each pose must look distinct when played in sequence.

### Técnicas

> Use case: identity-preserving game sprites. Create an animation atlas of exactly SIX equally sized isolated cutouts, precisely THREE columns × TWO rows, equal cells, every figure fully in own cell including extended toes. The user-owned game character Maykim do Grau references determine his exact round broad build, facial features, short tight dark curls, low beard, dark navy T-shirt with tiny original white chest lettering, loose black charcoal trousers, black trainers with white soles, warm skin and painterly realistic fighting-game art. All poses are oriented toward screen RIGHT from consistent profile 3/4, same art and body scale. Row 1 left-to-right: (1) winding up a grounded spinning kick with arms drawing in and a bent chambered leg, one solid support sneaker; (2) full extension of the horizontal spinning kick, with distinctive over-the-shoulder head and leg pointed to screen right; (3) withdrawing extended kick, heel pulled back, recovering to wide grounded stance. Row 2: (4) explosive acrobatic bicycle-jump preparation, weight loaded and a bent knee lifting; (5) midair bicycle kick with full extended leading sneaker striking right and up and arms open for balance, entire clean silhouette; (6) descending bicycle kick recovery, both knees folding in, arms recoiling into guard. Artwork fills around 75–80% of cell height per pose with consistent size and generous transparent gutters, grounded soles along shared local baseline. Genuine transparent RGBA background. No words, numbering, panel lines, no cast shadow, no weapons, no motorcycle and no visual magic, because energy is drawn independently in the game. Wide sheet. Focus on continuous anatomical weight and consistent likeness.

### Agarrão e finalização

> Use case: identity-preserving production animation sprite atlas for Maykim do Grau, user-owned fighting-game character. Input images both lock his exact appearance and existing realistic painterly game art. Create exactly SIX separate full-body poses in an EXACT 3-column by 2-row grid of equal cells, 1536×1024 landscape if possible. Every limb stays in its cell, with plenty of TRANSPARENT gutters and genuine RGBA alpha outside the character. Row 1 left to right: (1) weight low in a sliding sweep to the RIGHT, right heel extended low along an implied floor and left knee bends, grounded sporting crouch; (2) explosive rising knee to the RIGHT with left planted sneaker, right knee raised to chest, fists protecting face; (3) reach into a clinch to the RIGHT with both hands, low wide stance and both sneakers visible. Row 2: (4) cinematic acceleration charge, crouched fighter with fists drawn to ribs, body coils forward like a sprinter about to launch, strong facial expression; (5) large jumping downward heel strike aimed RIGHT, raised leg is coming down diagonally and opposite leg tucked beneath, one fist protecting head; (6) landing recovery, planted staggered sneakers and bent knees, chin raised and one fist returning to guard. Each face and torso consistently faces RIGHT in the same horizontal 3/4 angle, exact curly black hair, beard, very broad heavyset body, dark navy T-shirt with tiny white chest lettering as input, charcoal loose pants, black and white low-top sneakers, warm skin tone, same game shading. Relative scale consistent, grounded pose soles at common local baseline, silhouettes fill about 78–85% cell height. No shadows, no grid lines, no text, no motorcycle, no opponent, no lightning, no energy, no scene; all visual effects are composited separately in the game.
