import type { AmbienceId, MugStyleId, PitcherStyleId, SleeveStyleId } from './Storage';

export type Lang = 'es' | 'en';

export type StationId =
  | 'menu'
  | 'knock'
  | 'grind'
  | 'tamp'
  | 'extract'
  | 'steam'
  | 'ice'
  | 'pour'
  | 'serve';

export type GameMode = 'service' | 'zen';

export type RecipeId = 'latte' | 'cappuccino' | 'espresso' | 'matcha' | 'mocha' | 'iced_latte';

export type LattePatternId =
  | 'ufo'
  | 'cat_crown'
  | 'octopus'
  | 'cactus'
  | 'ghost'
  | 'saturn'
  | 'wizard_hat'
  | 'free';

export type PourToolId = 'foam' | 'blend' | 'etch' | 'cocoa';

export interface Translations {
  title: string;
  subtitle: string;
  modeService: string;
  modeServiceDesc: string;
  modeZen: string;
  modeZenDesc: string;
  zenPickRecipe: string;
  mute: string;
  unmute: string;
  musicOn: string;
  musicOff: string;
  backToMenu: string;
  shopBtn: string;
  albumBtn: string;
  settingsBtn: string;
  ambienceLabel: string;
  ambienceLabels: Record<AmbienceId, string>;
  orderTicket: string;
  zenTicket: string;
  recipeNames: Record<RecipeId, string>;
  patternNames: Record<LattePatternId, string>;
  storyRequests: Record<Exclude<LattePatternId, 'free'>, string>;
  // Stations
  knockPrompt: string;
  knockActionBtn: string;
  knockDone: string;
  grindPrompt: string;
  grindHoldBtn: string;
  grindSweetSpot: string;
  grindUnit: string;
  tampPrompt: string;
  tampHoldBtn: string;
  tampLevel: string;
  tampPerfect: string;
  extractPrompt: string;
  extractLockBtn: string;
  extractStartBtn: string;
  extractStopBtn: string;
  extractBar: string;
  steamPrompt: string;
  steamHoldBtn: string;
  steamZoneTooHigh: string;
  steamZoneVortex: string;
  steamZoneTooDeep: string;
  steamTemp: string;
  steamFoam: string;
  icePrompt: string;
  iceAddCubeBtn: string;
  icePourMilkBtn: string;
  iceCubesLabel: string;
  iceMilkLabel: string;
  pourPrompt: string;
  pourTopViewTitle: string;
  pourTools: Record<PourToolId, string>;
  pourGuideOn: string;
  pourGuideOff: string;
  pourMilkLeft: string;
  pourUndoReset: string;
  pourFinishBtn: string;
  servePrompt: string;
  serveRingBell: string;
  serveSummaryTitle: string;
  serveDownloadPhoto: string;
  serveSharePhoto: string;
  serveNextOrder: string;
  serveNewZen: string;
  tipsEarned: string;
  scoreGrind: string;
  scoreTamp: string;
  scoreExtract: string;
  scoreSteam: string;
  scoreIce: string;
  scoreLatteArt: string;
  scoreTotal: string;
  ratingMaster: string;
  ratingGreat: string;
  ratingCozy: string;
  ratingPractice: string;
  customerQuotes: {
    high: string[];
    mid: string[];
    low: string[];
  };
  tips: Record<LattePatternId, string>;
  // Shop & Album
  shopTitle: string;
  shopBalance: string;
  shopSectionMugs: string;
  shopSectionPitchers: string;
  shopSectionSleeves: string;
  shopEquipped: string;
  shopEquip: string;
  shopBuy: string;
  shopClose: string;
  mugNames: Record<MugStyleId, string>;
  pitcherNames: Record<PitcherStyleId, string>;
  sleeveNames: Record<SleeveStyleId, string>;
  albumTitle: string;
  albumEmpty: string;
  albumClose: string;
  albumSavedNotice: string;
}

