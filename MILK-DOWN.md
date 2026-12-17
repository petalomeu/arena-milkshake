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

Milk Down tem 33 entradas no guia interativo, a mesma quantidade do Pedro. Seu estilo combina passos curtos, arrancada baixa, deslocamento de recuo e golpes de mão aberta. O copo permanece na mão esquerda. Abraço Down e Gorfinho de Morango conservam os comandos F e G.

| Técnica | Comando padrão |
| --- | --- |
| Pressão de Morango | Q, frente, E |
| Dois Canudos | Q, Q, S |
| Tranca Gelada | W, ↓, D |
| Granizado Aéreo | ↓, frente, Q, pulo, Q, W |
| Pegada Fria | Segure frente e aperte E |
| Joelho do Balcão | Segure frente e aperte S |
| Mão de Gelo | Segure trás e aperte W |
| Palma Rasteira | Segure ↓ e aperte Q |
| Chute na Base | Segure ↓ e aperte A |
| Passo do Freezer | Frente, frente, D |
| Colher Ascendente | ↓, frente, Q |
| Troco de Chantili | Q, trás, D |
| Onda de Granita | ↓, trás, D com 100 de energia |
| Nevasca de Morango | Próximo ataque no chão com 100 de energia |

A Nevasca concentra energia no copo e solta uma onda baixa de milkshake com cristais de gelo. O impacto é sincronizado com o quadro 180 da cena. A guarda baixa pode bloqueá-lo e a onda pode errar fora do alcance. A Onda de Granita usa a mesma energia quando acionada pelo comando dedicado.

### Atlas e prompts de produção

Os quatro atlas foram gerados no ImageGen integrado com `1-hd-idle.webp` como referência de identidade. O prompt comum pediu uma folha de seis poses inteiras em três colunas e duas linhas, vista de três quartos voltada à direita, fundo alfa, traço realista, cabelo grisalho, rosto e proporções originais, camisa floral roxa SAY, bermuda marinho, meias brancas, tênis preto e branco e copo de morango mantido na mão esquerda. Partículas e gelo ficam na renderização do jogo.

- [Locomoção](game/frames/1-milk-locomotion.webp) pediu postura com a palma pronta, primeiro passo, passagem do pé, recuo, arrancada baixa e pouso com joelhos flexionados.
- [Golpes](game/frames/1-milk-combat.webp) pediu preparação de ombro, palma estendida, recolhimento, joelho levantado, chute baixo e palma ascendente.
- [Controle e especiais](game/frames/1-milk-control.webp) pediu alcance para agarrar, tração, soltura, gole, sopro e defesa alta com a palma.
- [Supremo](game/frames/1-milk-supreme.webp) pediu preparação com o copo, concentração, elevação, passada, projeção do copo e recomposição. As seis poses são sincronizadas com o tempo da cena no anfitrião.
