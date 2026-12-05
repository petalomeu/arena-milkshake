# Apresentação de combate

O [piloto do Pedro](PEDRO.md) documenta as duas camadas de vida, o hitstop compartilhado e os avisos de defesa perfeita, rebote, quebra de combo e Fúria adicionados após este refinamento.

## Refinamento 16:9

O mundo continua em 960 × 500 e é projetado em uma viewport 16:9, com coordenadas de interface de 960 × 540 e referência de exibição de 1920 × 1080. Em janelas com outra proporção, o Canvas centraliza a maior área 16:9 que cabe. O cenário se estende visualmente além da área jogável, com escala uniforme e a linha do piso alinhada aos pés. O HUD é desenhado em coordenadas de tela, após a câmera.

| Arquivo | Alteração |
| --- | --- |
| `game/combat-camera.js` | Componente de câmera com ponto médio, zona de tolerância, interpolação exponencial, antecipação de salto e margens de enquadramento. |
| `game/game.js` | Projeção do mundo, composição das arenas com cache, piso alinhado e redução adaptativa da densidade de renderização. |
| `game/combat-presentation.js` | HUD, vida e dano residual interpolados, alertas de vida crítica, marcador de vitória, disponibilidade de especiais, nomes temporários e sombras com variação aérea. |
| `game/arena-fx.js` | Intensidade de tremor por golpe, faísca e flash localizado, iluminação e acomodação cinematográfica de especiais e supremos. |
| `game/index.html`, `game/selection.css` | Canvas 16:9, margens e controles do duelo em janela e tela cheia. |

Os parâmetros ficam em `combatView.config`. A projeção usa escala-base de **0,87**, aproximação normal de **1,00× a 1,15×** sobre essa base e teto cinematográfico de **1,19×**. As margens são **8% na horizontal** e **10% na vertical**, com zona de tolerância de **15 unidades** e antecipação aérea de **0,12 s**. A proteção de enquadramento pode reduzir temporariamente a escala além da faixa normal quando os lutadores estão nos extremos ou no ponto alto de um salto. Os sprites usam as proporções e alturas individuais já definidas. No comparativo capturado, Maykim ocupa aproximadamente 46% da altura da tela. DêDêw é mais baixo nessa postura.

A composição do cenário usa brilho de **85%**, saturação de **90%**, vinheta leve e desfoque de **1,8 px** no fundo dos presets superiores. A torcida e as bandeiras usam a arte existente. Como as estruturas, a torcida e o piso fazem parte das mesmas imagens-base, o parallax usa o movimento relativo do fundo, dos holofotes e das partículas. O filtro é aplicado na preparação de cada quadro de cenário e os quadros compostos são reutilizados. A opção de reduzir tremor controla o impacto sem desligar o enquadramento. **Baixo**, **Médio**, **Alto** e **Ultra** continuam disponíveis no menu.

### Validação do refinamento

- Chrome em **1280 × 720**, **1366 × 768**, **1920 × 1080** e **2560 × 1440**, além de janelas em **1440 × 900** e **1080 × 900**. Canvas proporcional, sem rolagem e com a navegação de pausa disponível. A entrada e a saída da tela cheia passaram em 1366 × 768.
- Câmera nas bordas, aproximação, pulo duplo e aterrissagem no navegador. A projeção também passou em 20 combinações de bordas, salto e efeito cinematográfico, com interpolação equivalente a 30 e 120 FPS e sem mutação dos lutadores.
- Combate 2.0 local e Clássico contra a CPU. A Investida Sertaneja mostrou três acertos e 18% de dano. Pausa, configurações, punição, guarda quebrada, troca de round e nocaute passaram na regressão.
- Salas Chrome e Edge com **WebRTC** e **WebSocket**. Ambos passaram a confirmação de dano do combo, a troca do reserva, a pausa sem interromper o relógio online e a confirmação do nocaute pelo anfitrião.
- Amostra pareada de **120 intervalos** por preset a **1366 × 768**, no Chrome headless com Canvas 2D e o mesmo duelo. **Baixo** passou de **59 para 60 FPS** (P95 de 16,8 para 16,7 ms). **Alto** passou de **45 para 47 FPS** (P95 de 33,4 ms nas duas versões). A medição retrata esse ambiente sem aceleração e um trecho curto de luta, com qualidade adaptativa ativa.

