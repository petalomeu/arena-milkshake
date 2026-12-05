# Animação de Pedro Berranteiro

## Implementação

Usei as referências anexadas para avaliar transferência de peso, leitura da preparação, continuidade, posição dos rastros e montagem do supremo. A produção usa o desenho, o figurino e os efeitos da Arena MilkShake.

| Sistema | Alteração |
| --- | --- |
| Poses | O seletor amostra preparação, contato, extensão e recuperação usando os frames do golpe. Nas ligações confirmadas, começa na pose de preparação avançada. No chão, a passada avança pela distância percorrida e há poses curtas de freio, virada e absorção da aterrissagem. |
| Contato | O anfitrião identifica a região com maior sobreposição entre a hitbox e o corpo ou a cabeça. A região baixa da caixa do corpo representa as pernas. A interseção fornece o centro das faíscas. A direção acompanha a face do atacante e o evento indica se o golpe chegou pelas costas. O ataque do Pedro mantém seu quadro ativo até terminar o hitstop compartilhado. |
| Reação | Cabeça e costas usam o quadro HD de dano. Tronco usa uma pose baixa de absorção seguida de retomada da guarda. Pernas usam a base baixa do pisão e a preparação do gancho. Recuo no ar aproveita a silhueta aérea disponível. A pose se apoia no estado e na altura reais do lutador. |
| VFX | Rastros dourados usam amostras de punho, pé, joelho e ombro. As amostras se acumulam nas coordenadas da arena, preservando o rastro ao avançar. Golpes fortes ganham antecipação localizada. Faíscas, ondas de choque, poeira e pós-imagens usam os pools existentes. Pós-imagens do Pedro reutilizam a pose desenhada com o mesmo pivô. |
| Supremo | Após aceitar a ativação, o enquadramento aproxima o rosto e o berrante, abre para mostrar o alvo no avanço do touro e volta ao enquadramento normal na recuperação. Um choque de supremos mantém ambos no quadro. As poses de sacar, soprar e baixar o berrante acompanham a linha do tempo autoritativa. |

A preferência de movimento reduzido mantém o enquadramento de luta durante a cena do supremo. O hitstop continua em 2, 4, 5 ou 6 ticks, de acordo com a intensidade, com um tick a menos quando há bloqueio. A pose congelada é informação visual no snapshot existente. O convidado recebe o ponto e a região pelo evento de impacto existente.

## Inventário e lacunas

- A corrida agora usa quatro poses de `game/frames/0-pedro-run-flow.png` em ciclo por distância, com contato, apoio, impulso e contato seguinte. A folha 640 × 640 usa células de 320 × 320 e pivô (160, 290). O ImageGen integrado usou `run-lean.png` e `run-stride.png` como referências com este pedido: manter o mesmo rosto, boné, corrente, camiseta azul, calça e tênis; desenhar a chegada do calcanhar, a passagem do peso, a saída pelo pé de apoio e a passada seguinte; manter a perspectiva de três quartos, pés visíveis e transparência em todas as células.
- `art/pedro/` contém 36 desenhos de produção, empacotados nos atlas `0-pedro-movement`, `0-pedro-techniques`, `0-pedro-gestures` e `0-pedro-special`. A passada tem apoio e passagem. Há inclinação e passada de corrida, guarda, jab, joelho recolhido, chutes estendidos, gancho, ombrada, pisão, agarrão, recuperação segura e uma reação aérea.
- `0-hd-*` e `0-sequence-*` fornecem poses alternativas de luta, agachamento, salto, dano, queda, recuperação, captura com berrante e sopro. `bull.webp` é a silhueta original do touro e recebe uma cópia dourada em cache. O atlas atual tem uma reação corporal própria de recuo, mas faltam as deformações anatômicas desenhadas de cabeça, abdômen, perna e costas.
- A engine desenha faíscas, arcos, ondas, poeira, luz, rastros e pós-imagens. Para representar a continuidade das articulações, a troca do pé de apoio, a torção do peito, o desenrolar do laço ou os cascos do touro, são necessários novos desenhos. Os quadros abaixo são o inventário de produção pendente.

## Especificação de produção

**P** = personagem em PNG RGBA **1024 × 1024**, frente em ¾ voltada à direita, pivô do solo **(512, 930)**. Preserve o mesmo volume, roupa e altura do atlas. O pivô continua sendo a projeção do centro da base em poses aéreas. Anote o pé de apoio, o punho, o calcanhar, a ponta da bota e o bocal do berrante como pontos por frame. Os frames são numerados na ordem de exibição. Um tick equivale a 16,67 ms. As durações são janelas visuais e seguem os tempos do golpe na simulação.

**Camadas** — L1 piso, sombra e poeira distante. L2 aura, pós-imagem e presença espectral atrás dos campeões. L3 Pedro, adversário e objetos segurados. L4 rastro à frente do membro, faíscas e fragmentos de contato. L5 interface existente.

### Locomoção e transições

