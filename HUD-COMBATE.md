# Apresentação de combate

O jogo mantém a arena lógica de 960 × 500, com o cenário e os sprites originais. O Canvas amplia essa superfície de forma proporcional até o maior tamanho disponível. A câmera acompanha os lutadores sem mudar suas coordenadas no mundo. O HUD é desenhado depois da câmera, com posição fixa na tela.

O Combate 2.0 continua resolvendo ações e colisões a 60 passos por segundo no anfitrião. As atualizações de vida, energia, reservas, projéteis e posição seguem pelo transporte existente. O HUD usa os estados confirmados. Os eventos visuais de contato também levam o dano daquele golpe, a posição na cadeia do combo e, ao fim de um duelo online, a confirmação de vitória sem sofrer dano. Hitstop e câmera lenta atuam na apresentação local.

| Arquivo | Alteração |
| --- | --- |
| `game/combat-presentation.js` | HUD, retratos, vida residual, medidor de energia, custos, emergência, reserva, vitórias por revanche, anúncios e leitura de acertos. Sombras suaves, reflexo em pisos compatíveis, luz por arena, holofotes e partículas. |
| `game/game.js` | Integração da apresentação com os quadros do combate, eventos de guarda e acerto, camadas originais da arena e metadados visuais do resultado. |
| `game/arena-fx.js` | Câmera com enquadramento por distância, zoom cinematográfico, tremor, hitstop ajustável e orçamento adaptativo. Reutiliza o pool e os perfis de efeitos dos campeões. |
| `game/index.html`, `game/selection.css`, `game/fx-lab.html` | Duelo em viewport total, controles e ações no menu de pausa, opções gráficas e configuração de hitstop. |
| `game/arena-ui.js`, `game/arena-gamepad.js`, `game/combat-v2.js` | Foco e navegação da pausa por teclado, mouse e controle. A simulação continua enquanto um jogador consulta o menu online. |

No combate, use **Esc**, **Options/Menu** no controle ou o ícone central de pausa. Em **Configurações → Gráficos**, o hitstop pode ser desligado ou configurado nos níveis suave, padrão e intenso. O cronômetro e os marcadores de vitória pertencem ao duelo e às suas revanches, com o formato de partida já existente.

O HUD exibe **COUNTER**, **PUNIÇÃO** em golpes que pegam o oponente na recuperação e **GUARDA QUEBRADA**. **PERFECT** anuncia uma vitória sem tomar dano. A defesa perfeita depende da futura regra de combate correspondente. Em duplas, a disponibilidade da reserva reflete a vida e a recarga da troca.

Os reflexos ficam nos pisos compatíveis da lanchonete, da Arena dos Campeões, da gráfica e do cofre. A fazenda e o Adélia usam sombras de contato. O nível baixo prioriza legibilidade, e os níveis superiores combinam camadas das arenas com iluminação e partículas adicionais. A qualidade adaptativa pode reduzir a densidade do Canvas e as camadas decorativas sob carga sustentada.

## Validação

- Chrome em **1366 × 768**, **1920 × 1080** e **2560 × 1440**. Verifiquei ausência de rolagem no duelo, enquadramento proporcional, ocultação dos controles fora da pausa e abertura das configurações durante a partida.
- Combate 2.0 local, prática contra a CPU no Clássico, pausa, revanche, segundo round, guarda quebrada, punição e os anúncios de início e fim. A Investida Sertaneja exibiu três impactos e **18%** de dano arredondado.
- Chrome e Edge em duas salas. Verifiquei o combo autorizado pelo anfitrião, os três valores de dano recebidos pelo convidado, a troca da reserva, o relógio avançando com o menu aberto e o resultado do nocaute. O percurso passou por WebRTC e WebSocket.
- Amostra de **110 intervalos de quadros** por nível em **1366 × 768**, no Chrome headless com Canvas 2D. O nível baixo mediu **60 FPS médios** e o alto **57 FPS médios**, ambos com P95 de aproximadamente **17 ms**. A amostra usa um duelo estabilizado, com adaptação ativa. A taxa de quadros sob carga de luta prolongada varia conforme o dispositivo e a aceleração gráfica.
