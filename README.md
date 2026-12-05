# Arena Milkshake

Jogo de luta com Pedro HD, modo contra a máquina e salas online.

Requer Node.js 24. Execute `node prepare-assets.mjs` uma vez e depois `node server.mjs`.

Os recursos binários do jogo estão compactados em `assets/`; o script de preparação os restaura em `game/`. O código JavaScript e HTML permanece editável em `game/`.

As salas são temporárias e são apagadas ao reiniciar o servidor.

## Personalidade dos campeões

Os perfis em `game/champion-styles.js` controlam a distância preferida, a paciência, a tendência de bloquear, o recuo e os golpes escolhidos para punir. A CPU decide apenas nos modos locais contra a máquina. Em treinamento, as opções de adversário parado e em guarda continuam disponíveis.

As sequências em `game/champion-animation.js` combinam poses próprias do elenco e as falas individuais da vitória. Pedro usa o berrante, Milk Down usa o quadro com o copo e DêDêw tem um quadro novo tomando café. Os quadros de dor disponíveis são escolhidos por intensidade e fase do impacto. A cadência da passada aproveita a distância percorrida. As luzes de antecipação são desenhadas na preparação do golpe pelo sistema existente de VFX.

As caixas de contato entre corpos têm folga por campeão em `game/combat-v2.js` e são usadas também no Clássico. A previsão online usa o mesmo cálculo para a separação. Saltos que passam por cima e os atravessamentos intencionais dos especiais conservam suas exceções.

### Sprite de café do DêDêw

Gerado com o ImageGen integrado a partir de `14-hd-idle.webp` e `14-hd-cast-1a.webp`. O derivado normalizado em 512 × 512 com transparência está em `game/frames/14-personality-coffee.png`. A pose de beber é usada na provocação e na vitória.

> Identity-preserve edit for Arena MilkShake 2D fighting-game sprite. Image 1 is the editable DêDêw neutral source, Image 2 references his owned coffee thermos. Produce ONE transparent full-body animation frame, square, where the same DêDêw raises a small stainless espresso cup to take a deliberate sip while taunting. Keep his exact glasses, hair, beard, face contours, checkered gray shirt, charcoal waistcoat, deep violet gray trousers, black shoes, realistic painterly treatment and gentle violet rim light. Keep original 3/4 orientation facing right, stance, feet, body scale, framing and margins; change only eyes and lips slightly for a satisfied sip and his cup-side hand and forearm to hold the small cup at his mouth. Other hand stays drawn naturally at his waist. Include every existing body part and both soles. Genuine transparent alpha, no ground plane, no shadows outside the silhouette, no text, no effects, no props other than the single cup. Match source pose proportions for a smooth switch in-game.
