# Interface do Arena Milkshake

## Arquitetura

O Arena usa HTML, CSS e JavaScript com Canvas 2D para a luta. O anfitrião resolve o combate e repassa os estados pelo transporte já existente. A nova interface usa uma tela de apresentação própria para o menu e mantém as mesmas fases do jogo. A tela versus ocupa o começo da contagem regressiva existente. Os controles de combate continuam entregando as mesmas ações ao motor.

| Arquivo | Alteração |
| --- | --- |
| `game/index.html`, `game/selection.css` | Menu, configuração de modo, sala online, treinamento, lista de golpes, configurações, créditos, seleção compartilhada, arenas e versus. Layout em largura total e `100dvh`. |
| `game/arena-ui.js` | Navegação, foco, prévias idle originais, sons de seleção, código da sala e apresentação do duelo. A animação dos retratos roda apenas no menu e na seleção. |
| `game/game.js` | Uma grade para os 16 campeões, marcadores das duas equipes, integração com as telas, foco da seleção e novo desenho do HUD. |
| `game/tag-team.js` | Atualização dos retratos pequenos e dos estados de titular e reserva. |
| `game/arena-gamepad.js` | Navegação e confirmação nos menus, foco compartilhado e edição opcional do código da sala pelo controle. |

As telas usam os cenários, retratos e sprites já presentes no projeto. Os efeitos de transição e ambiente respeitam a preferência por movimento reduzido. Os dois perfis de controle, as opções gráficas, a mixagem e o remapeamento continuam disponíveis em Configurações.

Treinamento dá acesso à prática solo contra a CPU na dificuldade Fácil e ao laboratório de efeitos. A prática reaproveita as regras de combate selecionadas. Os duelos em dupla continuam usando o Combate 2.0.

## Validação

- **1366 × 768**, **1920 × 1080** e **2560 × 1440** no Chrome. A checagem compara a viewport e a dimensão da página e verifica os limites de títulos, controles, retratos, rodapé, HUD e ações do duelo.
- Fluxo do menu, seleção com mouse e teclado, arena, versus, combate Clássico local, prática contra CPU, tela cheia e retorno de Configurações. Navegação até a tela versus com PlayStation simulado.
- Fluxo de duplas no Combate 2.0 com titular e reserva distintos, retomada de vida e energia, troca local e da CPU, nocaute, revanche e entrada por código com Chrome e Edge. A verificação compara também a troca e os efeitos recebidos pelo convidado. Uma rodada repetiu o percurso com o fallback do WebRTC ativado.

O teste dos tamanhos verifica o enquadramento e a rolagem da interface. Ele não mede FPS nem latência em computadores diferentes.