## Apresentação e sincronização

O Combate 2.0 continua resolvendo ações e colisões a 60 passos por segundo no anfitrião. As atualizações de vida, energia, reservas, projéteis e posição seguem pelo transporte existente. O HUD usa os estados confirmados. Os eventos visuais de contato também levam o dano daquele golpe, a posição na cadeia do combo e, ao fim de um duelo online, a confirmação de vitória sem sofrer dano. Hitstop e câmera lenta atuam na apresentação local.

| Arquivo | Alteração |
| --- | --- |
| `game/combat-presentation.js` | HUD, retratos, vida residual, medidor de energia, custos, emergência, reserva, vitórias por revanche, anúncios e leitura de acertos. Sombras suaves, reflexo em pisos compatíveis, luz por arena, holofotes e partículas. |
| `game/game.js` | Integração da apresentação com os quadros do combate, eventos de guarda e acerto, camadas originais da arena e metadados visuais do resultado. |
| `game/arena-fx.js` | Câmera com enquadramento por distância, zoom cinematográfico, tremor, hitstop ajustável e orçamento adaptativo. Reutiliza o pool e os perfis de efeitos dos campeões. |
| `game/index.html`, `game/selection.css`, `game/fx-lab.html` | Duelo em viewport total, controles e ações no menu de pausa, opções gráficas e configuração de hitstop. |
| `game/arena-ui.js`, `game/arena-gamepad.js`, `game/combat-v2.js` | Foco e navegação da pausa por teclado, mouse e controle. A simulação continua enquanto um jogador consulta o menu online. |

No combate, use **Esc**, **Options/Menu** no controle ou o ícone central de pausa. Em **Configurações → Gráficos**, o hitstop pode ser desligado ou configurado nos níveis suave, padrão e intenso. O cronômetro e os marcadores de vitória pertencem ao duelo e às suas revanches, com o formato de partida já existente.

O HUD exibe **COUNTER**, **PUNIÇÃO** em golpes que pegam o oponente na recuperação e **GUARDA QUEBRADA**. **PERFECT** anuncia uma vitória sem tomar dano. Em duplas, a disponibilidade da reserva reflete a vida e a recarga da troca.

Os reflexos ficam nos pisos compatíveis da lanchonete, da Arena dos Campeões, da gráfica e do cofre. A fazenda e o Adélia usam sombras de contato. O nível baixo prioriza legibilidade, e os níveis superiores combinam camadas das arenas com iluminação e partículas adicionais. A qualidade adaptativa pode reduzir a densidade do Canvas e as camadas decorativas sob carga sustentada.

## Validação

- Chrome em **1366 × 768**, **1920 × 1080** e **2560 × 1440**. Verifiquei ausência de rolagem no duelo, enquadramento proporcional, ocultação dos controles fora da pausa e abertura das configurações durante a partida.
- Combate 2.0 local, prática contra a CPU no Clássico, pausa, revanche, segundo round, guarda quebrada, punição e os anúncios de início e fim. A Investida Sertaneja exibiu três impactos e **18%** de dano arredondado.
- Chrome e Edge em duas salas. Verifiquei o combo autorizado pelo anfitrião, os três valores de dano recebidos pelo convidado, a troca da reserva, o relógio avançando com o menu aberto e o resultado do nocaute. O percurso passou por WebRTC e WebSocket.
- Amostra de **110 intervalos de quadros** por nível em **1366 × 768**, no Chrome headless com Canvas 2D. O nível baixo mediu **60 FPS médios** e o alto **57 FPS médios**, ambos com P95 de aproximadamente **17 ms**. A amostra usa um duelo estabilizado, com adaptação ativa. A taxa de quadros sob carga de luta prolongada varia conforme o dispositivo e a aceleração gráfica.
