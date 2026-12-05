# Pedro Berranteiro no Combate 2.0

O Pedro joga de perto. Tem passada pesada, socos que avançam e um agarrão curto que passa pela defesa de um adversário no chão. Os comandos usam frente e trás relativos ao adversário.

| Técnica | Comando padrão do jogador 1 | Resultado |
| --- | --- | --- |
| Investida Sertaneja | Q → frente → D | Soco, ombrada e gancho ascendente. Lança o adversário. |
| Coice de Boiadeiro | Q → Q → E | Soco, ombrada e coice. |
| Tranco da Porteira | W → ↓ → D | Soco, chute e tranco. |
| Agarrão de Curral | Segure frente + E | Agarrão curto que vence a defesa em pé e derruba. |
| Joelhada de Arranque | Segure frente + S | Joelhada alta. |
| Gancho de Recuo | Segure trás + W | Gancho de alcance curto. |
| Soco na Base | Segure ↓ + Q | Ataque baixo. Use defesa agachada para bloquear. |
| Trovão da Roça | Com energia cheia, segure a defesa e pressione F + G juntos | Pisada forte e onda de impacto. Consome 100 pontos de energia. |

O primeiro golpe dos três combos precisa conectar para que a continuação comece. Cada etapa mantém a sua janela ativa e as colisões do combate. Com oponentes sem multiplicadores de passiva, o teste mediu cerca de 18% de dano por sequência completa. O supremo continua sujeito à defesa contra golpes baixos.

No PlayStation, os equivalentes de Q, W e E são esquerda, direita e diagonal superior do analógico direito. D e S são diagonal inferior e para baixo. Volte o analógico ao centro entre golpes. Para o supremo, use um dos botões traseiros mais Quadrado e Triângulo. O jogo respeita os mapeamentos personalizados do teclado.

## Arte e integração

Os 36 PNGs de produção ficam em `art/pedro/`, com 1024 × 1024, transparência e referência dos pés em Y = 930. As poses curvadas, de corrida e de cansaço mantêm alturas diferentes por causa do gesto. O jogo usa quatro atlas WebP compactos em `game/frames/0-pedro-*.webp`. As sequências alternam poses desenhadas de preparação, impacto e recuperação. Elas compartilham poses quando o movimento pede a mesma posição. As partículas e o brilho são renderizados separadamente.

Na entrada, Pedro dá um passo e estala os dedos. No cansaço, apoia as mãos nas coxas, abaixa a cabeça e volta a olhar para o adversário. A provocação alterna entre chamar o rival com a mão e bater no peito. O nocaute usa a pose de queda e a derrota termina ajoelhada. Na vitória, Pedro ergue um punho. As falas e os dois especiais originais usam os recursos que já estavam no jogo.

As folhas foram geradas com o ImageGen integrado, usando `game/frames/0-hd-idle.webp` como referência. Os pedidos de geração especificaram corpo inteiro em 3/4, voltado para a direita, com o boné, corrente, roupa azul e calçados originais, fundo transparente e energia em uma camada separada.

| Folha | Poses solicitadas |
| --- | --- |
| Movimento | Passada, corrida, guarda, jab, alcance de agarrão, ataque ascendente e chute frontal. |
| Técnicas | Preparação, contato e recuperação da ombrada, do gancho ascendente e do chute forte. |
| Cansaço e entrada | Mãos nas coxas, cabeça baixa, olhar cansado, passo de entrada, estalo dos dedos e punho erguido. |
| Expressão e postura | Duas provocações, preparação de vitória, derrota ajoelhada, reação de dano e guarda aberta. |
| Supremo e agarrão | Preparação, impacto e recuperação da pisada e do agarrão. |

`game/champion-styles.js` define as técnicas. `game/combat-v2.js` reconhece a sequência, resolve alcance, colisão, energia e dano no anfitrião. `game/pedro-animation.js` só escolhe e desenha os quadros com base no estado já confirmado. O laboratório permite ver a entrada e o cansaço e rodar os três combos do Pedro.
