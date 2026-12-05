# Arena Milkshake · arquitetura e efeitos de combate

## Arquitetura examinada

| Área | Como o jogo funciona |
| --- | --- |
| Simulação | `game.js` contém rodada, campeões, especiais, CPU e regras clássicas. `combat-v2.js` resolve golpes, hitboxes, defesa e energia em passos de 1/60 s. `tag-team.js` administra titulares, reservas e trocas. |
| Desenho | `game.js` desenha a arena, os quadros de personagens, o HUD e os efeitos peculiares dos especiais em Canvas 2D. `combat-art.js` e `combat-stance-art.js` mapeiam as folhas de sprites. O carregador de recursos extrai os binários de `assets/` para `game/`. |
| Áudio | `combat-audio.js` usa os recortes do banco gravado e as faixas de ambiente com Web Audio. O jogo mantém os clipes individuais, o sintetizador clássico e o barramento que respeita a surdez do Pedro. |
| Multiplayer | O anfitrião simula e transmite estados independentes. `network-state.js` compacta cada snapshot. `peer-transport.js` negocia WebRTC e canais de estado e controle. `realtime.mjs` faz o encaminhamento WebSocket autenticado. O Worker e o SQLite cuidam do ciclo de vida das salas. |

## Mobilidade, defesa e combos no Combate 2.0

A direção oposta ao adversário agora serve para recuar a pé. A defesa dedicada continua funcionando com caminhada protegida, agachamento contra golpes baixos e saída de canto com pulo. A mobilidade usa os parâmetros de cada campeão. Maykim ganha mais aceleração no dash, Pupinho JR responde mais rápido no chão e no ar e DêDêw mantém o deslocamento mais pesado. O modo Clássico mantém suas regras.

O comando de combo é **chute forte → toque para frente → soco fraco**. O comando deve ser feito durante o chute ou logo após a fase ativa. O chute precisa acertar em pé. O anfitrião confirma o golpe e inicia a continuação do campeão quando há espaço e alcance. A continuação avança com os limites da arena, usa as colisões e reações existentes e aplica 68% do dano-base do golpe escolhido, com a mesma energia por contato. Ela ainda pode errar, ser defendida ou ser interrompida. O comando também aparece abaixo da arena com o nome da técnica e as teclas do jogador.

| Arquivo modificado | Alteração |
| --- | --- |
| `game/champion-styles.js` | Mobilidade, nome e finalizador dos 16 combos. |
| `game/combat-v2.js` | Defesa dedicada, reconhecimento da sequência, continuação, colisão e dano autoritativos. |
| `game/game.js` | Ajuda de combate, integração dos efeitos e previsão visual para convidados. |
| `game/character-fx.js`, `game/arena-fx.js` | Perfis de movimento, complementos de impacto, partículas por fase do golpe, salto duplo e estela de combo. |
| `game/arena-fx-audio.js` | Timbre das camadas de impacto por elemento do campeão e família do golpe. |
| `game/index.html`, `game/fx-lab.html`, `game/fx-lab.js` | Comando visível no menu de controle e prévias isoladas de defesa e combo. |

As continuações usam os quadros oficiais dos golpes e efeitos do perfil. Animações desenhadas especificamente para a transição entre os dois golpes, poses exclusivas de entrada e vitória e gravações de voz por campeão ainda dependem de novos assets.

Nesta revisão, os testes cobriram os 16 finalizadores, o recuo nos dois lados, a defesa dedicada, os 256 pares para colisão corporal e o comando de combo confirmado após o impacto. O laboratório mostrou os dois golpes da sequência e respeitou os quatro tetos de partículas. O convidado executou o combo de DêDêw com os dois impactos sincronizados via WebSocket e WebRTC. Os resultados de desempenho anteriores seguem como referência do laboratório.

## Animações, falas e desempenho dentro da partida

- `game/champion-animation.js` combina quadros do próprio campeão com movimento, rotação e escala ancorados nos pés. Os 16 campeões têm cadências e sequências de poses para idle, entrada, provocação, vitória, derrota, cansaço e reação. A ponte do combo usa o relógio do golpe confirmado. A redução de movimento preserva as poses legíveis e retira o deslocamento decorativo.
- `game/character-fx.js` contém as falas de personalidade e dez encontros que cobrem o elenco. `game/champion-voice-catalog.js`, `game/champion-voices.js` e os 17 bancos `game/arena-voice-*.ogg` contêm e reproduzem 90 falas em português do Brasil. As falas foram sintetizadas com vozes Microsoft Daniel e Maria, com variações de ritmo e tom. Em encontros especiais, uma fala específica do par acompanha as entradas. As falas passam pelo barramento de áudio existente e podem ser desligadas em **Gráficos → Vozes dos campeões**.
- `game/duel-performance.js` alimenta **Gráficos → Mostrar desempenho do duelo**. O painel mostra a média de FPS, o percentil 95 do intervalo de quadros e o backend gráfico. Desconsidera a contagem regressiva, a pausa local e o primeiro quadro após a retomada de uma aba oculta. O resultado permanece visível ao fim do duelo. Sob carga sustentada, o jogo ajusta também a densidade interna da imagem, preservando as coordenadas e a resolução lógica da luta.
- `game/arena-fx.js`, `game/game.js`, `game/index.html` e `game/arena-fx.css` integram as sequências e opções. `game/fx-lab.js` e `game/fx-lab.html` permitem ensaiar os gestos e escutar os bancos por campeão.

As sequências usam a arte e os quadros já existentes. Os esquemas para desenhar folhas inteiramente novas e gravar interpretações humanas continuam abaixo como opções de produção.

## Arquivos da evolução

