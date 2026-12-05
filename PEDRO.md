# Pedro Berranteiro no Combate 2.0

Pedro joga perto, alternando investidas que iniciam pressão, chutes que empurram e recuperações longas quando erra golpes pesados. Frente e trás são relativas à posição do adversário no momento em que cada comando entra no buffer. Os controles que já existiam continuam disponíveis pelos mesmos botões e pelo remapeamento do jogo.

| Técnica | Comando padrão do jogador 1 | Resultado |
| --- | --- | --- |
| Investida Sertaneja | Q → frente → D | Soco, ombrada e gancho ascendente. |
| Coice de Boiadeiro | Q → Q → E | Soco, ombrada e coice. |
| Tranco da Porteira | W → ↓ → D | Soco, chute e tranco. |
| Investida do Peão | Frente → frente → D | Ombrada com avanço. Permite seguir com outro golpe ao acertar e deixa Pedro exposto se errar. |
| Chifre de Touro | ↓ → frente → Q | Gancho que lança. Pulo após a janela ativa permite seguir com socos ou chutes aéreos. |
| Coice de Boi | Q → trás → D | Chute de finalização com rebote no canto. A direção trás diferencia este comando da Investida Sertaneja. |
| Pisão da Boiada | ↓ → ↓ → D | Ataque baixo de curta distância com poeira e onda de choque. |
| Laço do Peão | Segure frente + E | Evolução do Agarrão de Curral. Captura no chão, gira e arremessa. O alvo pode saltar antes da captura ou usar defesa + soco fraco nos primeiros 10 frames da captura. |
| Joelhada de Arranque | Segure frente + S | Joelhada alta. |
| Gancho de Recuo | Segure trás + W | Gancho curto. |
| Soco na Base | Segure ↓ + Q | Ataque baixo. |
| Trovão da Roça | ↓ → trás → D com 100 de energia | Pisada e onda de impacto do supremo anterior, agora acessível por uma sequência própria. |
| Matador de Onça | F | Especial original. |
| Foon | G | Especial original. |
| Fúria do Rodeio | Com Fúria cheia, segure a defesa e pressione F → Q | Aura e poeira durante 8 segundos. Dano ×1,10 e velocidade da investida ×1,12. |
| O Último Berrante | Com 100 de energia, segure a defesa e pressione F + G | A cena de 3,8 segundos começa ao aceitar o comando. Fora de um choque de supremos, o dano depende do alcance e pode ser defendido com guarda agachada. |

Cada seta indica uma nova pressão. Volte o analógico ao centro antes de repetir uma direção. No Coice de Boi, o soco inicial precisa conectar. Os três combos antigos também exigem confirmar a abertura. No controle, use as ações equivalentes. No PlayStation, o supremo continua usando um botão traseiro com Quadrado e Triângulo. O ajuste de hitstop no menu atua na apresentação do Clássico. O Combate 2.0 usa a pausa da simulação compartilhada.

## Etapas implementadas

| Etapa | Integração |
| --- | --- |
| Vida e dano | Combate 2.0 com duas camadas de 100 por campeão. A cor da segunda camada aparece sob a primeira, com dano residual. Em duplas, a reserva conserva a própria vida e o KO só ocorre após as duas camadas. O Clássico conserva as regras de 100 de vida. |
| Auditoria de contato | As janelas ativas mantêm `attack.used` por golpe. Investidas, projéteis e outros especiais mantêm as travas existentes por efeito. Dano periódico e sequências com múltiplos impactos mantêm seus intervalos explícitos. O convidado consome o estado do anfitrião. O teste percorreu a janela ativa inteira e contou um único dano. |
| Impactos | Hitstop fixo de 2, 4, 5 e 6 ticks para as intensidades 1 a 4. O relógio e a simulação congelam juntos. Defesa reduz a pausa em um tick. Inputs recebidos na pausa são aplicados na retomada. Faíscas, reação direcional, recuo e áudio mantêm autoria cosmética. A colisão dos básicos fornece o ponto de interseção para o efeito. |
| Pedro | Três combos preservados, comandos distintos para a ombrada, o gancho, o coice e o pisão, Laço com defesa ativa, Fúria e especial cinematográfico. A Fúria ganha 8 por acerto, mais bônus por sequência e contra-ataque, e perde 8 por segundo após 3 segundos sem contato. |
| Combate avançado | Contra-ataque acrescenta 4 frames de hitstun. A defesa perfeita tem 4 frames, preserva energia e reduz bloqueio e recuo. Defesa + pulo interrompe combos nas condições de recuo por 50 de energia, uma vez por campeão por round. O teto de sequência é de seis impactos encadeados, com proteção de recuperação, gravidade e hitstun progressivos. Há limites de um lançamento e um rebote por sequência. |
| Supremo | O anfitrião compromete a cena na ativação, toca o berrante no frame 61, resolve o dano no frame 180 e devolve os controles no frame 228. Um segundo supremo aceito em até 9 ticks locais (150 ms) ou 18 ticks online (300 ms) entra na mesma cena e cada participante recebe um impacto, inclusive em nocaute duplo. A margem online acomoda o transporte dos comandos. |
| Queda e comemoração | Ao tocar o chão após uma derrubada, o campeão fica protegido por 2,05 segundos. A recuperação em pé ocupa os 0,22 s finais. O rival apto comemora por 1,08 s; numa queda dupla os dois recuperam. |

## Arquivos e configuração