const ES: Translations = {
  title: 'A Coffee, Please!',
  subtitle: 'Barista en 3D · Del grano a la taza',
  modeService: 'Modo Historia',
  modeServiceDesc: 'Clientes peculiares con figuras extravagantes y propinas.',
  modeZen: 'Modo Zen',
  modeZenDesc: 'Prepara cualquier bebida y dibuja sin prisa.',
  zenPickRecipe: 'O elige bebida para Zen',
  mute: 'Silenciar',
  unmute: 'Activar sonido',
  musicOn: 'Música Lofi',
  musicOff: 'Música apagada',
  backToMenu: 'Menú',
  shopBtn: 'Tienda',
  albumBtn: 'Álbum',
  settingsBtn: 'Opciones',
  ambienceLabel: 'Ambiente',
  ambienceLabels: {
    morning: 'Mañana',
    rainy: 'Lluvia',
    night: 'Noche',
  },
  orderTicket: 'CAP.',
  zenTicket: 'ZEN',
  recipeNames: {
    latte: 'Latte Clásico',
    cappuccino: 'Cappuccino',
    espresso: 'Espresso Doble',
    matcha: 'Matcha Latte',
    mocha: 'Mocha Cacao',
    iced_latte: 'Iced Latte',
  },
  patternNames: {
    ufo: 'OVNI Cósmico',
    cat_crown: 'Gato Emperador',
    octopus: 'Pulpo Tentacular',
    cactus: 'Cactus Bailarín',
    ghost: 'Fantasma Coqueto',
    saturn: 'Saturno Galáctico',
    wizard_hat: 'Sombrero de Mago',
    free: 'Arte Libre',
  },
  storyRequests: {
    ufo: '«Soñé que abducían mi desayuno. Ponme un OVNI en el café.»',
    cat_crown: '«Mi gato manda en casa. Hazlo con corona en este cappuccino.»',
    octopus: '«Hoy tengo ocho reuniones a la vez. Necesito un pulpo.»',
    cactus: '«Me siento desértico pero festivo: dibújame un cactus bailarín.»',
    ghost: '«Mi depa tiene ruidos raros… un fantasma simpático para hacer paces.»',
    saturn: '«Hoy necesito energía espacial. ¿Me haces a Saturno?»',
    wizard_hat: '«Este café necesita poderes arcanos: un sombrero de mago.»',
  },
  knockPrompt: 'Golpea el portafiltro para vaciar el café usado.',
  knockActionBtn: 'Golpear',
  knockDone: 'Portafiltro limpio.',
  grindPrompt: 'Mantén presionado hasta ~18 g.',
  grindHoldBtn: 'Moler',
  grindSweetSpot: 'Dosis',
  grindUnit: 'g',
  tampPrompt: 'Mantén presionado para compactar recto.',
  tampHoldBtn: 'Compactar',
  tampLevel: 'Nivel',
  tampPerfect: 'Compactado listo.',
  extractPrompt: 'Encaja el portafiltro y extrae hasta la zona dorada.',
  extractLockBtn: 'Encajar',
  extractStartBtn: 'Extraer',
  extractStopBtn: 'Detener',
  extractBar: 'bar',
  steamPrompt: 'Mantén y desliza arriba o abajo hasta ~62 °C.',
  steamHoldBtn: 'Vaporizar',
  steamZoneTooHigh: 'Muy alto',
  steamZoneVortex: 'Remolino ideal',
  steamZoneTooDeep: 'Muy profundo',
  steamTemp: 'Temp.',
  steamFoam: 'Altura',
  icePrompt: 'Agrega hielos y vierte la leche fría.',
  iceAddCubeBtn: '+ Hielo',
  icePourMilkBtn: 'Leche fría',
  iceCubesLabel: 'Hielos',
  iceMilkLabel: 'Leche',
  pourPrompt: 'Dibuja en el círculo o en la taza.',
  pourTopViewTitle: 'Taza',
  pourTools: {
    foam: 'Espuma',
    blend: 'Mezclar',
    etch: 'Palillo',
    cocoa: 'Cacao',
  },
  pourGuideOn: 'Guía',
  pourGuideOff: 'Sin guía',
  pourMilkLeft: 'Leche',
  pourUndoReset: 'Limpiar',
  pourFinishBtn: 'Terminar',
  servePrompt: 'Toca la campanita para entregar el pedido.',
  serveRingBell: 'Servir',
  serveSummaryTitle: 'Pedido entregado',
  serveDownloadPhoto: 'Guardar',
  serveSharePhoto: 'Compartir',
  serveNextOrder: 'Siguiente cliente',
  serveNewZen: 'Otro café',
  tipsEarned: 'Propina',
  scoreGrind: 'Molienda',
  scoreTamp: 'Compactado',
  scoreExtract: 'Extracción',
  scoreSteam: 'Microespuma',
  scoreIce: 'Hielo y mezcla',
  scoreLatteArt: 'Latte Art',
  scoreTotal: 'Puntaje',
  ratingMaster: 'Barista Legendario',
  ratingGreat: 'Cremoso y espectacular',
  ratingCozy: 'Muy buen café',
  ratingPractice: 'Buen intento',
  customerQuotes: {
    high: [
      '¡Exactamente lo que imaginé! Qué obra tan excéntrica.',
      'No puedo creer que dibujaste eso en espuma. Diez de diez.',
      'Voy a presumir este café todo el día, gracias.',
    ],
    mid: [
      'Qué figura tan curiosa y qué rico sabor.',
      'Tiene mucha personalidad, me encantó.',
      'Original y calentito, justo lo que quería.',
    ],
    low: [
      'Tiene un toque… abstracto. Igual está sabroso.',
      'Aprecio la valentía artística, volveré por otro.',
      'Un poco surrealista, pero me alegró el día.',
    ],
  },
  tips: {
    ufo: 'Haz el platillo con Espuma y los rayos del haz abajo con Espuma o Palillo.',
    cat_crown: 'Dibuja cara y orejas con Espuma; corona y bigotes finos con Palillo.',
    octopus: 'Haz la cabeza arriba con Espuma y saca tentáculos ondulados hacia abajo.',
    cactus: 'Traza el tronco y dos brazos levantados con Espuma; agrega detalles con Palillo.',
    ghost: 'Dibuja la sábana ondulada con Espuma y los ojitos oscuros con Palillo.',
    saturn: 'Haz el planeta en el centro y cruza los anillos en diagonal con Espuma.',
    wizard_hat: 'Traza el ala ancha abajo y el cono doblado arriba con Espuma.',
    free: 'Combina Espuma, Palillo para detalles finos y Cacao para espolvorear.',
  },
  shopTitle: 'Tienda',
  shopBalance: 'Propinas',
  shopSectionMugs: 'Tazas',
  shopSectionPitchers: 'Jarras',
  shopSectionSleeves: 'Mangas',
  shopEquipped: 'En uso',
  shopEquip: 'Usar',
  shopBuy: 'Comprar',
  shopClose: 'Cerrar',
  mugNames: {
    cream: 'Piedra Crema',
    terracotta: 'Terracota',
    sage: 'Salvia',
    midnight: 'Noche',
  },
  pitcherNames: {
    steel: 'Acero',
    copper: 'Cobre',
    obsidian: 'Negro Mate',
  },
  sleeveNames: {
    linen: 'Lino Crema',
    mustard: 'Mostaza',
    forest: 'Bosque',
    terracotta: 'Terracota',
  },
  albumTitle: 'Álbum',
  albumEmpty: 'Aún no hay cafés guardados. Sirve tu primera bebida.',
  albumClose: 'Cerrar',
  albumSavedNotice: 'Guardado',
};