| Arquivo | Responsabilidade |
| --- | --- |
| `game/character-fx.js` | `CharacterFXProfile` para os 16 campeões, com paletas, formas por ação, intensidade, frases, referências a estados de animação e associações opcionais de voz. Também contém as interações por par de campeões. |
| `game/arena-fx.js` | Atlas compartilhado, pool de partículas, estelas, ondas, poeira, fragmentos, auras, sobreposição de brilho, distorção de calor, trilhas de projéteis, imagens residuais, câmera, hitstop, câmera lenta e reações. |
| `game/arena-fx-gpu.js` | Renderização instanciada do atlas em WebGL 2. Canvas 2D assume a composição se WebGL 2 estiver indisponível, for recusado por desempenho ou perder o contexto. |
| `game/arena-fx-audio.js` | Camadas curtas de ruído filtrado e oscilador para contato, defesa, erro e contra-ataque. Uma onda de ruído é reutilizada, com compressão, limite de cinco vozes e o barramento original. |
| `game/game.js`, `game/combat-v2.js` e `game/tag-team.js` | Ganchos para ações confirmadas e renderização. A preparação, os frames ativos e a recuperação do golpe básico usam os mesmos contadores da luta. Golpes especiais preservam suas animações e exibem uma camada nova. |
| `realtime.mjs` | No WebSocket, apenas o anfitrião pode enviar efeitos confirmados. O convidado pode pedir sua própria provocação, validada pelo anfitrião. |
| `game/index.html` e `game/arena-fx.css` | Menu Gráficos, acesso ao laboratório e ação de provocação no duelo. |
| `game/fx-lab.html`, `game/fx-lab.css` e `game/fx-lab.js` | Laboratório sem partida ou sala. Executa os efeitos a partir do campeão, golpe, resposta e intensidade selecionados. Usa os sprites e o cenário do jogo. |

### Regras de apresentação e desempenho

- Vida, energia, temporizadores, caixas de colisão, posições e regras de troca permanecem na simulação. Hitstop e câmera lenta retêm ou interpolam apenas as poses desenhadas. A câmera e a distorção afetam os pixels da cena, com HUD fora do movimento da câmera.
- Acerto, defesa, erro, contra-ataque, ativação de especial, troca e finalização usam mensagens visuais pequenas pelo canal confiável. Elas carregam número de rodada e ID. O convidado ignora eventos repetidos e de rodadas passadas. Partículas, poses residuais, passos e outras decorações são calculados localmente.
- Baixo, médio, alto e ultra limitam o pool ativo a 72, 180, 360 e 640 partículas. A carga sustentada alta reduz temporariamente esse teto. Os níveis mais altos usam WebGL 2 quando disponível. O calor é desenhado no Ultra com uma cópia pequena do framebuffer e deslocamento de faixas, sem leitura de pixels para o JavaScript. O brilho vem do atlas com iluminação já calculada, em vez de um filtro de tela inteira.
- Reduzir flashes atenua também o clarão existente da Careca. Reduzir tremores e zoom desativa o movimento da câmera. `prefers-reduced-motion` é respeitado pela retenção de poses, pelo tremor, pelas imagens residuais e pela distorção. As opções ficam salvas no navegador.

### Opções para novos sprites e gravações humanas

O Pupinho continua usando o clipe original na provocação. Os bancos sintéticos oferecem voz adicional junto das legendas. As etapas abaixo detalham o que seria necessário para produzir folhas de poses desenhadas e atuações humanas.

| Prioridade | Novos assets para animações exclusivas |
| --- | --- |
| 1 | Entrada (6–10 quadros), vitória (6–8) e provocação (4–6) para Pedro, Milk Down, Maykim, Pupinho JR, Lucreci e DêDêw. Produzir transformações e acessórios do próprio campeão, como berrante, copo, capacete, faixa de judô, pimenta ou garrafa térmica. |
| 2 | Os mesmos conjuntos para os outros dez campeões. Acrescentar derrota e cansaço com poses que liguem aos quadros de queda e idle já instalados. |
| 3 | Gravar falas autorizadas de entrada, provocação, vitória e reações entre rivais. Manter os clipes atuais e inserir as novas faixas por chave no perfil. |

Para integrar uma folha, preparar o WebP transparente com escala e âncora de pés consistentes, cadastrar o estado em `sprites` ou no atlas de movimentos e apontar `animations` do perfil para esse estado. Não foi necessário substituir nenhum sprite para esta etapa.

### Entradas de teste

O jogo abre em `/?combat=2`. O laboratório abre em `/fx-lab.html`. O laboratório exibe FPS estimado, teto e contagem de partículas e o backend ativo. Os números são próprios do navegador e do equipamento usados. A meta de 60 FPS precisa ser verificada em PCs representativos e durante duelos completos.

Foram executados os testes de navegador do Combate 2.0 e das duplas, as verificações de colisão das 256 combinações e os testes de Pupinho JR e compactação de estados. Os verificadores antigos que comparavam dano bruto com o Clássico foram ajustados no workspace para reconhecer os multiplicadores que já existiam antes desta evolução. Nenhum valor de balanceamento foi alterado para satisfazer os testes. Os testes adicionais verificam os 16 perfis, os limites de partículas, a redução de tremor, a duplicação de eventos, a independência do estado da luta e a renderização do atlas em WebGL 2 via SwiftShader.

Em uma amostra de 3,2 s por nível, no Chrome headless com Canvas 2D, o laboratório repetiu um impacto especial de intensidade máxima a cada 270 ms. O resultado foi 59 FPS no Baixo e 60 FPS no Alto e no Ultra. O percentil 95 do tempo de quadro ficou entre 16,7 e 16,8 ms. Essa amostra não mede partidas inteiras nem desempenho em outros computadores. O teste online executou o fluxo de efeitos pelo WebRTC e pelo WebSocket em dois navegadores no mesmo computador.