| Arquivo | Responsabilidade |
| --- | --- |
| `game/combat-v2.js` | Configuração `combat2.balance`, simulação fixa, histórico de comandos, frame data, janelas de cancelamento, defesa perfeita, Fúria, quebra de combo e execução das capturas cinematográficas. |
| `game/champion-styles.js` | Cadastro de comandos, arte e propriedades dos golpes do Pedro. |
| `game/game.js` | Dano compartilhado, contato no ponto da colisão, treinamento, câmera temporária dos efeitos e integração dos sprites originais. |
| `game/arena-fx.js`, `game/arena-fx-audio.js` | Pool existente, mudanças de luz, efeitos de rodeio, camadas de impacto e reações. |
| `game/combat-presentation.js` | Duas camadas de vida, dano residual, dano percentual do combo, Fúria e avisos temporários. |
| `game/tag-team.js`, `game/network-state.js` | Vida da reserva, preservação da Fúria e do uso da quebra de combo na troca, snapshots e filtragem de campos locais. |
| `game/index.html`, `game/arena-ui.js` | Comandos na lista de golpes e opções de treino para vida infinita, energia infinita, CPU, adversário parado ou em defesa. |

`combat2.balance` guarda a vida, o multiplicador de dano, o buffer de **8 frames** (133 ms) e os intervalos máximos de **15 frames entre comandos** e **29 frames por sequência**. Também guarda hitstop, escalonamento de dano (100%, 88%, 76%, 64%, 52%, 45%), janelas de cancelamento, Fúria e parâmetros do supremo. Os dados por golpe ficam no catálogo de movimentos e nas tabelas de `champion-styles.js`. O cenário, as posições dos controles, a escala dos personagens e o enquadramento padrão mantêm a composição aprovada.

No servidor local, `?combat=2&boxes=all` mostra hitboxes, hurtboxes, pushboxes e painéis de frame data, estado, comandos recentes, dano do último contato, dano acumulado, energia, Fúria, FPS e latência. `boxes=hit,hurt,push` permite escolher as caixas. O treinamento está no menu normal.

## Arte utilizada e produção restante

Pedro reutiliza os **36 quadros originais** em `art/pedro/` e os quatro atlas WebP em `game/frames/0-pedro-*.webp`. As referências de preparação, impacto e recuperação usam os mesmos pontos de ancoragem. A ombrada, o gancho, o chute, o pisão e o agarrão têm poses próprias. O supremo usa o levantamento e o sopro do berrante existentes, o arquivo de áudio de Foon, a silhueta original do touro e uma camada de energia. O giro do alvo na captura usa deslocamento animado da simulação.

| Recurso para uma animação mais completa | Estimativa |
| --- | --- |
| Laço desenhado | 6–8 quadros de preparar, lançar, tensionar e recolher a corda, mais 5–7 de rotação e soltura do Pedro. |
| Reação do alvo | 6–8 quadros de giro e queda por arquétipo de corpo. No piloto, os alvos mantêm seus sprites de dano, queda e recuperação. |
| Último Berrante | 16–24 quadros dedicados para sacar, firmar postura, soprar e voltar à guarda, além de 8–12 quadros de corrida para o touro espectral. |
| Chifre e Pisão | 4–6 poses intermediárias por golpe para detalhar a extensão ascendente do Chifre e as etapas de levantamento e aterrissagem do pé no Pisão. |
| Som exclusivo | Uma gravação grave do berrante, cascos e estalo do laço para substituir as camadas de áudio reaproveitadas ou sintetizadas. |

Os outros campeões mantêm as passivas, os especiais, os sprites e as assinaturas que já possuíam. A expansão de novas passivas e sequências individuais para eles fica para as próximas etapas após o piloto.

## Validação

- Chrome com simulação em passos fixos. Passaram vida em duas camadas, acerto único, hitstop, defesa perfeita, contra-ataque, comandos espelhados, lançador e combo aéreo, Pisão, rebote, quebra de combo, Fúria e saída do Laço. A versão atual também passou com proteção de queda, comemoração, supremo fora de alcance com animação completa, guarda baixa, dois impactos simultâneos e nocaute duplo.
- A **Investida Sertaneja** registrou **2,068 + 5,460 + 7,465** de dano e mostrou **3 hits e 7,5%** da vida total. O **Último Berrante** aplicou **31,35 pontos** em um único impacto na configuração padrão do teste.
- Chrome e Edge passaram em **WebRTC** e **WebSocket**, com os mesmos três acertos, a troca da reserva, o menu online com a luta em andamento, a cena de 228 frames e o dano do supremo sincronizado.
- Duelos roteirizados com movimento e guarda em alcances distintos mediram **31,27 s** no perfil agressivo, **60,97 s** no equilibrado e **93,45 s reais** no defensivo (90 no cronômetro e o restante em hitstop). Esses resultados dependem de frequência, posicionamento e golpes escolhidos.
- O treino conservou o relógio, impediu o KO com vida infinita, restaurou a energia e aplicou a defesa do adversário selecionado. O Clássico iniciou com 100 de vida por campeão.
- A HUD passou em 1280 × 720, 1366 × 768, 1920 × 1080 e 2560 × 1440, além de duas janelas fora de 16:9. A amostra curta em Canvas 2D no Chrome headless, a 1366 × 768, mediu **53 FPS no Baixo** e **46 FPS no Alto**, com P95 de 33 ms nos dois presets. O resultado em máquinas com aceleração gráfica e em duelos prolongados permanece em aberto.