| Recurso e finalidade | Frames a desenhar | Âncora, duração, ativação e camada |
| --- | --- | --- |
| Pedro · guarda neutra, respiração e virada | **6 P**. 1 base de guarda. 2 costelas sobem, pés parados. 3 punhos ajustam distância. 4 peso volta ao centro. 5 pé traseiro inicia pivô. 6 quadril completa a troca do lado de apoio. | Pivô P e sola apoiada fixa. 1–4 em ciclo de 48 ticks, 5–6 em 6 ticks quando muda o lado em repouso. L3. |
| Pedro · passada à frente e recuo | **8 P**. 1 calcanhar dianteiro toca. 2 joelho recebe o peso. 3 pé traseiro passa o centro. 4 novo pé se planta. 5 pé de trás busca apoio no recuo. 6 peso transfere para trás com guarda elevada. 7 pé dianteiro desliza curto. 8 base reabre. | Pivô P mais sola de apoio por quadro. 1–4 e 5–8 são ciclos por distância de 77 unidades, cerca de 17–24 ticks por passada. Ative ao andar para frente e para trás, respectivamente. L3. |
| Pedro · saída da corrida, passada e freio | **7 P**. 1 inclina pela bacia flexionando o joelho. 2 empurra com a ponta dos dedos do pé. 3 voo baixo com braços em guarda. 4 sola dianteira recebe o chão. 5 quadril passa sobre a sola. 6 pé faz a frenagem. 7 corpo se recompõe com punhos altos. | Pivô P e sola que recebe carga. Partida 1–2 por 4–6 ticks, ciclo 3–5 por 105 unidades, freio 6–7 por 6 ticks após reduzir a passada. L3, poeira L1. |
| Pedro · salto e aterrissagem | **8 P**. 1 compressão. 2 extensão sobre a ponta da bota. 3 joelhos sobem no início da trajetória. 4 ápice compacto. 5 bota procura o chão. 6 sola toca. 7 joelhos e bacia absorvem a queda. 8 guarda retoma. | Pivô P no arco físico. 1–2 até 3 ticks de partida visual sem atrasar o pulo. 3–5 pela velocidade vertical. 6–8 em 6–9 ticks desde o primeiro contato com o chão. L3. |

### Ataques e encadeamentos

| Recurso e finalidade | Frames a desenhar | Âncora, duração, ativação e camada |
| --- | --- | --- |
| Pedro · jab e direto curto | **7 P**. 1 guarda com cotovelo atrás. 2 mão começa a sair do ombro. 3 cotovelo passa o peito. 4 punho na extensão de contato. 5 extensão perde força. 6 antebraço recolhe curto. 7 mão reassume guarda. | Pivô P e centro do punho por quadro. 1–3 no startup, 4 no primeiro frame ativo, 5–7 na recuperação. Variar cadência usando a janela de cada soco. L3 e rastro L4. |
| Pedro · Investida/ombrada | **8 P**. 1 peso no pé traseiro. 2 tronco baixa pela cintura. 3 pé dianteiro alcança o piso. 4 ombro e caixa torácica passam sobre o joelho. 5 contato do ombro com base firme. 6 perna traseira acompanha. 7 passada curta de retomada. 8 guarda sobre os dois pés. | Pivô P, escápula e sola dianteira. 1–4 nos 12 ticks de preparação da Investida do Peão, 5 na entrada ativa, 6–8 na recuperação ou até o cancelamento confirmado. L3, rastro L4 e poeira L1. |
| Pedro · Chifre de Touro | **8 P**. 1 baixa o centro de gravidade. 2 mão desce à linha do quadril. 3 joelho e quadril iniciam extensão. 4 cotovelo sobe junto ao tronco. 5 punho cruza o arco no contato. 6 termina acima do ombro. 7 guarda baixa para cancelamento em salto. 8 guarda firme no retorno ao chão. | Pivô P, punho e pé de impulso. 1–4 nos 10 ticks de startup, 5 no primeiro tick ativo, 6–8 na recuperação; 7 liga ao salto confirmado. L3 e arco L4. |
| Pedro · Coice e retomada do pé | **9 P**. 1 abre a base. 2 planta o pé de apoio. 3 quadril inicia rotação desenhada. 4 joelho recolhe e adianta. 5 calcanhar alcança o ponto do coice. 6 perna se estende por completo. 7 joelho volta ao centro. 8 ponta da bota toca o piso. 9 base estabiliza. | Pivô P, calcanhar e sola de apoio. 1–4 nos 14 ticks de startup do Coice, 5–6 na faixa ativa e 7–9 na recuperação. L3 com arco L4; o rebote parte do impacto confirmado. |
| Pedro · Pisão da Boiada | **7 P**. 1 apoia o peso no pé traseiro. 2 joelho sobe. 3 planta da bota aponta ao chão. 4 quadril desce. 5 bota bate junto à linha do piso. 6 joelhos absorvem o choque. 7 recupera a base. | Pivô P e sola da bota ativa. 1–4 nos 16 ticks de startup, 5 no primeiro tick ativo, 6–7 na recuperação. Piso L1, corpo L3, onda e particulados L4. |
| Pedro e alvo · Laço do Peão | **9 P** do Pedro. 1 mão busca a corda. 2 cotovelo abre. 3 laço desenrola. 4 mão alcança o alvo. 5 corda tensiona. 6 pé pivota. 7 quadril passa à frente. 8 libera a corda. 9 mão volta à guarda. **6 P** do alvo. 1 surpresa. 2 tensão no tronco. 3 pés aliviam o chão. 4 costas acompanham a direção. 5 queda lateral. 6 contato com o piso. | Pivô P e ponto do pulso do Pedro; corda sai do punho à altura do tronco inimigo. Alvo preso usa seu próprio pivô. 1–4 na abertura, 5–7 durante a captura de 32 ticks, soltura no tick 24, quadro final durante a saída. L3 para ambos, corda L4, poeira L1. |

