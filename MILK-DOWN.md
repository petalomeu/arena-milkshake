# Milk Down atualizado

Implementação baseada na referência fornecida: milkshake sempre na mão, Abraço Down e Gorfinho de Morango, mais a passiva Amoroso descrita na imagem.

- Abraço Down: dano-base 20 (11 após o multiplicador geral de dano), corações e 40% de lentidão por 2 segundos. Pode ser defendido ou esquivado pulando no início do abraço. Sem arremesso ao chão.
- Gorfinho de Morango: preparação de 0,25 segundo para tomar um gole, jato de morango com dano-base 14 (7,7 após o multiplicador geral), um acerto por jato e congelamento de 0,5 segundo. Defesa e salto podem evitar o acerto. Interrompe investidas e ações durante o congelamento.
- Amoroso: após um golpe acertar, concede 15% de redução de dano recebido e regenera 2 HP/s por 3 segundos. Acertos renovam a duração sem acumular bônus. Não excede 100 HP nem revive.

Os valores de lentidão, defesa e regeneração foram escolhas iniciais de equilíbrio, pois não foram especificados numericamente na referência. O congelamento segue os 0,5 segundos pedidos.

Arte: 12 poses-chave geradas pela ferramenta integrada image_gen usando referencia.png como referência de identidade, normalizadas em telas de 768 × 768, em WebP com transparência. Alguns quadros são reutilizados nos ciclos; não são oito desenhos únicos por movimento. Os sprites originais permanecem preservados no projeto e nos backups.

Prompts: preservar o rosto e tipo físico do homem adulto da referência, cabelo grisalho curto, camisa tropical roxa SAY, bermuda azul-marinho, meias brancas e tênis preto/branco; manter milkshake de morango na mão em todas as poses; câmera em três quartos voltada à direita, sem cenário ou legendas, transparência real. Folhas 2 × 2: (1) parado, andar, correr e socar; (2) abraço, cuspir, defesa e chute; (3) salto, agachamento, dano e queda.

Testes: ambos os slots de jogador, acerto e bloqueio dos especiais, esquiva e alcance, duração exata do congelamento, imobilização, lentidão, defesa, regeneração, limites e reset; regressões de Pedro/Adélia e defesa geral.

## Primeira folha de movimentação e golpes

`game/frames/1-milk-motion.png` tem quatro quadros de 320 × 320 e pivô de chão (160, 290). Os dois primeiros entram na caminhada e mostram calcanhar de chegada e transferência de peso. Os outros dois entram na preparação e na retomada de socos leves e médios. A janela ativa continua usando o desenho de impacto existente e os tempos do combate permanecem iguais.

A folha foi gerada com o ImageGen integrado, usando `1-hd-idle.webp` e `1-hd-punch.webp` como referências. O pedido foi manter o cabelo, o rosto, a camisa floral roxa, os shorts, os tênis e o copo de morango. Os quadros solicitados foram passo curto com calcanhar de apoio, passagem do pé, preparação do soco com o copo protegido e recolhimento do cotovelo com o peso voltando à base. Perspectiva de três quartos, pés visíveis, escala uniforme e transparência em cada célula.

## Combate 2.0

O Mestre da Cremozidade tem 33 entradas no guia interativo, a mesma quantidade do Pedro. Mexe o canudo em repouso, protege o copo ao agachar, avança numa trilha de milkshake, salta com espuma e ergue a bebida para brindar quando vence. Abraço Down e Gorfinho de Morango conservam F e G.

| Técnica | Comando padrão |
| --- | --- |
| Canudada, Copada, Chicote Cremoso | Q, W, E respectivamente |
| Sapateado, Chute de Colher, Estouro de Espuma | A, S, D respectivamente |
| Pressão de Morango | Q, frente, E |
| Dois Canudos | Q, Q, S |
| Tranca Gelada | W, ↓, D |
| Granizado Aéreo | ↓, frente, Q, pulo, Q, W |
| Pegada Fria | Segure frente e aperte E |
| Canudo Elástico | Segure frente e aperte Q |
| Escorregão Malandro | Frente, frente, D |
| Tampa Voadora | ↓, frente, E |
| Fonte de Morango | ↓, frente, Q |
| Bolha Saltitante | Frente, frente, W |
| Chuva Cremosa | Pule e use ↓ + S no ar |
| Redemoinho de Canudo | Segure trás e aperte Q |
| Onda de Granita | ↓, trás, D com 100 de energia |
| Nevasca de Morango | Próximo ataque no chão com 100 de energia |

A **Pressão de Morango** avança com o ombro e termina com um jato vermelho de morango que empurra. **Dois Canudos** usa um segundo toque curto de canudo e um chute ascendente com dois rastros claros, que lança brevemente o adversário. **Tranca Gelada** liga a Copada a uma rasteira, seguida de uma palma no piso que ergue cristais azuis. A guarda baixa bloqueia a finalização. Cada uma tem uma camada de áudio própria no impacto confirmado.

A Nevasca concentra energia no copo e solta uma onda baixa de milkshake com cristais de gelo. O impacto é sincronizado com o quadro 180 da cena. A guarda baixa pode bloqueá-lo e a onda pode errar fora do alcance. A Onda de Granita usa a mesma energia quando acionada pelo comando dedicado.

