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

export type LattePatternId = 'heart' | 'tulip' | 'rosetta' | 'swan' | 'bear' | 'free';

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
  nextStep: string;
  shopBtn: string;
  albumBtn: string;
  ambienceLabels: Record<AmbienceId, string>;
  orderTicket: string;
  zenTicket: string;
  recipeNames: Record<RecipeId, string>;
  patternNames: Record<LattePatternId, string>;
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
  subtitle: 'POV de Barista 3D · Del grano al latte art',
  modeService: 'Modo Servicio',
  modeServiceDesc: 'Atiende clientes con recetas variadas, propinas y desbloqueables.',
  modeZen: 'Modo Zen / Práctica',
  modeZenDesc: 'Elige cualquier bebida y practica latte art sin prisa.',
  zenPickRecipe: 'Bebida libre',
  mute: 'Silenciar',
  unmute: 'Sonido',
  musicOn: 'Lofi',
  musicOff: 'Sin Lofi',
  backToMenu: 'Menú',
  nextStep: 'Continuar',
  shopBtn: 'Tienda',
  albumBtn: 'Álbum',
  ambienceLabels: {
    morning: 'Mañana',
    rainy: 'Lluvia',
    night: 'Noche',
  },
  orderTicket: 'COMANDA',
  zenTicket: 'SESIÓN ZEN',
  recipeNames: {
    latte: 'Latte Clásico',
    cappuccino: 'Cappuccino',
    espresso: 'Espresso Doble',
    matcha: 'Matcha Latte',
    mocha: 'Mocha Cacao',
    iced_latte: 'Iced Latte',
  },
  patternNames: {
    heart: 'Corazón',
    tulip: 'Tulipán',
    rosetta: 'Roseta',
    swan: 'Cisne',
    bear: 'Osito',
    free: 'Arte Libre',
  },
  knockPrompt: 'Golpea el portafiltro contra la knock-box para vaciar el disco usado.',
  knockActionBtn: 'Golpear portafiltro',
  knockDone: 'Portafiltro limpio.',
  grindPrompt: 'Mantén presionado para moler los granos hasta ~18 g (zona dorada).',
  grindHoldBtn: 'Mantener para moler',
  grindSweetSpot: 'Dosis',
  grindUnit: 'g',
  tampPrompt: 'Mantén presionado para bajar el tamper recto y compactar el café.',
  tampHoldBtn: 'Presionar tamper',
  tampLevel: 'Nivelado',
  tampPerfect: 'Disco compacto listo.',
  extractPrompt: 'Encaja el portafiltro y extrae el espresso hasta la zona dorada.',
  extractLockBtn: 'Encajar portafiltro',
  extractStartBtn: 'Iniciar extracción',
  extractStopBtn: 'Detener extracción',
  extractBar: 'bar',
  steamPrompt: 'Mantén presionado y desliza arriba o abajo para sostener el remolino hasta ~62 °C; suelta para parar.',
  steamHoldBtn: 'Mantener para vaporizar',
  steamZoneTooHigh: 'Muy alto (burbujas)',
  steamZoneVortex: 'Remolino sedoso',
  steamZoneTooDeep: 'Muy profundo',
  steamTemp: 'Temp.',
  steamFoam: 'Altura',
  icePrompt: 'Agrega cubos de hielo al vaso y mantén presionado para verter leche fría con remolino.',
  iceAddCubeBtn: 'Agregar hielo',
  icePourMilkBtn: 'Verter leche fría',
  iceCubesLabel: 'Hielos',
  iceMilkLabel: 'Leche fría',
  pourPrompt: 'Dibuja en la vista superior o en la taza 3D. Prueba Espuma, Palillo y Cacao.',
  pourTopViewTitle: 'Vista superior',
  pourTools: {
    foam: 'Espuma',
    blend: 'Mezclar',
    etch: 'Palillo',
    cocoa: 'Cacao',
  },
  pourGuideOn: 'Guía visible',
  pourGuideOff: 'Mostrar guía',
  pourMilkLeft: 'Leche',
  pourUndoReset: 'Limpiar taza',
  pourFinishBtn: 'Terminar arte',
  servePrompt: 'Tu bebida está lista en la bandeja. Toca la campanita para servir.',
  serveRingBell: 'Tocar campanita',
  serveSummaryTitle: 'Evaluación del Barista',
  serveDownloadPhoto: 'Guardar PNG',
  serveSharePhoto: 'Compartir',
  serveNextOrder: 'Siguiente pedido',
  serveNewZen: 'Preparar otro café',
  tipsEarned: 'Propina ganada',
  scoreGrind: 'Molienda y dosis',
  scoreTamp: 'Compactado',
  scoreExtract: 'Extracción espresso',
  scoreSteam: 'Microespuma',
  scoreIce: 'Hielo y mezcla fría',
  scoreLatteArt: 'Latte Art',
  scoreTotal: 'Calificación Final',
  ratingMaster: 'Maestro Barista',
  ratingGreat: 'Delicioso y cremoso',
  ratingCozy: 'Muy acogedor',
  ratingPractice: 'Buen intento, sigue practicando',
  customerQuotes: {
    high: [
      'Increíble, el mejor café de todo el barrio.',
      'Esa espuma está perfecta, volveré mañana.',
      'Qué aroma y qué dibujo tan bonito, gracias.',
    ],
    mid: [
      'Muy rico y calentito, justo lo que necesitaba.',
      'Buen sabor, me alegró la mañana.',
      'Agradable y bien equilibrado, gracias.',
    ],
    low: [
      'Tiene buen intento, la próxima seguro sale mejor.',
      'Se deja tomar, aunque le faltó un poquito de cariño.',
      'Gracias por el esfuerzo, seguiré viniendo.',
    ],
  },
  tips: {
    heart: 'Tip: mantén Espuma en el centro y arrastra hacia abajo para sacar la punta.',
    tulip: 'Tip: haz 2 o 3 toques de Espuma subiendo y luego corta hacia abajo por el centro.',
    rosetta: 'Tip: haz zig-zag suave con Espuma y remata con una línea recta hacia abajo.',
    swan: 'Tip: dibuja el cuerpo con Espuma y usa el Palillo para trazar el cuello y la cabeza.',
    bear: 'Tip: haz la cara y orejas con Espuma y dibuja ojos y hocico con Palillo o Cacao.',
    free: 'Tip: combina Espuma, Palillo para detalles finos y Cacao para espolvorear encima.',
  },
  shopTitle: 'Personalización de Barra',
  shopBalance: 'Propinas',
  shopSectionMugs: 'Tazas de cerámica',
  shopSectionPitchers: 'Jarras de leche',
  shopSectionSleeves: 'Mangas de barista',
  shopEquipped: 'En uso',
  shopEquip: 'Usar',
  shopBuy: 'Desbloquear',
  shopClose: 'Cerrar',
  mugNames: {
    cream: 'Piedra Crema',
    terracotta: 'Arcilla Terracota',
    sage: 'Verde Salvia',
    midnight: 'Cerámica Noche',
  },
  pitcherNames: {
    steel: 'Acero Cepillado',
    copper: 'Cobre Artesanal',
    obsidian: 'Negro Mate',
  },
  sleeveNames: {
    linen: 'Lino Crema',
    mustard: 'Tejido Mostaza',
    forest: 'Delantal Bosque',
    terracotta: 'Suéter Terracota',
  },
  albumTitle: 'Álbum de Polaroids',
  albumEmpty: 'Aún no tienes cafés guardados. Sirve tu primera bebida para crear tu álbum.',
  albumClose: 'Cerrar',
  albumSavedNotice: 'Guardado en tu álbum',
};