### Reações, queda e supremo

| Recurso e finalidade | Frames a desenhar | Âncora, duração, ativação e camada |
| --- | --- | --- |
| Pedro · reações de cabeça, tronco, pernas e costas | **4 P por região, 16 P**. Cabeça 1 impacto na face, 2 queixo recua, 3 ombros absorvem, 4 punhos voltam. Tronco 1 costelas recebem, 2 dobra na cintura, 3 bacia recebe carga, 4 base retoma. Pernas 1 joelho cede, 2 pé de apoio compensa, 3 centro abaixa, 4 reergue. Costas 1 escápula recebe, 2 tórax inclina para frente, 3 pé avança, 4 vira o olhar. | Pivô P e região atingida anotada. Quadro 1 durante hitstop, 2–4 na duração da reação já resolvida. Espelhar pelo sentido do contato. L3, faísca no ponto L4. |
| Pedro · lançamento, queda, aterrissagem e levantar | **9 P**. 1 quadril inicia elevação. 2 membros procuram equilíbrio. 3 ápice de costas. 4 prepara a queda. 5 ombro ou quadril recebe o piso. 6 bota e mãos acompanham o arrasto. 7 posição deitada. 8 joelho sob o corpo. 9 volta à guarda. | Pivô P e ombro de colisão com piso. Quadros 1–4 seguem a velocidade vertical no knockback, 5–6 na aterrissagem, 7–9 na janela de derrubada e recuperação. L3 e poeira L1. |
| Pedro · O Último Berrante, atuação para o close | **12 P**. 1 base firme após confirmar. 2 mão chega à cintura. 3 dedos fecham no berrante. 4 ferramenta sai da bainha. 5 cotovelo firma. 6 bocal encosta nos lábios. 7 peito enche de ar. 8 sopro inicial. 9 sopro pleno. 10 acompanha o touro com os olhos. 11 abaixa o berrante. 12 recompõe a guarda. | Pivô P, punho e bocal fixados no desenho. 1–7 antes do tick 61; 8–10 entre o sopro e o impacto no tick 180; 11–12 na volta até o tick 228. Corpo e instrumento L3, luz L2, onda L4. |
| Touro espectral · corrida e dissipação | **10 PNG RGBA 1024 × 768**. 1 chifres aparecem na névoa. 2 cabeça baixa. 3 casco anterior ergue. 4 anterior estende. 5 anterior toca. 6 traseiro comprime. 7 projeção das quatro patas. 8 chifres passam no contato. 9 silhueta se fragmenta. 10 faíscas apagam. | Pivô **(512, 710)** no plano dos cascos; anote ponta dos chifres. 1–2 desde o sopro, 3–7 no avanço dos ticks 124–179, 8 no tick 180 e 9–10 na saída. L2 até passar pelo contato, fragmentos L4. |

## Validação

- Regressão no jogo para vida dupla, acerto único, hitstop, defesa perfeita, lançador, comandos, rebote, quebra de combo, captura e dano do supremo. A Investida Sertaneja manteve 2,068 + 5,460 + 7,465 de dano.
- O teste instrumentado confirmou contato alto, médio e baixo em **Y 248, 334 e 369**, rastro espelhado e pose de contato mantida até o fim da pausa. O enquadramento mediu escala de renderização de **0,88** antes da cena, **1,52** no close e **1,15** na abertura do impacto, retornando sem salto ao modo normal.
- WebRTC e WebSocket passaram em Chrome e Edge com metadados da região de impacto, dano dos três acertos, troca de reserva e resultado do supremo sincronizados. O laboratório de VFX executou os três quadros de contato da Investida Sertaneja com a nova amostragem de poses.
- Regressão de interface em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440 e em duas janelas fora de 16:9. A amostra curta de 110 intervalos em 1366 × 768 no Chrome headless mediu **60 FPS no Baixo** e **59 FPS no Alto**, com P95 de 17 ms, antes de executar o combo. Essa amostra mede o duelo estabilizado e varia com a carga do cenário e do dispositivo.