A tampa percorre a altura do tronco. A bolha e a chuva atingem baixo e podem ser bloqueadas com guarda baixa. O Redemoinho devolve um projétil compatível quando ele toca o arco nos três quadros ativos. O guia usa o Foon do Pedro para exercitar a janela. O Escorregão atravessa durante a arrancada quando existe espaço atrás do oponente.

No duelo contra o Ursão, a Bengalada Suprema usa seis poses da preparação até recolher a bengala. A separação entre os corpos cresce durante a pancada. O impacto e a área baixa partem da ponta da bengala, com rastro magenta, onda no piso e poeira. O golpe pode errar por distância, ser evitado com salto ou bloqueado agachado.

### Atlas e prompts de produção

Os atlas do Milk Down foram gerados no ImageGen integrado com `1-hd-idle.webp` como referência de identidade. O prompt comum pediu uma folha de seis poses inteiras em três colunas e duas linhas, vista de três quartos voltada à direita, fundo alfa, traço realista, cabelo grisalho, rosto e proporções originais, camisa floral roxa SAY, bermuda marinho, meias brancas, tênis preto e branco e copo de morango. Partículas e gelo ficam na renderização do jogo.

- [Locomoção](game/frames/1-milk-locomotion.webp) pediu postura com a palma pronta, primeiro passo, passagem do pé, recuo, arrancada baixa e pouso com joelhos flexionados.
- [Golpes](game/frames/1-milk-combat.webp) pediu preparação de ombro, palma estendida, recolhimento, joelho levantado, chute baixo e palma ascendente.
- [Controle e especiais](game/frames/1-milk-control.webp) pediu alcance para agarrar, tração, soltura, gole, sopro e defesa alta com a palma.
- [Supremo](game/frames/1-milk-supreme.webp) pediu preparação com o copo, concentração, elevação, passada, projeção do copo e recomposição. As seis poses são sincronizadas com o tempo da cena no anfitrião.
- [Básicos da Cremozidade](game/frames/1-milk-master-strikes.webp) pediu seis contatos em poses inteiras, voltadas à direita, com base comum e fundo transparente. As poses mostram estocada com canudo, pancada lateral com o copo, braço aberto em chicote, joelho em pisão, chute ascendente e chute baixo para empurrar espuma. Uma segunda edição no ImageGen removeu o fundo cinza da primeira geração.
- [Personalidade](game/frames/1-milk-master-personality.webp) pediu seis poses do mesmo Milk Down mexendo o canudo, agachado sobre o copo, no ar, desequilibrado com respingos, brindando e ajoelhado tentando alcançar o copo caído.
- [Bengalada Suprema](game/frames/2-urso-slam.webp) usou o atlas original do Ursão no ImageGen como referência e pediu preparação com bengala baixa, torção de ombro, bengala sobre a cabeça, descida, contato no chão e recuperação. A engine desenha o rastro e o impacto em separado.
- [Contatos dos três combos](game/frames/1-milk-combo-contacts.webp) usou o sprite original no ImageGen integrado. O prompt pediu seis poses de corpo inteiro em três colunas, voltadas à direita, com rosto, roupas, copo e proporções da referência. Em ordem, ombrada, jato com o copo estendido, segunda estocada alta com o canudo, chute ascendente, rasteira e palma no piso. O atlas recebeu uma edição para limpar o fundo e foi empacotado em seis células com transparência. Rastros e partículas são desenhados à parte.
- [Técnicas](game/frames/1-milk-techniques.webp) pediu investida com canudo, giro do canudo, lançamento da tampa, criação da bolha com a palma aberta, deslize sentado e despejo do copo no chão. A tampa em voo fica a cargo do projétil.
- [Aéreos e deslocamento](game/frames/1-milk-aerial.webp) pediu chute curto, soco diagonal, arco com o copo, salto de pernas abertas com o copo invertido, cotovelada na corrida e soltura com a palma.
- [Finalizações](game/frames/1-milk-finishers.webp) pediu joelhada pesada, martelada aérea, chute lateral, golpe de calcanhar, mão aberta para agarrar e projeção do copo para cima.

### Como conferir os golpes e os FPS

Na lista de golpes, escolha Milk Down e compare o Granizado de Morango, que termina com uma joelhada, com o Granizado Aéreo, que combina a Fonte de Morango, um soco diagonal e o arco do copo. As aberturas que usam o mesmo comando continuam a partir do golpe básico correspondente. A direção, o contato e a finalização determinam a pose, o rastro e o som. O anfitrião continua calculando dano e colisões.

Ative **Mostrar FPS** em Multiplayer online ou no menu de pausa. A preferência também fica em Configurações → Gráficos. Cada navegador guarda a própria escolha. O número no canto superior direito mede quadros renderizados por segundo e é atualizado a cada segundo de luta. No fim, o P95 indica o tempo em que 95% dos quadros foram renderizados ou menos.

O comando `node --test tests/milk-and-fps.test.mjs` verifica os 31 contatos e o contador. No teste de sala direta entre Chrome e Edge na mesma máquina, os dois lados registraram 21 impactos e o mesmo dano do supremo. Na qualidade alta com WebGL 2, as médias foram de 58,8 e 58,9 FPS em 1366 × 768 e 58,9 e 59,0 FPS em 1920 × 1080. Houve quedas curtas no início. Esse ensaio não mede o efeito de redes distantes.