const EN: Translations = {
  title: 'A Coffee, Please!',
  subtitle: '3D Barista POV · From bean to latte art',
  modeService: 'Service Mode',
  modeServiceDesc: 'Serve customers with varied recipes, tips, and unlockables.',
  modeZen: 'Zen / Practice Mode',
  modeZenDesc: 'Pick any drink and practice latte art at your own pace.',
  zenPickRecipe: 'Free brew',
  mute: 'Mute',
  unmute: 'Sound',
  musicOn: 'Lofi',
  musicOff: 'No Lofi',
  backToMenu: 'Menu',
  nextStep: 'Continue',
  shopBtn: 'Shop',
  albumBtn: 'Album',
  ambienceLabels: {
    morning: 'Morning',
    rainy: 'Rainy',
    night: 'Night',
  },
  orderTicket: 'ORDER',
  zenTicket: 'ZEN SESSION',
  recipeNames: {
    latte: 'Classic Latte',
    cappuccino: 'Cappuccino',
    espresso: 'Double Espresso',
    matcha: 'Matcha Latte',
    mocha: 'Cocoa Mocha',
    iced_latte: 'Iced Latte',
  },
  patternNames: {
    heart: 'Heart',
    tulip: 'Tulip',
    rosetta: 'Rosetta',
    swan: 'Swan',
    bear: 'Bear',
    free: 'Free Pour',
  },
  knockPrompt: 'Tap the portafilter on the knock-box to pop out the spent coffee puck.',
  knockActionBtn: 'Knock puck',
  knockDone: 'Clean portafilter ready.',
  grindPrompt: 'Hold to grind roasted beans until ~18 g (golden sweet spot).',
  grindHoldBtn: 'Hold to grind',
  grindSweetSpot: 'Dose',
  grindUnit: 'g',
  tampPrompt: 'Hold to press the tamper straight down and pack an even puck.',
  tampHoldBtn: 'Press tamper',
  tampLevel: 'Level',
  tampPerfect: 'Clean compacted puck.',
  extractPrompt: 'Lock the portafilter and pull a golden espresso shot.',
  extractLockBtn: 'Lock portafilter',
  extractStartBtn: 'Pull shot',
  extractStopBtn: 'Stop shot',
  extractBar: 'bar',
  steamPrompt: 'Press, hold, and slide up or down to keep the silky vortex until ~62 °C; release to stop.',
  steamHoldBtn: 'Hold to steam',
  steamZoneTooHigh: 'Too high (bubbles)',
  steamZoneVortex: 'Silky vortex',
  steamZoneTooDeep: 'Too deep',
  steamTemp: 'Temp.',
  steamFoam: 'Depth',
  icePrompt: 'Drop ice cubes into the glass, then hold to pour cold milk swirls.',
  iceAddCubeBtn: 'Drop ice cube',
  icePourMilkBtn: 'Pour cold milk',
  iceCubesLabel: 'Ice cubes',
  iceMilkLabel: 'Cold milk',
  pourPrompt: 'Draw on the top view or 3D cup. Try Foam, Etch, and Cocoa tools.',
  pourTopViewTitle: 'Top view',
  pourTools: {
    foam: 'Foam',
    blend: 'Blend',
    etch: 'Etch',
    cocoa: 'Cocoa',
  },
  pourGuideOn: 'Guide on',
  pourGuideOff: 'Show guide',
  pourMilkLeft: 'Milk',
  pourUndoReset: 'Reset cup',
  pourFinishBtn: 'Finish art',
  servePrompt: 'Your drink is ready on the tray. Ring the service bell to serve.',
  serveRingBell: 'Ring bell',
  serveSummaryTitle: 'Barista Evaluation',
  serveDownloadPhoto: 'Save PNG',
  serveSharePhoto: 'Share',
  serveNextOrder: 'Next order',
  serveNewZen: 'Brew another cup',
  tipsEarned: 'Tip earned',
  scoreGrind: 'Grind and dose',
  scoreTamp: 'Tamping',
  scoreExtract: 'Espresso pull',
  scoreSteam: 'Microfoam',
  scoreIce: 'Ice and swirl',
  scoreLatteArt: 'Latte Art',
  scoreTotal: 'Final Score',
  ratingMaster: 'Master Barista',
  ratingGreat: 'Rich and Velvety',
  ratingCozy: 'Super Cozy',
  ratingPractice: 'Nice try, keep pouring',
  customerQuotes: {
    high: [
      'Unbelievable, easily the best coffee in the neighborhood.',
      'That foam texture is spot on. See you tomorrow.',
      'Such a cozy aroma and lovely art, thank you.',
    ],
    mid: [
      'Warm and tasty, just what I needed today.',
      'Lovely flavor, brightened up my morning.',
      'Smooth and nicely balanced, thank you.',
    ],
    low: [
      'Good effort, next cup will be even better.',
      'Not bad at all, just needed a little extra love.',
      'Thanks for brewing it, I will be back.',
    ],
  },
  tips: {
    heart: 'Tip: bloom Foam in the center, then drag straight down to pull the heart point.',
    tulip: 'Tip: stack 2 to 3 Foam blooms upward, then slice straight down through the center.',
    rosetta: 'Tip: wiggle Foam gently side to side while moving up, then slice straight down.',
    swan: 'Tip: pour the wing body with Foam, then switch to Etch for the curved neck and head.',
    bear: 'Tip: pour face and ears with Foam, then add cute eyes and snout with Etch or Cocoa.',
    free: 'Tip: mix Foam pours, fine Etch strokes, and warm Cocoa dusting.',
  },
  shopTitle: 'Barista Bar Customization',
  shopBalance: 'Tips',
  shopSectionMugs: 'Ceramic Mugs',
  shopSectionPitchers: 'Milk Pitchers',
  shopSectionSleeves: 'Barista Sleeves',
  shopEquipped: 'Equipped',
  shopEquip: 'Equip',
  shopBuy: 'Unlock',
  shopClose: 'Close',
  mugNames: {
    cream: 'Cream Stoneware',
    terracotta: 'Terracotta Clay',
    sage: 'Sage Glaze',
    midnight: 'Midnight Ceramic',
  },
  pitcherNames: {
    steel: 'Brushed Steel',
    copper: 'Artisan Copper',
    obsidian: 'Matte Espresso',
  },
  sleeveNames: {
    linen: 'Cream Linen',
    mustard: 'Mustard Knit',
    forest: 'Forest Apron',
    terracotta: 'Terracotta Knit',
  },
  albumTitle: 'Polaroid Album',
  albumEmpty: 'No saved drinks yet. Serve your first cup to start your album.',
  albumClose: 'Close',
  albumSavedNotice: 'Saved to your album',
};

export const DICT: Record<Lang, Translations> = { es: ES, en: EN };
