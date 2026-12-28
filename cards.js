// ===== Egg Card Clash: every card's stats and ability =====
// A card's identity is its design and its family (album). Swapped and the finishes are stronger versions of the same card.
// Each full-art story picture is its own card with its own name and ability.
(function () {
'use strict';
const ALBUMS = ['Dragon', 'Warp', 'Mystic', 'Void'];

// ---- ability building blocks (CUE-style) ----
// when: play | draw | hand (end of each turn while in hand) | ret (when returned to the deck after being played) | start (start of each round)
// effects: self, hand, played, deck, oppPlayed, oppHand, burn, lock, drain, gain, cost, inflate, ppt, ramp, copy, shield
const A = (when, cond, ...eff) => ({ when, cond, eff });
const play = (...e) => A('play', null, ...e), draw = (...e) => A('draw', null, ...e), hand = (...e) => A('hand', null, ...e);
const playIf = (c, ...e) => A('play', c, ...e), ret = (c, ...e) => A('ret', c, ...e), start = (...e) => A('start', null, ...e);
const self = (p, perm) => ({ t: 'self', p, perm }), handB = (p, f, perm) => ({ t: 'hand', p, f, perm }), played = (p, f) => ({ t: 'played', p, f });
const deck = (p, f) => ({ t: 'deck', p, f }), oppPlayed = p => ({ t: 'oppPlayed', p }), oppHand = (p, perm) => ({ t: 'oppHand', p, perm });
const burn = (p, n) => ({ t: 'burn', p, n }), lock = (n, k) => ({ t: 'lock', n, k: k || 1 }), drain = e => ({ t: 'drain', e }), gain = e => ({ t: 'gain', e });
const cost = (e, f, perm) => ({ t: 'cost', e, f, perm }), inflate = e => ({ t: 'inflate', e }), ppt = p => ({ t: 'ppt', p }), ramp = p => ({ t: 'ramp', p });
const copy = k => ({ t: 'copy', k }), shield = () => ({ t: 'shield' }), perPlayed = p => ({ t: 'perPlayed', p }), perHand = (p, f) => ({ t: 'perHand', p, f });
const breath = p => ({ t: 'breath', p }), overheat = (p, l) => ({ t: 'overheat', p, l }), swap = () => ({ t: 'swap' }), rewind = () => ({ t: 'rewind' });
const fortune = p => ({ t: 'fortune', p }), transmute = k => ({ t: 'transmute', k }), steal = p => ({ t: 'steal', p });
const SAME = { album: 'self' }, COLL = { coll: 'self' }, ANY = {}, FA = { fa: true };
// conditions
const C = { alone: { c: 'alone' }, losing: { c: 'losing' }, winning: { c: 'winning' }, last: { c: 'last' }, first: { c: 'first' }, lost: { c: 'lostTurn' }, won: { c: 'wonTurn' },
  withSame: n => ({ c: 'withAlbum', n }), mixed: n => ({ c: 'mixed', n }), withColl: n => ({ c: 'withColl', n }), arena: { c: 'arena' }, full: { c: 'fullHand' } };

// ---- the regular designs: [cost, ability] — abilities follow what the picture is ----
const D = {
 'Dragon Egg': [5, playIf(C.arena, self(25))], 'Warp Egg': [4, play(gain(3))], 'Mystic Egg': [5, play(handB(6, SAME))], 'Void Egg': [5, play(oppHand(5, true))],
 'Moonglow': [4, hand(self(4, true))], 'Half Light': [3, play(handB(5, SAME))], 'Low Light': [2, playIf(C.losing, self(22))], 'Planet Egg': [9, null],
 'Starfield': [5, play(played(8, ANY))], 'Speck': [1, play(perHand(2, ANY))], 'Gemstones': [3, play(gain(3))], 'Gem Glow': [4, hand(cost(1, COLL))],
 'Gemstorm': [6, play(handB(10, SAME))], 'Gemlight': [3, draw(cost(2, null, true))], 'Halo Sky': [5, play(shield())], 'Halo Glow': [4, play(handB(5, ANY, true))],
 'Sparks Fly': [3, play(burn(6, 3))], 'Spark Glow': [2, play(burn(4, 2))], 'Star Storm': [7, play(oppPlayed(10))], 'Star Glow': [3, hand(self(3, true))],
 'Plus Sky': [5, play(ppt(6))], 'Plus Glow': [3, ret(C.lost, self(10, true))], 'Starlets': [2, play(perPlayed(6))], 'Sparklet': [1, playIf(C.withSame(1), self(14))],
 'Gem Shower': [6, play(handB(4, ANY, true))], 'Bright Gem': [6, play(cost(2, SAME))], 'Sparkles': [2, play(played(5, SAME))], 'Glowsparks': [4, play(perPlayed(9))],
 'Thinsparks': [2, play(burn(3, 4))], 'Thin Glows': [3, hand(self(2, true))], 'Plus Field': [5, play(deck(3, COLL))], 'Pluslight': [4, play(played(7, ANY))],
 'Starshower': [6, play(perHand(4, SAME))], 'Starshot': [3, playIf(C.alone, self(26))], 'Streamwave': [4, play(perPlayed(8))],
 'On Break': [2, hand(gain(1))], 'Brb': [3, ret(null, cost(1, null, true))],
 'Afterimage': [4, play(copy(.5))], 'Sonar': [3, draw(self(8, true))], 'Heartbeat': [4, ramp(6)], 'Tremor': [6, play(oppPlayed(6), lock(1))],
 'Lifeline': [4, ret(C.lost, self(14, true))], 'Drift': [3, hand(cost(1, null))], 'Glide': [3, draw(cost(1, null, true))], 'Bounce': [3, ret(C.won, self(8, true))],
 'Ascend': [5, ramp(8)], 'Twister': [7, play(oppPlayed(8), drain(2))], 'Afloat': [3, play(shield())], 'Gemini': [5, play(copy(.6))],
 'Crisscross': [4, play(lock(1, 2))], 'Twins': [4, playIf(C.withColl(1), self(20))], 'Over Under': [4, playIf(C.losing, self(16)), playIf(C.winning, oppPlayed(6))],
 'Flock': [5, play(perPlayed(10))], 'Ripple': [3, play(handB(4, ANY))],
 'Fastball': [3, draw(cost(2, null, true)), playIf(C.first, self(12))], 'Topsyturvy': [5, play(oppHand(4))], 'Energyloop': [4, play(gain(4))], 'Slingshot': [4, ramp(7)],
 'Geyser': [6, playIf(C.last, self(30))], 'Firework': [6, play(burn(8, 3))], 'Sparklers': [3, play(burn(5, 2), played(4, ANY))], 'Egg Bomb': [8, play(oppPlayed(14))],
 'Splat': [3, play(oppPlayed(5))],
 'Drizzle': [2, play(oppHand(3))], 'Raincloud': [5, play(oppHand(5, true))], 'Hailstorm': [7, play(oppPlayed(9), burn(5, 2))],
 'Patchwork': [5, play(perHand(3, ANY))], 'Plaid': [4, playIf(C.withColl(1), self(18))], 'Shoreline': [4, play(cost(1, ANY))], 'Slant Swap': [4, play(copy(.5))],
 'Quarters': [6, playIf(C.full, self(30))],
 'Pyramid': [7, ramp(10)], 'Summit': [8, playIf(C.last, self(35))], 'Egg Hill': [5, ramp(6)], 'Candy Jar': [4, play(drain(3))], 'Anthill': [6, play(perPlayed(12))],
 'Scatter': [3, play(lock(1))],
 'Crushed': [5, play(oppPlayed(7))], 'Hydropress': [6, play(oppHand(6, true))], 'Sunburst': [7, play(burn(7, 3))], 'Ripples': [3, play(handB(5, ANY))],
 'Aura': [5, play(handB(7, SAME, true))], 'Mending': [4, ret(C.lost, self(16, true))], 'Reassemble': [5, ret(null, self(6, true))], 'Dust Ring': [4, play(inflate(1))],
 'Nebula': [6, hand(self(5, true))], 'Egg Planet': [9, playIf(C.arena, self(30))], 'Circlet': [5, play(played(9, SAME))], 'Orbit': [6, play(ppt(8))],
 'Conductor': [5, play(handB(8, ANY))], 'Egg Choir': [5, play(perPlayed(11))], 'The Crew': [6, playIf(C.withSame(2), self(30))], 'Overlap': [4, play(copy(.5))],
 'Reflection': [4, play(copy(.7))], 'Compass': [3, draw(self(6, true)), draw(gain(1))], 'Seesaw': [4, playIf(C.losing, self(20))], 'Scales': [5, playIf(C.losing, oppPlayed(10))]
};

// ---- full-art twists: each story title adds its own effect on top of the design's (stronger) ability ----
const TW = [
 [/telescope|viewfinder|map stars|compass|north star|lighthouse|watch party|night owl|listening/i, 'scout'],
 [/lamp|spotlight|neon|disco|ring light|glow stickers|dance tile|aurora|first light|lantern/i, 'light'],
 [/jackpot|crown|mine cart|cavern|cave mouth|gold|sweet shop|gumball/i, 'treasure'],
 [/potion|angel|rescue|mending|glue|lifeline|monitor|healing|suit up|powering up/i, 'heal'],
 [/storm|tornado|epicentre|blast|deep charge|last light|collider|break in the/i, 'storm'],
 [/blacksmith|ember|fire|sparkler|fizz|sun egg|spark in a jar|egg bursts/i, 'fire'],
 [/taken|eclipse|void gate|shadow|door on the hill|long tunnel|spreading|paused|stand by/i, 'dark'],
 [/shower|puddle|koi|zen|leaf raft|bubble|geyser|thar she|rain|pebble|island|sea of|mirror ice|back seat|warm inside|pines/i, 'water'],
 [/conga|cheer|chorus|crew|murmuration|ant farm|marbles|sprinkles|flock|main street/i, 'crowd'],
 [/double|twins|mirror|reflection|gemini|half and half|even scales|phases|hourglass|wallpaper|stained glass/i, 'twin'],
 [/plane|outrunning|strike|into the bat|slingshot|bungee|swing ride|switchbacks|net|stepping|top of the loop|other side/i, 'speed'],
 [/giant|summit|foot|planetrise|earthrise|atom|solar system|crown of stars|nebula in a jar|dragon's eye|crystal ball|globe/i, 'big'],
 [/countdown|on break|rainy day|tape|drumbeat|echoes|contact|high wire/i, 'quiet'],
 [/ludo|noughts|full house|en garde|weigh-in|one more|scales|quarters|trash compactor|closing doors/i, 'game'],
 [/press|off the counter|splat|scoop|citrus|mint/i, 'sweet']
];
const TWIST = {
 scout: [draw(gain(2)), 'When drawn, gain +2 energy.'], light: [play(played(10, ANY)), ''], treasure: [play(gain(4)), ''], heal: [ret(C.lost, self(18, true)), ''],
 storm: [play(oppPlayed(10)), ''], fire: [play(burn(8, 3)), ''], dark: [play(lock(1)), ''], water: [play(cost(1, ANY)), ''], crowd: [play(perPlayed(10)), ''],
 twin: [play(copy(.5)), ''], speed: [draw(cost(2, null, true)), ''], big: [ramp(10), ''], quiet: [hand(self(4, true)), ''], game: [playIf(C.winning, self(20)), ''],
 sweet: [play(drain(3)), '']
};
const ALBUM_TWIST = { 0: 'fire', 1: 'speed', 2: 'light', 3: 'dark' };


// ================= families × pictures =================
// Every card's ability comes from two things: its family's style, and what its picture shows.
//  Dragon: power and fire.  Warp: speed and warping.  Mystic: magic and effects.  Void: slow, sturdy, void-like.
// Each picture belongs to a theme; the theme says which of its family's moves fit it (a Dragon Fastball throws a fireball, a Warp one arrives early).
const R = x => Math.max(1, Math.round(x));
const MECH = {
  // Dragon
  burn: c => [play(burn(R(3 + c * 1.2), 2))],
  scorch: c => [play(oppPlayed(R(2 + c * 1.1)))],
  breath: c => [play(breath(R(5 + c * 2)))],
  spreading: c => [play(burn(R(2 + c * .7), 2)), playIf(C.withSame(1), burn(R(3 + c), 2))],
  rage: c => [playIf(C.losing, self(R(6 + c * 3.2)))],
  inferno: c => [playIf(C.last, self(R(8 + c * 3.5)))],
  roar: c => [play(played(R(2 + c * 1.1), SAME))],
  overheat: c => [play(overheat(R(6 + c * 3.5), R(3 + c * 1.2)))],
  // Warp
  gain: c => [play(gain(R(1 + c / 3)))],
  fast: c => c >= 4 ? [draw(cost(1, null, true), gain(1))] : [draw(gain(2))],
  echo: c => [play(copy(c >= 5 ? .5 : .35))],
  swap: c => [play(swap())],
  timewarp: c => [play(inflate(1))],
  quick: c => [playIf(C.first, self(R(4 + c * 2.2)))],
  rewind: c => [ret(null, rewind())],
  combo: c => [play(perPlayed(R(3 + c * 1.2)))],
  // Mystic
  allies: c => [play(played(R(2 + c * 1.1), ANY))],
  ench: c => [play(ppt(R(2 + c * .9)))],
  bless: c => [play(deck(R(c * .5), SAME))],
  wards: c => [play(shield(), self(R(c * 1.5)))],
  curse: c => [play(oppHand(R(3 + c * 1.2)))],
  fortune: c => [play(fortune(R(4 + c * 2.2)))],
  spellbook: c => [play(perHand(R(1 + c * .6), SAME))],
  transmute: c => [play(transmute(c >= 5 ? 4 : 3))],
  // Void
  ramp: c => [play(ramp(R(3 + c * 1.1)))],
  growHand: c => [hand(self(R(1 + c * .45), true))],
  drain: c => [play(drain(R(1 + c / 3)))],
  steal: c => [play(steal(R(3 + c * 1.4)))],
  lock: c => [play(lock(1, c >= 6 ? 2 : 1))],
  heavy: c => [],
  blackhole: c => [play(oppHand(R(c * .45), true))],
  patience: c => [playIf(C.alone, self(R(8 + c * 3.4)))],
};
// in its own arena a card's magic wakes up
const ARENA_MAGIC = [c => playIf(C.arena, self(R(4 + c * 1.5))), c => playIf(C.arena, gain(2)), c => playIf(C.arena, played(R(2 + c * .6), ANY)), c => playIf(C.arena, ramp(R(2 + c * .6)))];
// which moves each theme can use, per family [Dragon, Warp, Mystic, Void]
const HOOK = {
  throw: [['breath', 'burn', 'overheat'], ['quick', 'fast', 'rewind'], ['fortune', 'allies'], ['heavy', 'steal']],
  burst: [['scorch', 'spreading', 'burn'], ['gain', 'timewarp'], ['curse', 'fortune'], ['blackhole', 'drain']],
  fire: [['burn', 'spreading', 'overheat'], ['combo', 'quick'], ['ench', 'transmute'], ['drain', 'growHand']],
  storm: [['scorch', 'inferno'], ['timewarp', 'swap'], ['curse', 'ench'], ['lock', 'blackhole']],
  water: [['rage', 'scorch'], ['gain', 'rewind'], ['bless', 'wards'], ['growHand', 'patience']],
  space: [['inferno', 'roar'], ['swap', 'echo'], ['spellbook', 'ench'], ['blackhole', 'heavy', 'ramp']],
  light: [['roar', 'breath'], ['echo', 'quick'], ['allies', 'bless'], ['patience', 'steal']],
  treasure: [['rage', 'overheat'], ['gain', 'fast'], ['transmute', 'fortune'], ['drain', 'ramp']],
  heal: [['rage', 'roar'], ['rewind', 'gain'], ['wards', 'bless'], ['growHand', 'ramp']],
  crowd: [['roar', 'spreading'], ['combo', 'echo'], ['allies', 'spellbook'], ['ramp', 'lock']],
  growth: [['inferno', 'overheat'], ['quick', 'combo'], ['bless', 'ench'], ['ramp', 'growHand']],
  pause: [['inferno', 'rage'], ['fast', 'rewind'], ['ench', 'wards'], ['growHand', 'patience']],
  mirror: [['breath', 'roar'], ['echo', 'swap'], ['fortune', 'allies'], ['steal', 'patience']],
  games: [['rage', 'inferno'], ['swap', 'quick'], ['fortune', 'curse'], ['patience', 'lock']],
  crush: [['scorch', 'breath'], ['timewarp', 'swap'], ['curse', 'transmute'], ['steal', 'blackhole']],
  sound: [['roar', 'scorch'], ['echo', 'fast'], ['spellbook', 'curse'], ['lock', 'drain']],
  loop: [['overheat', 'spreading'], ['rewind', 'gain'], ['ench', 'transmute'], ['ramp', 'drain']],
  scatter: [['spreading', 'burn'], ['timewarp', 'combo'], ['curse', 'fortune'], ['lock', 'blackhole']],
  guide: [['inferno', 'roar'], ['fast', 'quick'], ['spellbook', 'bless'], ['patience', 'growHand']],
  dark: [['breath', 'rage'], ['timewarp', 'swap'], ['curse', 'wards'], ['blackhole', 'lock', 'steal']],
};
const PIC = {
  throw: 'Fastball|Into the Bat|Strike|Slingshot|Paper Plane|Star Arrow|Nothing but Net|Starshot|Reverse Bungee',
  burst: 'Firework|Egg Bomb|Egg Bursts|Deep Charge|Last Light|Sparklers|Sparkler Bouquet|Fizz|Afterimage|Outrunning the Blast|Energyloop|The Collider|Atom|Splat',
  fire: 'Sparks Fly|Blacksmith|Spark Glow|Ember Drift|Spark in a Jar|Sparkles|Sparkler|Sunburst|Sun Egg|Fire Tornado|Fire on the Water|Thinsparks|Glowsparks',
  storm: 'Star Storm|Wishing Storm|Hailstorm|Watching the Storm|Twister|Storm Eye|Break in the Storm|Tremor|Epicentre|Gemstorm',
  water: 'Drizzle|Rain Collector|Raincloud|Rainy Day In|Geyser|Thar She Blows|Ripple|Ripples|Koi Pond|Zen Garden|Shoreline|The Island|Bathroom Shower|Gem Shower|Puddle Wish|Leaf Rafts|Drift|In a Bubble|Bubble Up|Afloat|Mirror Ice|Back Seat',
  space: 'Nebula|Nebula in a Jar|Starfield|Adrift|Egg Planet|Planetrise|Earthrise|Planet Egg|Orbit|Solar System|Halo Sky|Saucer|Plus Constellation|Starshower|Fallen Star|Crown of Stars|Speck|One Speck|Moonglow|Rooftop Telescope|Circlet|Starlets|Map Stars',
  light: 'Pluslight|Crossed Spotlights|Thin Glows|Foggy Lamp|Star Glow|Glow Stickers|Globe Lamp|Ring Light Selfie|Lighthouse Gem|Disco Gem|Gemlight|Aurora|First Light|Glow Combo|Half Light|Low Light|Neon City|Dance Tile|Star Pendant|Eye Sparkle|Sparklet',
  treasure: 'Gemstones|Crystal Cavern|Gem Glow|Cave Mouth|Jackpot|Mine Cart|Bright Gem|Gem Crown|Sea of Gold|Candy Jar|The Sweet Shop|Gumball|Sprinkles',
  heal: 'Plus Glow|Healing Potion|Plus Sky|Rescue Light|Lifeline|Monitor|Mending|Glue Job|Reassemble|Suit Up|Guardian Angel|Halo Glow|Glitter Glue|Aura|Powering Up',
  crowd: 'Flock|Murmuration|Streamwave|Conga Line|Watch Party|Egg Choir|Frog Chorus|Conductor|Dawn Chorus|The Crew|Ship\'s Crew|Anthill|Ant Farm|Cheer Squad|Main Street',
  growth: 'Ascend|Summit|From the Foot|Pyramid|Egg Hill|Sledging|Giant Among Ants|Heartbeat|Drumbeat|Plus Field',
  pause: 'On Break|Paused Tape|Brb|Please Stand By|Countdown|Listening In|Night Owl|Glide|Warm Inside|Shelter in the Pines',
  mirror: 'Reflection|Mirror Selfie|Gemini|Twins|Double Scoop|Overlap|Stained Glass|Slant Swap|Shadow Line|Hourglass|Switchbacks',
  games: 'Scales|Weigh-In|Seesaw|Even Scales|One More|Over Under|High Wire|Quarters|Phases|Ludo Board|Noughts and Crosses|En Garde|Crisscross|Full House|Plaid|Wallpaper|Patchwork|Pebble Beach|Half and Half',
  crush: 'Crushed|Closing Doors|Trash Compactor|Hydropress|Citrus Press|Mint Press|Off the Counter',
  sound: 'Sonar|Contact|Echoes in the Cave',
  loop: 'Topsyturvy|Top of the Loop|The Other Side|Swing Ride|Stepping Stones|Bounce|Viewfinder',
  scatter: 'Scatter|Marbles|Dust Ring|Dust Bunnies',
  guide: 'Compass|North Star|The Crystal Ball|The Dragon\'s Eye|Warp Egg|The Door on the Hill|The Long Tunnel|Mystic Egg|Dragon Egg',
  dark: 'Eclipse|The Void Gate|Taken|Spreading|Void Egg',
};
const THEME = {}; for (const k in PIC) for (const n of PIC[k].split('|')) THEME[n] = k;
// pictures that mix things together reward mixing families
const MIXY = /Patchwork|Stained Glass|Plaid|Wallpaper|Half and Half|Glow Combo|Overlap|Full House|Pebble Beach|Quarters|Phases|Main Street|The Crew|Ship's Crew/;
// each sub-collection has its own small signature, whatever the family
const COLLMOVE = {
  'Starting Soon': c => playIf(C.first, self(R(2 + c * .9))),            // the show is starting: strong openers
  'The original loop': c => play(ramp(R(1 + c * .4))),                     // loops come back a little stronger
  'Word morphs': c => playIf(C.withColl(1), self(R(4 + c * 1.2))),         // words join up with other words
  'Throws and bursts': c => play(oppPlayed(R(1 + c * .5))),                // everything thrown lands on someone
  'Rise groups': c => play(ppt(R(1 + c * .4))),                            // rising all round long
  'Stacking': c => play(played(R(1 + c * .6), COLL)),                      // stacks hold each other up
  'Plaid': c => playIf(C.mixed(2), self(R(3 + c * 1.2))),                  // plaid is many colours woven together
  'Rain': c => play(oppHand(R(1 + c * .5))),                               // the rain soaks the other side's hand
  'BRB': c => hand(self(R(1 + c * .3), true)),                             // away from the screen, getting ready
};
// the four family eggs keep a signature move
const EGGS = { 'Dragon Egg': ['inferno', 'roar'], 'Warp Egg': ['gain', 'fast'], 'Mystic Egg': ['allies', 'spellbook'], 'Void Egg': ['blackhole', 'ramp'] };
const hsh = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
// measured in test battles: how much a card's Power is nudged for each move it carries (moves that over-perform get a smaller body)
const MECHMUL = {"allies": 1.042, "arena": 0.824, "blackhole": 1.083, "bless": 1.044, "breath": 1.212, "burn": 1.037, "coll": 0.999, "combo": 0.951, "curse": 1.178, "drain": 1.056, "echo": 0.597, "ench": 1.067, "fast": 1.189, "fortune": 0.942, "gain": 0.985, "growHand": 1.109, "heavy": 1.054, "inferno": 1.026, "lock": 1.128, "mixed": 0.938, "overheat": 0.903, "patience": 0.947, "quick": 1.096, "rage": 1.143, "ramp": 1.221, "rewind": 1.054, "roar": 1.175, "scorch": 1.133, "spellbook": 1.043, "spreading": 1.164, "steal": 0.689, "swap": 0.56, "timewarp": 0.843, "transmute": 0.726, "wards": 1.247};
// family stat styles: [cost change, Power multiplier]
const FAMSTAT = [[0, 1.14], [-1, .90], [0, 1.02], [1, 1.21]];
// themes that sit close to each other: a card that would copy another tries its picture's neighbouring themes
const RELATED = {
  throw: ['burst', 'games'], burst: ['fire', 'scatter'], fire: ['burst', 'light'], storm: ['water', 'dark'], water: ['heal', 'storm'],
  space: ['light', 'dark'], light: ['treasure', 'space'], treasure: ['light', 'growth'], heal: ['growth', 'water'], crowd: ['sound', 'growth'],
  growth: ['heal', 'crowd'], pause: ['loop', 'guide'], mirror: ['games', 'loop'], games: ['mirror', 'crowd'], crush: ['storm', 'dark'],
  sound: ['crowd', 'storm'], loop: ['mirror', 'pause'], scatter: ['burst', 'crowd'], guide: ['light', 'pause'], dark: ['space', 'crush'],
};
// words in a card's own name that point at a theme (Koi Pond leans water, Black Sun leans dark)
const NAMEHINT = [
  [/star|sun|planet|nebula|moon|orbit|comet|galax|cosmic|world|rise\b/i, 'space'], [/gem|gold|crown|jackpot|candy|treasure|jewel|coin/i, 'treasure'],
  [/light|glow|lamp|shine|beacon|halo|neon|bright/i, 'light'], [/fire|ember|burn|blaze|flame|spark|heat|smoke/i, 'fire'],
  [/rain|pond|koi|water|sea|bubble|ice|lily|wave|tide|river|fish/i, 'water'], [/storm|thunder|twister|hail|wind|quake/i, 'storm'],
  [/press|crush|compactor|door|squash|smash/i, 'crush'], [/heal|mend|glue|kintsugi|potion|life|rescue|angel|suit|power|shrine/i, 'heal'],
  [/crew|choir|party|squad|flock|crowd|band|team|ride/i, 'crowd'], [/echo|sonar|sound|drum|beat|song|bell/i, 'sound'],
  [/loop|swing|bounce|turn|spin|round/i, 'loop'], [/dust|scatter|marble|bunn|confetti|crumb/i, 'scatter'],
  [/void|eclipse|dark|shadow|black|night|gate|taken|teleport/i, 'dark'], [/mirror|twin|double|gemini|reflect|copy|pair/i, 'mirror'],
  [/up\b|summit|hill|ascend|climb|grow|tower/i, 'growth'], [/arrow|shot|throw|ball|plane|bolt|blast|outrun/i, 'throw'],
  [/pause|wait|sleep|break|rest|shelter|owl/i, 'pause'], [/compass|map|guide|door|tunnel|path|eye/i, 'guide'], [/game|board|dice|scale|even|tic|cross/i, 'games'],
];
// other versions of each sub-collection's signature, used when the usual one would make a copy of another card
const COLLALT = {
  'Starting Soon': [c => playIf(C.first, gain(R(1 + c / 4))), c => playIf(C.first, played(R(1 + c * .5), ANY))],
  'The original loop': [c => hand(self(R(1 + c * .25), true)), c => playIf(C.last, ramp(R(2 + c * .6)))],
  'Word morphs': [c => playIf(C.withColl(1), played(R(2 + c * .6), COLL)), c => playIf(C.withColl(1), gain(R(1 + c / 4)))],
  'Throws and bursts': [c => play(burn(R(1 + c * .5), 2)), c => play(oppHand(R(1 + c * .4)))],
  'Rise groups': [c => play(ramp(R(1 + c * .45))), c => playIf(C.losing, ppt(R(2 + c * .6)))],
  'Stacking': [c => play(perPlayed(R(1 + c * .6))), c => play(deck(R(1 + c * .25), COLL))],
  'Plaid': [c => playIf(C.mixed(2), gain(R(1 + c / 4))), c => playIf(C.mixed(2), played(R(2 + c * .6), ANY))],
  'Rain': [c => play(drain(R(1 + c / 5))), c => play(oppPlayed(R(1 + c * .45)))],
  'BRB': [c => draw(gain(R(1 + c / 4))), c => playIf(C.alone, self(R(4 + c * 1.4)))],
};
// n = 0 builds the card the usual way. Higher n gives the next different version, for when the usual one would be an exact copy of another card.
function buildCard(card, n = 0) {
  const fi = ALBUMS.indexOf(card.album), d = D[card.design] || [4];
  const theme = THEME[card.name] || THEME[card.design] || 'light', egg = EGGS[card.design] && !card.fa, keys = egg ? EGGS[card.design] : HOOK[theme][fi];
  const h = hsh(card.name + card.design), k1 = keys[h % keys.length], k2 = keys[(h + 1) % keys.length];
  // move choices, best fit first: the usual pick, then themes the card's own name points at, then the rest of its theme, then neighbouring themes
  const hint = NAMEHINT.filter(([re]) => re.test(card.nn || card.name)).map(x => x[1]);
  const pool = [];const add = k => { if (MECH[k] && !pool.includes(k)) pool.push(k); };
  add(k1); if (card.fa) add(k2);
  if (!egg) { for (const t of hint) if (t !== theme) HOOK[t][fi].forEach(add); keys.forEach(add); for (const t of RELATED[theme]) HOOK[t][fi].forEach(add); }
  const moveSets = card.fa ? [[k1, k2]] : [[k1]];
  if (!egg) { if (card.fa) { for (let i = 0; i < pool.length; i++) for (let j = 0; j < pool.length; j++) if (i !== j) moveSets.push([pool[i], pool[j]]);
    moveSets.splice(1, moveSets.length, ...moveSets.slice(1).filter(m => m.slice().sort().join() !== [k1, k2].sort().join())); }
    else pool.forEach(k => moveSets.push([k])); }
  const seen = new Set(), uniq = moveSets.filter(m => { const k = m.slice().sort().join(); if (seen.has(k)) return false; seen.add(k); return true; });
  // order of things to vary: moves, then the sub-collection signature, then the arena magic, then a one-step cost change
  const nm = uniq.length, nt = 1 + (COLLALT[card.coll] && !egg ? COLLALT[card.coll].length : 0);
  let i = n, mi = i % nm; i = Math.floor(i / nm); const ti = i % nt; i = Math.floor(i / nt); const flip = i % 2; i = Math.floor(i / 2);
  const nudge = [0, 1, -1, 2, -2][i]; if (nudge === undefined) return null;
  const c0 = Math.max(1, Math.min(10, d[0] + nudge)), c = Math.max(1, Math.min(10, c0 + FAMSTAT[fi][0]));   // abilities are sized to what the card actually costs
  const [m1, m2] = uniq[mi];
  let abs = MECH[m1](card.fa ? c + 1 : c), mk = [m1];
  if (card.fa && m2 && m2 !== m1) { abs = abs.concat(MECH[m2](Math.max(1, c - 1))); mk.push(m2); }
  let arena = (h >> 3) % 6 === 0 || !COLLMOVE[card.coll]; if (flip && COLLMOVE[card.coll]) arena = !arena;
  if (arena) { abs = abs.concat([ARENA_MAGIC[fi](c)]); mk.push('arena'); }
  if (COLLMOVE[card.coll] && !EGGS[card.design]) { abs = abs.concat([ti ? COLLALT[card.coll][ti - 1](c) : COLLMOVE[card.coll](c)]); mk.push('coll'); }
  if (MIXY.test(card.name) && card.coll !== 'Plaid') { abs = abs.concat([playIf(C.mixed(2), self(R(5 + c * 2)))]); mk.push('mixed'); }
  const mul = mk.reduce((x, k) => x * (MECHMUL[k] || 1), 1);
  return { base: c0 + (card.fa ? 1 : 0), abs, keys: mk, theme, fam: [FAMSTAT[fi][0], FAMSTAT[fi][1] * mul], shape: [mk.slice().sort().join('+'), ti, card.coll].join('|') };
}
const HIST = {
  'The eggs': 'One of the four family eggs the whole collection grew out of.',
  'The original loop': 'From the original egg animation loop.',
  'Starting Soon': 'From the symbols on the "Starting Soon" stream screen.',
  'Word morphs': 'From the word morph animations, where eggs reshape into words and shapes.',
  'Throws and bursts': 'From the throw and burst animations.',
  'Rise groups': 'From the rising group animations.',
  'Stacking': 'From the stacking animations.',
  'Plaid': 'From the plaid pattern set.',
  'Rain': 'From the egg rain animations.',
  'BRB': 'From the "be right back" stream screen.',
};
// the back of a card says, in plain words, what job the card does
const ROLE = {
  burn: ['Fire starter', 'Sets their best card in hand on fire, so it hits weaker when they finally play it.'],
  scorch: ['Scorcher', 'Knocks Power off everything they play that turn.'],
  breath: ['Sniper', 'Goes straight for their strongest card and cuts it down.'],
  spreading: ['Wildfire', 'Burns their hand, and burns it more if you bring another Dragon along.'],
  rage: ['Comeback card', 'Hits a lot harder when you\'re behind in the round.'],
  inferno: ['Closer', 'Save it for the last turn of a round. That\'s when it really hits.'],
  roar: ['Pack leader', 'Makes the other Dragons you play with it stronger.'],
  overheat: ['Glass cannon', 'Huge this turn, but it comes back a bit weaker every time after.'],
  gain: ['Battery', 'Gives you extra Energy so you can afford your big cards.'],
  fast: ['Quick draw', 'Helps you the moment you draw it, before you\'ve even played it.'],
  echo: ['Copycat', 'Copies part of the Power of your best card that turn.'],
  swap: ['Equalizer', 'Equalize: jumps up toward their best card. The more it costs, the closer it gets: 10% for each Energy, so a 10-Energy Equalize matches it fully.'],
  timewarp: ['Time thief', 'Makes their cards cost more next turn, slowing them down.'],
  quick: ['Opener', 'Strongest on the first turn of a round. Lead with it.'],
  rewind: ['Boomerang', 'Comes back to your hand after you play it, so you can use it again.'],
  combo: ['Team-up', 'Gets stronger for every other card you play with it.'],
  allies: ['Cheerleader', 'Gives every other card you play that turn a boost.'],
  ench: ['Spellcaster', 'Adds Power for you every turn for the rest of the round.'],
  bless: ['Blesser', 'Powers up all your cards of its family for the rest of the battle.'],
  wards: ['Protector', 'Keeps your cards from losing Power that turn.'],
  curse: ['Hexer', 'Weakens the cards in their hand before they get to use them.'],
  fortune: ['Gambler', 'Gets a random amount of extra Power. Could be nothing, could be a lot.'],
  spellbook: ['Bookworm', 'Stronger the more cards of its family you\'re holding.'],
  transmute: ['Alchemist', 'Turns any Energy you have left over into Power.'],
  ramp: ['Grower', 'Gets bigger every time you play it, for the rest of the battle.'],
  growHand: ['Slow burner', 'Grows a little every turn it sits in your hand.'],
  drain: ['Drainer', 'Takes Energy away from them so they can play less.'],
  steal: ['Thief', 'Pulls Power off their best card and keeps it.'],
  lock: ['Jailer', 'Locks one of their cards so they can\'t play it next turn.'],
  heavy: ['Heavyweight', 'No tricks. Just a lot of Power for what it costs.'],
  blackhole: ['Black hole', 'Shrinks every card in their hand for the rest of the battle.'],
  patience: ['Lone wolf', 'Huge when it\'s the only card you play that turn.'],
};
function backText(card) {
  // a design whose name already starts with "The" reads "painted from The Crew card", not "the The Crew card"
  const hist = card.fa ? `A full art story picture, painted from ${/^the /i.test(card.design) ? '' : 'the '}${card.design} card.` : (HIST[card.coll] || `Part of the ${card.coll} collection.`);
  // "Heavyweight" says the card has no tricks, so it is skipped for cards that do have abilities (some full arts)
  const k0 = (card.keys || []).find(k => !(k === 'heavy' && card.abs && card.abs.length));
  const r = ROLE[k0] || ['All-rounder', 'A solid card that does a bit of everything.'];
  return { hist, role: r[0], what: r[1] };
}

// ---- versions: finish ladder and swapped (stronger stats, same ability) ----
const LADDER = [0, 2, 4, 6, 1, 3, 5, 7];                         // Plain, Foil, Holo, Poly, Negative, Foil Neg, Holo Neg, Poly Neg
const FIN = { 0: 'Plain', 2: 'Foil', 4: 'Holo', 6: 'Poly', 1: 'Negative', 3: 'Foil Negative', 5: 'Holo Negative', 7: 'Poly Negative' };
const RARITY = ['Common', 'Rare', 'Rare', 'Epic', 'Epic', 'Legendary', 'Legendary', 'Mythic'];
// finish: Foil +4%, Holo +8%, Poly +12%; colour: Swapped +3%, Negative +13%, Negative Swapped +16%
const verMul = (f, w) => ({ 0: 1, 2: 1.04, 4: 1.08, 6: 1.12 })[f & 6] * ((f & 1) ? (w ? 1.16 : 1.13) : (w ? 1.03 : 1));

// ---- how much an ability is worth, in power, so stronger abilities get less base power ----
function effValue(e) {
  switch (e.t) {
    case 'self': return e.p * (e.perm ? 1.6 : .9);
    case 'hand': return e.p * (e.perm ? 2.2 : 1.4) * (e.f && (e.f.album || e.f.coll) ? .8 : 1);
    case 'played': return e.p * 1.3; case 'deck': return e.p * 3; case 'oppPlayed': return e.p * 1.6; case 'oppHand': return e.p * (e.perm ? 2.2 : 1.1);
    case 'burn': return e.p * e.n * .45; case 'lock': return 7 * e.n * e.k; case 'drain': return e.e * 4.5; case 'gain': return e.e * 8; case 'cost': return e.e * (e.perm ? 11 : 7);
    case 'inflate': return e.e * 9; case 'ppt': return e.p * 1.8; case 'ramp': return e.p * 2.2; case 'copy': return 18 * e.k; case 'shield': return 12;
    case 'perPlayed': return e.p * 1.9; case 'perHand': return e.p * 2.5;
    case 'breath': return e.p * 1.5; case 'overheat': return e.p * .9 - e.l * 1.4; case 'swap': return 14; case 'rewind': return 7;
    case 'fortune': return e.p * .85; case 'transmute': return e.k * 3; case 'steal': return e.p * 2.6;
  } return 0;
}
const abilValue = ab => !ab ? 0 : (Array.isArray(ab) ? ab : [ab]).reduce((s, a) => s + (a.eff ? a.eff.reduce((x, e) => x + effValue(e), 0) * (a.cond ? (a.cond.c === 'first' ? .8 : a.cond.c === 'last' || a.cond.c === 'losing' ? .7 : .65) : 1) * (a.when === 'hand' ? 1.3 : 1) : effValue(a)), 0);

// ---- readable ability text ----
// "your Dragon cards", "your other Starting Soon cards", "your Full Art cards"
const qual = (f, card) => !f ? '' : f.album ? card.album + ' ' : f.coll ? `"${card.coll}" ` : f.fa ? 'Full Art ' : '';
const grp = (f, card, other) => `your ${other ? 'other ' : ''}${qual(f, card)}cards`;
const inHand = (f, card) => `${qual(f, card)}cards in your hand`;
const turns = n => n === 1 ? 'next turn' : `for the next ${n} turns`;
function effTxt(e, card, when) {
  const later = 'next turn';                      // a temporary change to a card in hand lasts through your next turn
  switch (e.t) {
    case 'self': return e.perm ? `this card permanently gets +${e.p} Power` : `this card gets +${e.p} Power ${when === 'play' ? 'this turn' : later}`;
    case 'hand': return `${inHand(e.f, card)} get +${e.p} Power ${e.perm ? 'permanently' : later}`;
    case 'played': return `${grp(e.f, card, true)} played this turn get +${e.p} Power`;
    case 'deck': return `all ${grp(e.f, card)} permanently get +${e.p} Power, wherever they are`;
    case 'oppPlayed': return `your opponent's cards played this turn lose ${e.p} Power`;
    case 'oppHand': return `cards in your opponent's hand lose ${e.p} Power ${e.perm ? 'permanently' : later}`;
    case 'burn': return `the strongest card in your opponent's hand catches fire and loses ${e.p} Power ${e.n === 1 ? 'next turn' : `for the next ${e.n} turns`}`;
    case 'lock': return `${e.k === 1 ? 'a random card' : e.k + ' random cards'} in your opponent's hand can't be played ${turns(e.n)}`;
    case 'drain': return `your opponent loses ${e.e} Energy`;
    case 'gain': return `you gain ${e.e} Energy`;
    case 'cost': return e.f === null ? (e.perm ? `this card permanently costs ${e.e} less Energy` : `this card costs ${e.e} less Energy ${later}`) : `${inHand(e.f, card)} cost ${e.e} less Energy ${e.perm ? 'permanently' : later}`;
    case 'inflate': return `cards in your opponent's hand cost ${e.e} more Energy ${later}`;
    case 'ppt': return `you get +${e.p} Power every turn for the rest of the round`;
    case 'ramp': return `this card permanently gets +${e.p} Power`;
    case 'copy': return `this card gets ${Math.round(e.k * 100)}% of the Power of your strongest other card played this turn (its Power at the start of the turn)`;
    case 'shield': return `your cards played this turn can't lose Power`;
    case 'perPlayed': return `this card gets +${e.p} Power for each other card you play this turn`;
    case 'breath': return `the opponent's strongest card played this turn loses ${e.p} Power`;
    case 'overheat': return `this card gets +${e.p} Power this turn, then permanently loses ${e.l} Power`;
    case 'swap': return `Equalize: this card jumps up to ${Math.min(100, card.cost * 10)}% of the Power of the opponent's strongest card played this turn (its Power at the start of the turn), if that is higher`;
    case 'rewind': return `this card goes back to your hand instead of your deck`;
    case 'fortune': return `this card gets a random +0 to +${e.p * 2} Power this turn`;
    case 'transmute': return `every Energy you have left turns into +${e.k} Power for this card (using it up)`;
    case 'steal': return `the opponent's strongest card played this turn loses ${e.p} Power and this card gets it`;
    case 'perHand': return `this card gets +${e.p} Power for each ${e.f && e.f.album ? card.album + ' ' : 'other '}card in your hand`;
  } return '';
}
const condTxt = (c, card) => !c ? '' : ({ alone: 'if it is the only card you play', losing: 'if you are losing the round', winning: 'if you are winning the round', last: 'on the last turn of a round', first: 'on the first turn of a round', lostTurn: 'if you played less Power than them this turn', wonTurn: 'if you played more Power than them this turn', arena: `if the arena is ${card.album}`, fullHand: 'if you play 3 cards this turn', mixed: `if the cards you play this turn come from ${c.n}+ different families` }[c.c] || (c.c === 'withAlbum' ? `if you also play ${c.n === 1 ? 'another' : c.n + ' other'} ${card.album} card${c.n > 1 ? 's' : ''}` : c.c === 'withColl' ? `if you also play ${c.n === 1 ? 'another' : c.n + ' other'} "${card.coll}" card${c.n > 1 ? 's' : ''}` : ''));
const whenTxt = w => ({ play: 'When played', draw: 'When drawn', hand: 'At the end of each turn, if it is in your hand', ret: 'At the end of the turn it is played', start: 'At the start of each round' }[w]);
const listTxt = a => a.length < 2 ? a.join('') : a.length === 2 && !a.some(x => x.includes(' and ')) ? a.join(' and ') : a.slice(0, -1).join(', ') + ', and ' + a[a.length - 1];
function effList(eff, card, when) {
  // "your other Mystic cards get +3" next to "your other cards get +4" reads as one line
  const pa = eff.find(e => e.t === 'played' && !e.f), pf = eff.find(e => e.t === 'played' && e.f);
  return eff.filter(e => !(pa && pf && e === pf)).map(e => pa && pf && e === pa ? `your other cards played this turn get +${pa.p} Power (+${pa.p + pf.p} for ${qual(pf.f, card)}cards)` : effTxt(e, card, when));
}
function abilText(abs, card) {
  return abs.map(a => a.t ? `When played: ${effTxt(a, card, 'play')}.` :
    `${whenTxt(a.when)}${a.cond ? ', ' + condTxt(a.cond, card) : ''}: ${listTxt(effList(a.eff, card, a.when))}.`).map(s => s.replace(/: (.)/, (m, c) => ': ' + c.toUpperCase())).join(' ')
    // boosts to your other cards reach at most 2 other copies of this card
    + (abs.some(a => (a.eff || [a]).some(e => ['hand', 'played', 'deck'].includes(e.t) || (e.t === 'cost' && e.f !== null))) ? ' (Its boosts reach up to 2 other copies of itself.)' : '');
}
// scale an ability's numbers (full arts get a stronger version of their design's ability)
function scaleAb(ab, k) {
  const sc = e => { const o = { ...e }; for (const q of ['p', 'e']) if (typeof o[q] === 'number' && o[q]) o[q] = Math.max(1, Math.round(o[q] * (q === 'e' ? Math.min(k, 1.34) : k))); return o; };
  return ab.t ? sc(ab) : { ...ab, eff: ab.eff.map(sc) };
}

// the same ability in fewer words, for the card face (the full text shows in the card's details)
function shortText(t) {
  const R = [[/When played, /g, 'Play, '], [/When played: /g, 'Play: '], [/When drawn: /g, 'Drawn: '], [/At the end of each turn, if it is in your hand: /g, 'Each turn in hand: '],
    [/At the end of the turn it is played(, )?/g, (m, c) => c ? 'After play, ' : 'After play'], [/At the start of each round: /g, 'Round start: '],
    [/the strongest card in your opponent's hand catches fire and loses (\d+) Power for the next (\d+) turns/gi, 'burn their best card in hand: -$1 Power for $2 turns'],
    [/the opponent's strongest card played this turn loses (\d+) Power and this card gets it/gi, 'steal $1 Power from their strongest played card'],
    [/the opponent's strongest card played this turn loses (\d+) Power/gi, 'their strongest played card loses $1 Power'],
    [/Equalize: this card jumps to match the Power of the opponent's strongest card played this turn, if that is higher/gi, 'Equalize: jump up to their strongest played card\'s Power'],
    [/every Energy you have left turns into \+(\d+) Power for this card \(using it up\)/gi, 'spend leftover Energy: +$1 Power each'],
    [/this card gets (\d+)% of the Power of your strongest other card played this turn/gi, 'gets $1% of your best other card\'s Power'],
    [/this card gets \+(\d+) Power this turn, then permanently loses (\d+) Power/gi, '+$1 Power now, then -$2 for good'],
    [/this card gets a random \+0 to \+(\d+) Power this turn/gi, 'gets +0 to +$1 Power at random'],
    [/this card goes back to your hand instead of your deck/gi, 'returns to your hand'],
    [/you get \+(\d+) Power every turn for the rest of the round/gi, '+$1 Power every turn this round'],
    [/your cards played this turn can't lose Power/gi, 'your played cards can\'t lose Power'],
    [/(an?|\d+) random cards? in your opponent's hand can't be played next turn/gi, (m, n) => { n = n.toLowerCase(); return `lock ${/^an?$/.test(n) ? 'a' : n} card${/^an?$/.test(n) ? '' : 's'} in their hand next turn`; }],
    [/if the cards you play this turn come from (\d)\+ different families/g, 'with $1+ families'], [/if it is the only card you play/g, 'if played alone'],
    [/if you also play another /g, 'with another '], [/if you also play (\d+) other /g, 'with $1 other '], [/if you play 3 cards this turn/g, 'with 3 cards'],
    [/if you are losing the round/g, 'if losing'], [/if you are winning the round/g, 'if winning'], [/on the first turn of a round/g, 'on turn 1'], [/on the last turn of a round/g, 'on turn 3'],
    [/if the arena is (\w+)/g, 'in the $1 arena'], [/if you played less Power than them this turn/g, 'if you played less Power than them this turn'], [/, wherever they are/g, ''],
    [/Your opponent's cards played this turn lose/g, 'Their played cards lose'], [/your opponent's cards played this turn lose/g, 'their played cards lose'],
    [/[Cc]ards in your opponent's hand/g, m => m[0] === 'C' ? 'Their hand' : 'their hand'], [/[Yy]our opponent loses/g, m => m[0] === 'Y' ? 'They lose' : 'they lose'],
    [/[Yy]our other (\w+ )?cards played this turn get/g, (m, q) => `${m[0] === 'Y' ? 'O' : 'o'}ther ${q || ''}cards played get`],
    [/This card permanently gets/g, 'Permanently gets'], [/this card permanently gets/g, 'permanently gets'], [/This card permanently costs/g, 'Permanently costs'], [/this card permanently costs/g, 'permanently costs'],
    [/This card gets/g, 'Gets'], [/this card gets/g, 'gets'], [/This card costs/g, 'Costs'], [/this card costs/g, 'costs'], [/ this turn/g, ''], [/ Power/g, ' Power'],
    [/cards in your hand/g, 'cards in hand'], [/Cards in your hand/g, 'Cards in hand']];
  for (const [a, b] of R) t = t.replace(a, b);
  return t;
}
// the card face: one short line per ability, with a little tag saying when it happens
function faceLines(abs, card) {
  const q = f => !f ? '' : f.album ? card.album + ' ' : f.coll ? card.coll + ' ' : f.fa ? 'full art ' : '';
  const E = e => { switch (e.t) {
    case 'self': return `+${e.p} Power${e.perm ? ' for good' : ''}`;
    case 'hand': return `${q(e.f) ? q(e.f).trim() + ' cards' : 'Cards'} in hand +${e.p}${e.perm ? ' for good' : ' next turn'}`;
    case 'played': return `Other ${q(e.f)}cards played +${e.p}`;
    case 'deck': return `All your ${q(e.f)}cards +${e.p} for good`;
    case 'oppPlayed': return `Their played cards −${e.p}`;
    case 'oppHand': return `Their hand −${e.p}${e.perm ? ' for good' : ' next turn'}`;
    case 'burn': return `Burn their best card in hand −${e.p} for ${e.n} turns`;
    case 'lock': return `Lock ${e.k > 1 ? e.k + ' of their cards' : 'one of their cards'}`;
    case 'drain': return `They lose ${e.e} Energy`;
    case 'gain': return `+${e.e} Energy`;
    case 'cost': return e.f === null ? `Costs ${e.e} less${e.perm ? ' for good' : ' next turn'}` : `${q(e.f) ? q(e.f).trim() + ' cards' : 'Cards'} in hand cost ${e.e} less`;
    case 'inflate': return `Their cards cost +${e.e} next turn`;
    case 'ppt': return `+${e.p} Power every turn this round`;
    case 'ramp': return `Grows +${e.p} for good`;
    case 'copy': return `Copy ${Math.round(e.k * 100)}% of your best card`;
    case 'shield': return `Your cards can't lose Power`;
    case 'perPlayed': return `+${e.p} per other card played`;
    case 'perHand': return `+${e.p} per ${e.f && e.f.album ? card.album + ' ' : ''}card in hand`;
    case 'breath': return `Their best played card −${e.p}`;
    case 'overheat': return `+${e.p} now, then −${e.l} for good`;
    case 'swap': return `Equalize: ${Math.min(100, card.cost * 10)}% of their best card`;
    case 'rewind': return `Comes back to your hand`;
    case 'fortune': return `+0 to +${e.p * 2} Power, random`;
    case 'transmute': return `Spare Energy → +${e.k} Power each`;
    case 'steal': return `Steal ${e.p} Power from their best card`;
  } return ''; };
  const C = c => !c ? '' : ({ alone: 'Alone', losing: 'If losing', winning: 'If winning', last: 'Turn 3', first: 'Turn 1', arena: 'In arena', lostTurn: 'Less Power', wonTurn: 'More Power', fullHand: '3 cards', mixed: '2+ families' }[c.c] || (c.c === 'withAlbum' ? `With ${card.album}` : c.c === 'withColl' ? `With ${card.coll}` : ''));
  const W = { play: 'Play', draw: 'Drawn', hand: 'In hand', ret: 'After play', start: 'Round start' };
  return abs.map(a => { if (a.t) return ['Play', E(a)]; const c = C(a.cond); const tag = a.when === 'play' ? (c || 'Play') : W[a.when] + (c ? ' · ' + c : ''); return [tag, a.eff.map(E).join(', ')]; });
}
window.CardsDef = { ALBUMS, shortText, faceLines, buildCard, backText, MECH, HOOK, THEME, D, TW, TWIST, ALBUM_TWIST, LADDER, FIN, RARITY, verMul, abilValue, abilText, scaleAb, effValue };
})();