const EN: Translations = {
  title: 'A Coffee, Please!',
  subtitle: '3D Barista · Bean to cup',
  modeService: 'Story Mode',
  modeServiceDesc: 'Quirky regulars requesting extravagant latte art and tips.',
  modeZen: 'Zen Mode',
  modeZenDesc: 'Brew any drink and pour freely at your own pace.',
  zenPickRecipe: 'Or pick a drink for Zen',
  mute: 'Mute',
  unmute: 'Unmute',
  musicOn: 'Lofi Music',
  musicOff: 'Music Off',
  backToMenu: 'Menu',
  shopBtn: 'Shop',
  albumBtn: 'Album',
  settingsBtn: 'Options',
  ambienceLabel: 'Ambience',
  ambienceLabels: {
    morning: 'Morning',
    rainy: 'Rainy',
    night: 'Night',
  },
  orderTicket: 'CH.',
  zenTicket: 'ZEN',
  recipeNames: {
    latte: 'Classic Latte',
    cappuccino: 'Cappuccino',
    espresso: 'Double Espresso',
    matcha: 'Matcha Latte',
    mocha: 'Cocoa Mocha',
    iced_latte: 'Iced Latte',
  },
  patternNames: {
    ufo: 'Cosmic UFO',
    cat_crown: 'Emperor Cat',
    octopus: 'Fancy Octopus',
    cactus: 'Dancing Cactus',
    ghost: 'Cozy Ghost',
    saturn: 'Galactic Saturn',
    wizard_hat: 'Wizard Hat',
    free: 'Free Pour',
  },
  storyRequests: {
    ufo: '"I dreamed aliens abducted my breakfast. Put a UFO on my latte."',
    cat_crown: '"My cat rules the house. Draw him with a crown on this cappuccino."',
    octopus: '"Eight meetings at once today. I need an octopus in my cup."',
    cactus: '"Feeling desert-chic and festive: pour me a dancing cactus."',
    ghost: '"My apartment has weird noises… a friendly ghost to make peace."',
    saturn: '"Need some cosmic energy today. Can you pour Saturn?"',
    wizard_hat: '"This brew needs arcane power—give me a wizard hat."',
  },
  knockPrompt: 'Tap the portafilter to clear the spent puck.',
  knockActionBtn: 'Knock',
  knockDone: 'Portafilter clean.',
  grindPrompt: 'Hold to grind until ~18 g.',
  grindHoldBtn: 'Grind',
  grindSweetSpot: 'Dose',
  grindUnit: 'g',
  tampPrompt: 'Hold to press straight down.',
  tampHoldBtn: 'Tamp',
  tampLevel: 'Level',
  tampPerfect: 'Puck ready.',
  extractPrompt: 'Lock the portafilter and pull into the golden zone.',
  extractLockBtn: 'Lock',
  extractStartBtn: 'Extract',
  extractStopBtn: 'Stop',
  extractBar: 'bar',
  steamPrompt: 'Hold and slide up or down until ~62 °C.',
  steamHoldBtn: 'Steam',
  steamZoneTooHigh: 'Too high',
  steamZoneVortex: 'Silky vortex',
  steamZoneTooDeep: 'Too deep',
  steamTemp: 'Temp.',
  steamFoam: 'Depth',
  icePrompt: 'Add ice cubes, then pour cold milk.',
  iceAddCubeBtn: '+ Ice',
  icePourMilkBtn: 'Cold milk',
  iceCubesLabel: 'Ice',
  iceMilkLabel: 'Milk',
  pourPrompt: 'Draw on the circle pad or the 3D cup.',
  pourTopViewTitle: 'Cup',
  pourTools: {
    foam: 'Foam',
    blend: 'Blend',
    etch: 'Etch',
    cocoa: 'Cocoa',
  },
  pourGuideOn: 'Guide',
  pourGuideOff: 'No guide',
  pourMilkLeft: 'Milk',
  pourUndoReset: 'Clear',
  pourFinishBtn: 'Finish',
  servePrompt: 'Ring the bell to serve the order.',
  serveRingBell: 'Serve',
  serveSummaryTitle: 'Order Served',
  serveDownloadPhoto: 'Save',
  serveSharePhoto: 'Share',
  serveNextOrder: 'Next customer',
  serveNewZen: 'Another cup',
  tipsEarned: 'Tip',
  scoreGrind: 'Grind',
  scoreTamp: 'Tamp',
  scoreExtract: 'Extract',
  scoreSteam: 'Microfoam',
  scoreIce: 'Ice & swirl',
  scoreLatteArt: 'Latte Art',
  scoreTotal: 'Score',
  ratingMaster: 'Legendary Barista',
  ratingGreat: 'Velvety & bold',
  ratingCozy: 'Lovely brew',
  ratingPractice: 'Nice try',
  customerQuotes: {
    high: [
      'Exactly what I pictured! What an eccentric masterpiece.',
      'I cannot believe you poured that in foam. Ten out of ten.',
      'I am showing this cup off all day, thank you.',
    ],
    mid: [
      'Such a quirky figure and great flavor too.',
      'Full of personality, I love it.',
      'Original and cozy, just what I wanted.',
    ],
    low: [
      'A bit… abstract. Still tastes great though.',
      'I admire the artistic courage, I will be back.',
      'Slightly surreal, definitely made my day.',
    ],
  },
  tips: {
    ufo: 'Pour the saucer with Foam, then add tractor beam lines underneath.',
    cat_crown: 'Pour the cat head and ears with Foam; add crown and whiskers with Etch.',
    octopus: 'Pour the dome head up top and curl tentacles downward.',
    cactus: 'Pour the trunk and raised arms with Foam; refine details with Etch.',
    ghost: 'Pour the wavy sheet silhouette with Foam and dot dark eyes with Etch.',
    saturn: 'Pour the central planet and sweep tilted rings diagonally across.',
    wizard_hat: 'Pour the wide brim below and the bent pointy cone above.',
    free: 'Mix Foam pours, fine Etch lines, and warm Cocoa dusting.',
  },
  shopTitle: 'Shop',
  shopBalance: 'Tips',
  shopSectionMugs: 'Mugs',
  shopSectionPitchers: 'Pitchers',
  shopSectionSleeves: 'Sleeves',
  shopEquipped: 'Equipped',
  shopEquip: 'Equip',
  shopBuy: 'Buy',
  shopClose: 'Close',
  mugNames: {
    cream: 'Cream Stone',
    terracotta: 'Terracotta',
    sage: 'Sage',
    midnight: 'Midnight',
  },
  pitcherNames: {
    steel: 'Steel',
    copper: 'Copper',
    obsidian: 'Matte Black',
  },
  sleeveNames: {
    linen: 'Cream Linen',
    mustard: 'Mustard',
    forest: 'Forest',
    terracotta: 'Terracotta',
  },
  albumTitle: 'Album',
  albumEmpty: 'No saved drinks yet. Serve your first cup.',
  albumClose: 'Close',
  albumSavedNotice: 'Saved',
};

export const DICT: Record<Lang, Translations> = { es: ES, en: EN };
