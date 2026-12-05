# Guia de golpes da Arena MilkShake

Abra **Lista de golpes** no menu principal. Selecione um retrato, uma categoria e um golpe. A prévia repete o movimento automaticamente. **Praticar golpe** entrega o controle ao jogador no mesmo painel. Use **Esc**, **Menu/Options** ou **Voltar à demonstração** para retornar ao golpe selecionado. **Reiniciar** restaura o adversário, a energia e as condições da habilidade.

O guia mostra o teclado remapeado do perfil principal e permite alternar os comandos exibidos para Xbox e PlayStation. **Dados** mostra os valores disponíveis e sobrepõe as caixas de colisão. O painel distingue comandos em sequência, simultâneos, mantidos e relativos ao adversário. No treino, o histórico registra as ações pressionadas.

## Arquivos e sistemas reutilizados

| Arquivo | Alteração |
| --- | --- |
| `game/index.html`, `game/selection.css`, `game/move-guide.css` | Interface do guia, retratos, categorias, painel 16:9 e rolagem interna da lista. |
| `game/move-guide.js`, `game/arena-ui.js`, `game/arena-gamepad.js` | Navegação, seleção, comandos exibidos, histórico e ciclo de vida da prévia. |
| `game/move-guide-catalog.js`, `game/champion-styles.js` | Leitura das definições reais dos golpes, dos combos, das posturas e dos especiais, com preparação específica para habilidades condicionais. |
| `game/move-demo.js`, `game/game.js`, `game/combat-v2.js` | Treino isolado e execução dos comandos normalizados na simulação do Combate 2.0. |
| `game/arena-fx.js`, `game/combat-camera.js` | Enquadramento da demonstração. A câmera normal conserva os parâmetros de partida. |

A arena da prévia roda em um documento local de mesma origem, com personagens, temporizadores e câmera próprios. Há uma prévia por vez. A simulação para com a aba oculta e o documento é removido ao sair do guia. O motor aplica as colisões, animações, áudio, efeitos e dano. O documento da prévia bloqueia a abertura de salas multiplayer.

## Validação

- No Chrome, as 293 entradas dos 16 campeões foram executadas pela simulação. Os 16 combos de assinatura registraram dois impactos nas respectivas configurações de demonstração.
- A Investida Sertaneja registrou três impactos ao ser praticada pelo teclado. A saída do treino manteve o golpe selecionado. O remapeamento, o gamepad emulado, a pausa, a velocidade, o áudio e a opção de dados também foram verificados.
- A interface foi verificada em 320 × 568, 390 × 844, 568 × 320, 1366 × 768, 1920 × 1080 e 2560 × 1440.
- Uma partida em dois navegadores verificou a entrada na sala, o movimento do convidado e a troca de reserva via WebRTC.

## Escopo dos dados

O dano e os impactos da prévia correspondem ao alvo e às condições mostrados. Efeitos que dependem de recursos, vida baixa, um alvo no ar ou outra condição usam uma preparação apropriada. Habilidades automáticas aparecem como demonstrações condicionais. A ficha mostra frame data nos golpes que têm esses dados estruturados e exibe os resultados observados nos demais. A validação usou navegador automatizado e gamepad emulado, sem medição em controles físicos ou garantia de FPS em todos os equipamentos.
