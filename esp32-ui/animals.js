/* ==========================================================================
   ANIMAL CREATURE DATA (archetype -> creature type -> variant)
   Presentation, naming, care wording, food ideas and play pools live here.
   Numeric care rules stay in config.js/care.js: appearance never changes
   decay rates, XP, cooldowns or combat. Variants marked `proposed` are the
   unreviewed additions from CREATURE_CUSTOMIZATION_PLAN.md; all are selectable.
   Food names are game concepts, not feeding guidance.
   ========================================================================== */
const ANIMAL_ARCHETYPES = [
  { id: 'companion', label: 'COMPANION' },
  { id: 'wild', label: 'WILD' },
  { id: 'mystic', label: 'MYSTIC' }
];


const careSet = (feed, water, groom, rest, lines = {}) => ({
  charge: { icon: feed[0], label: feed[1], line: lines.charge },
  oil: { icon: water[0], label: water[1], line: lines.oil || 'had a refreshing drink' },
  shower: { icon: groom[0], label: groom[1], line: lines.shower || 'was groomed' },
  workbench: { icon: rest[0], label: rest[1], line: lines.rest || 'rested comfortably' }
});
const play = (icon, action, text) => ({ id: action.toLowerCase().replace(/[^a-z0-9]+/g, '_'), icon, action, text });

// Variant tuple: [id, name, trait, food, palette, features, proposed, careOverrides, extraPlay]
const ANIMAL_TYPES = [
  {
    id: 'cat', label: 'Cats', archetype: 'companion',
    care: careSet(['🐟', 'MEAL'], ['💧', 'WATER'], ['🪮', 'BRUSH'], ['🛏', 'NAP'], { rest: 'curled up for a nap' }),
    play: [play('🪶', 'CHASE FEATHER', 'chased a feather'), play('🐭', 'POUNCE TOY', 'pounced on a toy mouse'), play('📦', 'EXPLORE BOX', 'explored a cardboard box'), play('🍃', 'BAT LEAVES', 'batted at drifting leaves')],
    variants: [
      ['marmalade', 'Marmalade', 'Sleepy confidence', 'chicken bites', { f: '#e8903a', d: '#c9702a', l: '#f8d7a8' }, 'tabby'],
      ['midnight', 'Midnight', 'Curious streak', 'turkey morsels', { f: '#2a2833', d: '#1a1820', l: '#3d3a48', e: '#f2c230', n: '#8a5a6a' }, ''],
      ['patchwork', 'Patchwork', 'Bouncy', 'salmon flakes', { f: '#f6efe4', d: '#d9822b', l: '#fffaf0', k: '#2b2927' }, 'calico'],
      ['cloud', 'Cloud', 'Dainty', 'beef morsels', { f: '#f7f6f3', d: '#e3e0dc', l: '#ffffff' }, 'fluff'],
      ['slate', 'Slate', 'Steady gaze', 'sardine flakes', { f: '#7d8a9a', d: '#5f6b7a', l: '#a9b4c0', e: '#d8b040' }, '', true],
      ['ridge', 'Ridge', 'Bold and square', 'rabbit morsels', { f: '#9a6a3e', d: '#6f4524', l: '#c9a074' }, 'tabby', true]
    ]
  },
  {
    id: 'dog', label: 'Dogs', archetype: 'companion',
    care: careSet(['🍖', 'BOWL'], ['💧', 'WATER'], ['🧼', 'GROOM'], ['🛏', 'REST'], { rest: 'rested after adventures' }),
    play: [play('🎾', 'FETCH', 'played fetch'), play('🪢', 'TUG ROPE', 'tugged a rope toy'), play('👃', 'SNIFF TREAT', 'sniffed out a hidden treat'), play('🫧', 'CHASE BUBBLES', 'chased bubbles')],
    variants: [
      ['noodle', 'Noodle', 'Enthusiastic wiggle', 'chicken bowl', { f: '#d9a05b', d: '#a8713a', l: '#f1d4a6' }, 'floppy'],
      ['pip', 'Pip', 'Big bark', 'turkey bites', { f: '#e9dfd0', d: '#c9b79d', l: '#fffaf0' }, 'point'],
      ['mop', 'Mop', 'Shaggy and sweet', 'beef bowl', { f: '#b89a78', d: '#8f7455', l: '#e0cdb0' }, 'shaggy floppy'],
      ['scout', 'Scout', 'Adventurous', 'salmon bites', { f: '#f6f1e8', d: '#c9b79d', l: '#ffffff', k: '#6b4a2f' }, 'point spots'],
      ['ranger', 'Ranger', 'Sturdy and steady', 'lamb bowl', { f: '#c68b4d', d: '#8f5f30', l: '#e8c690', k: '#2f2a28' }, 'point saddle', true],
      ['tracker', 'Tracker', 'Nose to the ground', 'duck bites', { f: '#e2c9a4', d: '#8a5a35', l: '#f6e8cf', k: '#8a5a35' }, 'floppy spots', true]
    ]
  },
  {
    id: 'rabbit', label: 'Rabbits', archetype: 'companion',
    care: careSet(['🥬', 'GREENS'], ['💧', 'WATER'], ['🪮', 'GROOM'], ['🕳', 'BURROW'], { rest: 'settled into a quiet burrow' }),
    play: [play('🥕', 'HOP OBSTACLES', 'hopped over little obstacles'), play('🕳', 'TUNNEL', 'explored a tunnel'), play('⚽', 'NUDGE BALL', 'nudged a ball'), play('🍀', 'FIND CLOVER', 'found clover')],
    variants: [
      ['boba', 'Boba', 'Round and calm', 'hay-and-romaine bundle', { f: '#efe3d3', d: '#d8c3a8', l: '#fff8ef' }, 'lop'],
      ['clover', 'Clover', 'Curious nose', 'hay-and-cilantro bundle', { f: '#b78d63', d: '#8a6643', l: '#ead9bf' }, ''],
      ['velvet', 'Velvet', 'Plush and gentle', 'hay-and-basil bundle', { f: '#d8c7b4', d: '#b8a38c', l: '#f6ede2' }, 'lop'],
      ['dottie', 'Dottie', 'Springy hop', 'hay-and-dill bundle', { f: '#f7f3ee', d: '#4a3a30', l: '#ffffff', k: '#4a3a30' }, 'spots'],
      ['thistle', 'Thistle', 'Strong back feet', 'hay-and-mint bundle', { f: '#8f6b45', d: '#6a4a2c', l: '#cfb08a' }, '', true],
      ['storm', 'Storm', 'Sturdy outline', 'hay-and-parsley bundle', { f: '#7b8794', d: '#4d5560', l: '#b4bcc6' }, '', true]
    ]
  },
  {
    id: 'turtle', label: 'Turtles', archetype: 'companion',
    care: careSet(['🥬', 'FEED'], ['💧', 'POND'], ['🧽', 'SHELL'], ['☀️', 'BASK'], { oil: 'enjoyed fresh pond water', shower: 'had its shell polished', rest: 'basked in a warm spot' }),
    play: [play('🐾', 'FOLLOW TRAIL', 'followed a trail'), play('🪨', 'STEPPING STONES', 'explored stepping stones'), play('🛶', 'NUDGE FLOAT', 'nudged a floating toy'), play('☀️', 'FIND SUNSPOT', 'found a favorite sunspot')],
    variants: [
      ['moss', 'Moss', 'Calm expression', 'leafy-green plate', { f: '#5f8f4e', d: '#3f6a37', l: '#9bc07a', k: '#3f6a37' }, 'leaf'],
      ['paint', 'Paint', 'Bright curious eyes', 'aquatic-plant bowl', { f: '#6aa86b', d: '#3f7a4a', l: '#a8cf8a', k: '#e0a24a' }, 'paint'],
      ['sunny', 'Sunny', 'Fond of warm spots', 'dandelion-green plate', { f: '#c99a45', d: '#8f6a25', l: '#d9c27a', k: '#8f6a25' }, ''],
      ['river', 'River', 'Paddle-like feet', 'aquatic-turtle pellet bowl', { f: '#4f8f86', d: '#2f6a66', l: '#8bb7a8', k: '#2f6a66' }, 'flipper'],
      ['granite', 'Granite', 'Sturdy and ridged', 'plantain-leaf plate', { f: '#58545a', d: '#38353a', l: '#8e8a7a', k: '#38353a' }, 'ridge', true],
      ['reef', 'Reef', 'Strong flippers', 'aquatic-turtle food bowl', { f: '#4c5b3a', d: '#2e3a24', l: '#7d8c5c', k: '#2e3a24' }, 'flipper', true]
    ]
  },
  {
    id: 'fox', label: 'Foxes', archetype: 'wild',
    care: careSet(['🍗', 'MEAL'], ['💧', 'WATER'], ['🪮', 'TAIL BRUSH'], ['🪵', 'DEN'], { shower: 'had its tail brushed', rest: 'curled up in a cozy den' }),
    play: [play('🍂', 'POUNCE LEAVES', 'pounced on leaves'), play('👃', 'SCENT TRAIL', 'followed a scent trail'), play('🛞', 'CHASE TOY', 'chased a rolling toy'), play('🙈', 'PEEK-A-BOO', 'peeked out of a hiding spot')],
    variants: [
      ['dune', 'Dune', 'Enormous ears', 'insect-and-protein bowl', { f: '#e0b878', d: '#c79855', l: '#fff2d6', k: '#7a5a38' }, 'bigears'],
      ['ember', 'Ember', 'Big white-tipped tail', 'chicken bites', { f: '#c9602b', d: '#3a2a24', l: '#fff3e3', k: '#3a2a24' }, ''],
      ['frost', 'Frost', 'Thick winter coat', 'fish bites', { f: '#f5f7fa', d: '#cfd8e3', l: '#ffffff', k: '#9aa6b5', e: '#6fb4e8' }, 'small'],
      ['shadow', 'Shadow', 'Watchful eyes', 'turkey morsels', { f: '#4a4d56', d: '#2b2d33', l: '#c8ccd6', k: '#2b2d33', e: '#f2d27a' }, ''],
      ['moon', 'Moon', 'Crescent-marked night fox', 'rabbit-protein bowl', { f: '#3b3747' }, ''],
      ['cross', 'Cross', 'Shoulder-cross marking', 'rabbit-protein bowl', { f: '#c9602b', d: '#3a2a24', l: '#fff3e3', k: '#3a2a24' }, 'cross', true],
      ['stone', 'Stone', 'Salt-and-pepper coat', 'egg-and-protein bowl', { f: '#9a9da2', d: '#5d5f64', l: '#e6e6e6', k: '#5d5f64' }, 'speck', true]
    ]
  },
  {
    id: 'raccoon', label: 'Raccoons', archetype: 'wild',
    care: careSet(['🍓', 'MEAL'], ['💧', 'WATER'], ['🧼', 'CLEAN UP'], ['🛏', 'NEST'], { shower: 'washed up carefully', rest: 'tucked into a comfy nest' }),
    play: [play('🧩', 'PUZZLE BOX', 'opened a puzzle box'), play('💎', 'SHINY PEBBLES', 'collected shiny pebbles'), play('💦', 'SPLASH TOY', 'splashed a floating toy'), play('🙈', 'HIDE & SEEK', 'played hide-and-seek')],
    variants: [
      ['bandit', 'Bandit', 'Classic mask', 'insect-and-berry bowl', { f: '#8e929a', d: '#6c7077', l: '#e9ebee', k: '#2d2f35' }, ''],
      ['marshmallow', 'Marshmallow', 'Soft and pale', 'egg bites', { f: '#f2e6d6', d: '#d8c6af', l: '#fff7ee', k: '#cdb9a2', n: '#e8a0a8' }, ''],
      ['rusty', 'Rusty', 'Crooked mask', 'fish-and-greens bowl', { f: '#a8714a', d: '#7d5233', l: '#efd9be', k: '#4a2f21' }, ''],
      ['smudge', 'Smudge', 'Busy paws', 'turkey-and-berry bowl', { f: '#3f3f46', d: '#2a2a30', l: '#f2f2f4', k: '#202126' }, 'forehead'],
      ['timber', 'Timber', 'Thick tail rings', 'chicken-and-greens bowl', { f: '#585d66', d: '#3b3f46', l: '#d4d7dc', k: '#23252a' }, '', true],
      ['iron', 'Iron', 'Deep charcoal mask', 'egg-and-berry bowl', { f: '#aeb3ba', d: '#82878e', l: '#e2e4e8', k: '#1f2024' }, '', true]
    ]
  },
  {
    id: 'bear', label: 'Bears', archetype: 'wild',
    care: careSet(['🐟', 'FEED'], ['💧', 'WATER'], ['🪮', 'GROOM'], ['🪵', 'DEN'], { charge: 'enjoyed a hearty meal', shower: 'got a thorough grooming', rest: 'rested in a snug den' }),
    play: [play('👃', 'SCENT TRAIL', 'explored a scent trail'), play('🛶', 'FLOAT TOY', 'played with a floating toy'), play('🧩', 'INVESTIGATE', 'investigated a puzzle'), play('⚽', 'TUMBLE BALL', 'tumbled with a soft ball'), play('🙈', 'DEN PEEK', 'peeked out of a den')],
    variants: [
      ['brown', 'Brown Bear Cub', 'Curious and a little clumsy', 'fish-and-berry bowl', { f: '#925531', d: '#70432c', l: '#c88a57', m: '#e4b480', i: '#d2956d', n: '#30241e' }, ''],
      ['black', 'Black Bear Cub', 'Inquisitive explorer', 'berry bowl', { f: '#2f2c30', d: '#1f1c20', l: '#463f45', m: '#c7a173', i: '#8a6a58', n: '#15120f' }, ''],
      ['polar', 'Polar Bear Cub', 'Playful and confident', 'fish meal', { f: '#f4efe6', d: '#e3dccd', l: '#fffaf0', m: '#efe6d6', i: '#d8c8b8', n: '#2a2a2e' }, '', false, { workbench: { icon: '🧊', label: 'COOL REST', line: 'cooled off on a chilly rest' } }, [play('🧊', 'ICE SLIDE', 'slid across the ice')]],
      ['panda', 'Giant Panda Cub', 'Calm and roly-poly', 'bamboo bundle', { f: '#f7f5ef', d: '#252221', l: '#ffffff', m: '#f1ede4', i: '#55504c', n: '#1c1a19', k: '#252221' }, 'panda', false, {}, [play('🎋', 'BAMBOO ROLL', 'rolled around with bamboo')]],
      ['sun', 'Sun Bear Cub', 'Small and lively', 'insect-and-fruit bowl', { f: '#3b2f2a', d: '#2a211d', l: '#51423b', m: '#e8cfa0', i: '#9a7a62', n: '#1b1411', k: '#f0b43c' }, 'crescent'],
      ['spectacled', 'Spectacled Bear Cub', 'Shy but quietly adventurous', 'fruit-and-leaf bowl', { f: '#4a3226', d: '#33221a', l: '#5f4333', m: '#c9a98a', i: '#9a7a62', n: '#1b1411', k: '#e7d3b8' }, 'spectacles'],
      ['kodiak', 'Kodiak Bear Cub', 'Substantial and sturdy', 'salmon meal', { f: '#8a5a35', d: '#6a4226', l: '#b98557', m: '#d8b48a', i: '#cc9a72', n: '#2a1f18', k: '#5f3b22' }, 'ruff', true],
      ['cinnamon', 'Cinnamon Black Bear Cub', 'Sturdy build', 'acorn-and-berry bowl', { f: '#a8643a', d: '#7e4727', l: '#c88458', m: '#3a2a22', i: '#d2956d', n: '#120d0a' }, '', true]
    ]
  },
  {
    id: 'frog', label: 'Frogs', archetype: 'wild',
    care: careSet(['🦗', 'BUGS'], ['💦', 'MIST'], ['🧽', 'CLEAN'], ['🍃', 'REST'], { oil: 'enjoyed a fresh misting', shower: 'had its pond freshened', rest: 'rested in a damp, cozy spot' }),
    play: [play('🪷', 'LILY PAD HOP', 'hopped between lily pads'), play('🌧', 'FOLLOW RAIN', 'followed raindrops'), play('🍃', 'NUDGE LEAF', 'nudged a floating leaf'), play('🪀', 'CATCH TOY', 'caught a moving toy')],
    variants: [
      ['puddle', 'Puddle', 'Wide smile', 'cricket bites', { f: '#6cc04a', d: '#47962f', l: '#c8ec9a' }, ''],
      ['mossy', 'Mossy', 'Sleepy and squat', 'small-worm meal', { f: '#5a7a3a', d: '#3b5224', l: '#a2b070', k: '#3b5224' }, 'spots'],
      ['berry', 'Berry', 'Tiny expressive feet', 'fruit-fly feast', { f: '#d65a62', d: '#a83a44', l: '#f6c9c4', k: '#fff0ec' }, 'spots'],
      ['bluebell', 'Bluebell', 'Big golden eyes', 'small-insect meal', { f: '#4fae9c', d: '#2f6f8a', l: '#b8e6d8', k: '#2f6f8a', e: '#e8b830' }, 'spots'],
      ['reed', 'Reed', 'Long back legs', 'small-larva meal', { f: '#3f7a3c', d: '#1f4a22', l: '#a9cf7d', k: '#1f4a22' }, 'stripe', true],
      ['granite', 'Granite', 'Broad and sturdy', 'tiny-cricket meal', { f: '#7a8088', d: '#4d5258', l: '#c5cad0', k: '#4d5258' }, 'mottle', true]
    ]
  },
  {
    id: 'owl', label: 'Owls', archetype: 'wild',
    care: careSet(['🍽', 'MEAL'], ['💧', 'WATER'], ['🪶', 'PREEN'], ['🌙', 'PERCH'], { shower: 'preened its feathers', rest: 'settled on a quiet perch' }),
    play: [play('🪶', 'FEATHER TOY', 'followed a feather toy'), play('🌿', 'PEEK BRANCH', 'peeked around a branch'), play('🕊', 'SHORT GLIDE', 'practiced a short glide'), play('🍂', 'RUSTLING LEAF', 'investigated a rustling leaf')],
    variants: [
      ['acorn', 'Acorn', 'Little ear tufts', 'mouse-sized meal', { f: '#9a6a3e', d: '#6f4524', l: '#f1e0c0' }, 'tufts'],
      ['snow', 'Snow', 'Delicate speckles', 'lemming-style meal', { f: '#f6f6f6', d: '#dcdce2', l: '#ffffff', k: '#4a4a52' }, 'speck'],
      ['dusk', 'Dusk', 'Thoughtful eyes', 'vole-sized meal', { f: '#8c919b', d: '#6b707a', l: '#e7e8ec' }, 'heart'],
      ['copper', 'Copper', 'Bold eyebrows', 'small-bird-style meal', { f: '#b4623a', d: '#8a4426', l: '#f0d3b0' }, 'tufts'],
      ['talon', 'Talon', 'Strong barred pattern', 'rat-sized meal', { f: '#4e3526', d: '#33231a', l: '#c9b295' }, 'tufts bars', true],
      ['barn', 'Barn', 'Pale heart-shaped face', 'shrew-sized meal', { f: '#c9954f', d: '#9a6d32', l: '#f8ecd3' }, 'heart', true]
    ]
  },
  {
    id: 'hedgehog', label: 'Hedgehogs', archetype: 'wild',
    care: careSet(['🪲', 'BUGS'], ['💧', 'WATER'], ['🧼', 'CLEAN'], ['🍂', 'NEST'], { shower: 'got a gentle cleaning', rest: 'curled up in a snug nest' }),
    play: [play('👃', 'SNUFFLE TRAIL', 'snuffled along a scent trail'), play('🕳', 'TUNNEL', 'explored a tunnel'), play('⚽', 'NUDGE BALL', 'nudged a ball'), play('🍂', 'LEAF PILE', 'investigated a pile of leaves')],
    variants: [
      ['bramble', 'Bramble', 'Tiny curious nose', 'insect blend', { f: '#7a5538', d: '#4f3622', l: '#f0dfc3' }, ''],
      ['biscuit', 'Biscuit', 'Warm cinnamon markings', 'cricket bowl', { f: '#c9a05a', d: '#8f6a30', l: '#f6e3c0' }, ''],
      ['pepper', 'Pepper', 'Bright little eyes', 'mealworm mix', { f: '#3b3b40', d: '#25252a', l: '#c9c0b4', k: '#3a3436' }, 'mask'],
      ['snowdrop', 'Snowdrop', 'Soft rounded face', 'balanced insectivore meal', { f: '#efe6d3', d: '#cfc2a8', l: '#f8e8e4', n: '#e8a0a8' }, ''],
      ['flint', 'Flint', 'Bold black-tipped spines', 'beetle mix', { f: '#3d2d24', d: '#241a14', l: '#d9c4a8' }, '', true],
      ['pine', 'Pine', 'Long striped spines', 'larva blend', { f: '#6f747a', d: '#454a50', l: '#b9b2a6' }, '', true]
    ]
  },
  {
    id: 'ghost', label: 'Ghosts', archetype: 'mystic',
    care: careSet(['🍡', 'SWEETS'], ['🍵', 'TEA'], ['✨', 'POLISH'], ['🏮', 'FADE'], { oil: 'sipped a warm tea', shower: 'was polished to a soft glow', rest: 'faded into a quiet nap' }),
    play: [play('🙈', 'PEEK-A-BOO', 'played peek-a-boo'), play('🎐', 'WIND CHIME', 'rang a wind chime'), play('🏮', 'LANTERN TAG', 'played lantern tag'), play('🌀', 'FLOATY LOOPS', 'looped through the air')],
    variants: [
      ['wisp', 'Wisp', 'Tiny blue flame friend', 'moon dumpling', { f: '#f4f8ff' }],
      ['lantern', 'Lantern', 'Lights the way home', 'honey mochi', { f: '#fff4e6' }],
      ['teacup', 'Teacup', 'Hides in warm cups', 'matcha cookie', { f: '#eef6e4' }],
      ['blossom', 'Blossom', 'Wears spring flowers', 'petal candy', { f: '#ffeaf2' }],
      ['kitsune', 'Kitsune', 'Playful festival mask', 'festival dango', { f: '#eceaff' }],
      ['sleepy', 'Snooze', 'Always ready for bed', 'warm rice cake', { f: '#e6f3ff' }]
    ]
  },
  {
    id: 'sea', label: 'Sea Creatures', archetype: 'mystic',
    care: careSet(['🦐', 'MEAL'], ['🌊', 'FRESH WATER'], ['🫧', 'BUBBLES'], ['🐚', 'REST'], { oil: 'swam in fresh water', shower: 'had a bubble wash', rest: 'rested by a cozy shell' }),
    play: [play('🫧', 'BUBBLE CHASE', 'chased bubbles'), play('⭕', 'RING SWIM', 'swam through rings'), play('🐚', 'SHELL HUNT', 'hunted for shells'), play('🌿', 'HIDE IN KELP', 'played hide-and-seek in the kelp')],
    variants: [
      ['beluga', 'Beluga', 'Gentle singer', 'fish bites', { f: '#f4f9ff' }],
      ['lionfish', 'Lionfish', 'Flowing and proud', 'shrimp bites', { f: '#f7a072' }],
      ['pudgy_octopus', 'Pudgy Octopus', 'Eight busy hugs', 'crab morsels', { f: '#f59bac' }],
      ['derp_axolotl', 'Derp-Axolotl', 'Happily puzzled', 'tiny-worm meal', { f: '#fbcad8' }],
      ['noodle_jelly', 'Noodle-Jelly', 'Drifts and daydreams', 'plankton bowl', { f: '#c4f0fb' }],
      ['tiny_puffer', 'Tiny-Puffer', 'Puffs when surprised', 'snail bites', { f: '#ffd766' }],
      ['hermit_mug', 'Hermit-Mug', 'Carries a teacup home', 'seaweed flakes', { f: '#ef7f5f' }]
    ]
  },
  {
    id: 'plant', label: 'Plants', archetype: 'mystic',
    care: careSet(['☀️', 'SUN'], ['💧', 'WATER'], ['🍃', 'TRIM'], ['🌙', 'DOZE'], { charge: 'soaked up the sunshine', oil: 'drank deeply', shower: 'had its leaves tidied', rest: 'dozed under the moon' }),
    play: [play('🌱', 'GARDEN TOGETHER', 'gardened together'), play('🦋', 'BUTTERFLY WATCH', 'watched a butterfly'), play('🎵', 'LEAF SONG', 'swayed to a song'), play('🐞', 'LADYBUG VISIT', 'welcomed a ladybug')],
    variants: [
      ['sprout_buddy', 'Sprout-Buddy', 'Always reaching up', 'rich soil mix', { f: '#b6e583' }],
      ['shy_shroom', 'Shy-Shroom', 'Blushes under its cap', 'leaf compost', { f: '#e4574f' }],
      ['prickle_puff', 'Prickle-Puff', 'Careful hugger', 'sandy soil mix', { f: '#8bd392' }],
      ['bonsai_spirit', 'Bonsai-Spirit', 'Old and wise', 'mineral soil mix', { f: '#f7b6cd' }],
      ['flytrap_bitey', 'Flytrap-Bitey', 'Snappy but sweet', 'bug snack', { f: '#a5dd78' }]
    ]
  }
];

const ANIMAL_TYPE_BY_ID = Object.fromEntries(ANIMAL_TYPES.map(type => [type.id, type]));
const ANIMAL_ROSTER = ANIMAL_TYPES.flatMap(type => type.variants.map(([id, name, trait, food, palette, feats, proposed, care, extraPlay]) => ({
  id: `${type.id}_${id}`, name, role: trait, kind: 'animal', type: type.id, archetype: type.archetype,
  food, palette, feats: feats || '', proposed: Boolean(proposed), careOverrides: care || {}, extraPlay: extraPlay || []
})));
const CREATURE_INDEX = new Map([...ROBOTS, ...ANIMAL_ROSTER].map(creature => [creature.id, creature]));
// Only creatures with approved art can be chosen; the rest stay loadable for old saves.
const LAUNCH_ROSTER = ANIMAL_ROSTER.filter(creature => CHIBI_ART[creature.id]);

function findCreature(id) { return CREATURE_INDEX.get(id) || null; }

function creatureProfile(templateId) {
  const tpl = findCreature(templateId) || ROBOTS[0];
  if (tpl.kind === 'animal') {
    const type = ANIMAL_TYPE_BY_ID[tpl.type];
    const stations = {};
    for (const key of Object.keys(type.care)) stations[key] = { ...type.care[key], ...(tpl.careOverrides[key] || {}) };
    stations.charge.line = stations.charge.line || `enjoyed ${tpl.food}`;
    return { tpl, type, stations, play: [...type.play, ...tpl.extraPlay], food: tpl.food };
  }
  const pack = SKIN_PACKS[tpl.pack] || ACTIVE_SKIN;
  return { tpl, type: null, stations: pack.stations, play: [{ id: 'pack_play', icon: pack.play.icon, action: pack.play.action, text: pack.play.action.toLowerCase() }], food: '' };
}

/* Keeps the shown play activity stable until the next play interval. */
function ensurePlayChoice(bot, pool, rng = Math.random) {
  if (!pool.length) return null;
  const current = pool.find(item => item.id === bot.playChoice);
  if (current) return current;
  const pick = pool[Math.floor(rng() * pool.length)];
  bot.playChoice = pick.id;
  return pick;
}

function advancePlayChoice(bot, pool, rng = Math.random) {
  const options = pool.length > 1 ? pool.filter(item => item.id !== bot.playChoice) : pool;
  const pick = options[Math.floor(rng() * options.length)];
  bot.playChoice = pick ? pick.id : null;
  return pick;
}

function cleanNickname(value) {
  return String(value ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} '\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12);
}
function creatureDisplayName(bot) { return cleanNickname(bot?.nickname) || bot?.name || ''; }

/* ---- Rendering: shared rounded style based on the approved bear reference ---- */
function shadeHex(hex, amount) {
  const n = parseInt(String(hex).slice(1), 16);
  const target = amount < 0 ? 0 : 255, t = Math.abs(amount);
  const ch = v => Math.round((target - v) * t + v);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map(v => ch(v).toString(16).padStart(2, '0')).join('')}`;
}
// Eyes blink (.eye) and glance around (.look); parts below animate via styles.css
const aEye = (x, y, r = 4.2, iris) => iris
  ? `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="${r + 1.2}" ry="${r + 1.6}" fill="${iris}"/><g class="look"><ellipse cx="${x}" cy="${y}" rx="${r * .5}" ry="${r + 1}" fill="#1c1410"/><circle cx="${x + 1}" cy="${y - 1.6}" r="${r * .3}" fill="#fff8eb"/></g></g>`
  : `<g class="eye"><g class="look"><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.2}" fill="#241b17"/><circle cx="${x + 1.2}" cy="${y - 1.6}" r="${r * .38}" fill="#fff8eb"/></g></g>`;
const aTail = (inner, ox, oy, cls = '') => `<g class="tail ${cls}" style="transform-origin:${ox}px ${oy}px">${inner}</g>`;
const aEar = (inner, ox, oy, right = false) => `<g class="ear${right ? ' r' : ''}" style="transform-origin:${ox}px ${oy}px">${inner}</g>`;
const aHead = (inner, cls = '', oy = 78) => `<g class="head ${cls}" style="transform-origin:50px ${oy}px">${inner}</g>`;

const ANIMAL_DRAW = {
  bear(p, S, has) {
    const panda = has('panda');
    return `
      <ellipse cx="50" cy="82" rx="28" ry="18" fill="${p.f}" ${S}/>
      ${panda ? `<path d="M23 76 Q50 66 77 76 L75 88 Q50 80 25 88Z" fill="${p.d}"/>` : ''}
      ${has('crescent') ? `<path d="M36 76 Q50 94 64 76 Q50 86 36 76Z" fill="${p.k}"/>` : ''}
      <ellipse cx="33" cy="94" rx="10" ry="6" fill="${p.d}" ${S}/><ellipse cx="67" cy="94" rx="10" ry="6" fill="${p.d}" ${S}/>
      ${aHead(`${aEar(`<circle cx="27" cy="31" r="11" fill="${p.d}" ${S}/><circle cx="27" cy="31" r="5.5" fill="${p.i}"/>`, 27, 36)}${aEar(`<circle cx="73" cy="31" r="11" fill="${p.d}" ${S}/><circle cx="73" cy="31" r="5.5" fill="${p.i}"/>`, 73, 36, true)}
      ${has('ruff') ? `<path d="M17 56 Q20 80 50 82 Q80 80 83 56 Q66 72 50 72 Q34 72 17 56Z" fill="${p.k}" opacity=".55"/>` : ''}
      <ellipse cx="50" cy="52" rx="31" ry="27" fill="${p.f}" ${S}/>
      <path d="M28 40 Q50 26 72 40" fill="none" stroke="${p.l}" stroke-width="3" opacity=".4"/>
      ${panda ? `<ellipse cx="37" cy="47" rx="8" ry="10" fill="${p.d}" transform="rotate(25 37 47)"/><ellipse cx="63" cy="47" rx="8" ry="10" fill="${p.d}" transform="rotate(-25 63 47)"/>` : ''}
      ${has('spectacles') ? `<circle cx="38" cy="47" r="9" fill="none" stroke="${p.k}" stroke-width="3"/><circle cx="62" cy="47" r="9" fill="none" stroke="${p.k}" stroke-width="3"/>` : ''}
      <ellipse cx="50" cy="62" rx="16" ry="12" fill="${p.m}" ${S}/>
      <ellipse cx="50" cy="56" rx="6" ry="4.4" fill="${p.n}"/>
      <path d="M50 60 v4 M50 64 q-4 4 -8 1 M50 64 q4 4 8 1" fill="none" stroke="${p.d}" stroke-width="2"/>
      ${panda ? `<ellipse cx="37" cy="47" rx="4" ry="4.8" fill="#fff"/><ellipse cx="63" cy="47" rx="4" ry="4.8" fill="#fff"/>${aEye(37, 47, 2.4)}${aEye(63, 47, 2.4)}` : `      ${aEye(38, 47, 3.6)}${aEye(62, 47, 3.6)}`}`)}`;
  },
  cat(p, S, has) {
    const iris = p.e;
    return `
            ${aTail(`<path d="M74 90 Q98 86 90 58" fill="none" stroke="${p.f}" stroke-width="10" stroke-linecap="round"/>`, 72, 90, 'slow')}
      <ellipse cx="50" cy="82" rx="24" ry="18" fill="${p.f}" ${S}/>
      <ellipse cx="38" cy="94" rx="8" ry="5" fill="${p.l}" ${S}/><ellipse cx="62" cy="94" rx="8" ry="5" fill="${p.l}" ${S}/>
            ${aHead(`${aEar(`<polygon points="21,44 26,12 45,28" fill="${p.f}" ${S}/><polygon points="25,37 28,20 38,28" fill="${p.i || '#f0a8a8'}"/>`, 30, 40)}${aEar(`<polygon points="79,44 74,12 55,28" fill="${p.f}" ${S}/><polygon points="75,37 72,20 62,28" fill="${p.i || '#f0a8a8'}"/>`, 70, 40, true)}
      <ellipse cx="50" cy="52" rx="30" ry="24" fill="${p.f}" ${S}/>
      ${has('fluff') ? `<circle cx="21" cy="58" r="8" fill="${p.f}" ${S}/><circle cx="79" cy="58" r="8" fill="${p.f}" ${S}/>` : ''}
      ${has('tabby') ? `<path d="M50 30 v8 M42 32 l2 7 M58 32 l-2 7" stroke="${p.d}" stroke-width="3" fill="none" stroke-linecap="round"/>` : ''}
      ${has('calico') ? `<ellipse cx="34" cy="40" rx="10" ry="8" fill="${p.d}"/><ellipse cx="68" cy="42" rx="9" ry="7" fill="${p.k}"/>` : ''}
      <ellipse cx="50" cy="60" rx="10" ry="7" fill="${p.l}"/>
      <polygon points="46.5,56 53.5,56 50,60" fill="${p.n === '#30241e' ? '#e89aa6' : p.n}"/>
      <path d="M50 60 q-3 5 -8 2 M50 60 q3 5 8 2" fill="none" stroke="${p.d}" stroke-width="1.8"/>
      <path d="M30 60 l-12 -2 M30 63 l-12 3 M70 60 l12 -2 M70 63 l12 3" stroke="#ffffffaa" stroke-width="1.3"/>
      ${aEye(39, 48, 4.4, iris || '#8ac36a')}${aEye(61, 48, 4.4, iris || '#8ac36a')}`)}`;
  },
  dog(p, S, has) {
    const prick = has('point');
    const ears = prick
      ? aEar(`<path d="M18 48 Q10 16 30 20 Q42 24 44 36Z" fill="${p.d}" ${S}/><path d="M22 42 Q18 26 30 28 Q36 30 38 36Z" fill="${p.i || '#e9b0a0'}" opacity=".8"/>`, 28, 42)
        + aEar(`<path d="M82 48 Q90 16 70 20 Q58 24 56 36Z" fill="${p.d}" ${S}/><path d="M78 42 Q82 26 70 28 Q64 30 62 36Z" fill="${p.i || '#e9b0a0'}" opacity=".8"/>`, 72, 42, true)
      : aEar(`<ellipse cx="22" cy="46" rx="11" ry="22" fill="${p.d}" ${S} transform="rotate(10 22 46)"/>`, 24, 30)
        + aEar(`<ellipse cx="78" cy="46" rx="11" ry="22" fill="${p.d}" ${S} transform="rotate(-10 78 46)"/>`, 76, 30, true);
    return `
      <ellipse cx="50" cy="82" rx="26" ry="18" fill="${p.f}" ${S}/>
      ${has('saddle') ? `<path d="M30 74 Q50 66 70 74 L68 90 Q50 84 32 90Z" fill="${p.k}"/>` : ''}
      ${aTail(prick
        ? `<path d="M76 88 Q100 84 94 58 Q88 74 76 76Z" fill="${p.f}" ${S}/><path d="M94 58 Q92 70 84 76" fill="none" stroke="${p.l}" stroke-width="3" stroke-linecap="round"/>`
        : `<path d="M76 86 Q96 80 90 64" fill="none" stroke="${p.f}" stroke-width="9" stroke-linecap="round"/>`, 76, 86, 'wag')}
      <ellipse cx="38" cy="94" rx="8" ry="5" fill="${p.l}" ${S}/><ellipse cx="62" cy="94" rx="8" ry="5" fill="${p.l}" ${S}/>
      ${aHead(`${ears}
      <ellipse cx="50" cy="50" rx="29" ry="25" fill="${p.f}" ${S}/>
      ${has('spots') ? `<ellipse cx="34" cy="38" rx="8" ry="6" fill="${p.k}"/><circle cx="68" cy="60" r="4" fill="${p.k}"/>` : ''}
      ${has('shaggy') ? `<path d="M22 40 Q36 24 50 36 Q64 24 78 40 Q70 52 50 48 Q30 52 22 40Z" fill="${p.d}"/>` : ''}
      <ellipse cx="50" cy="63" rx="17" ry="12" fill="${p.l}"/>
      <ellipse cx="50" cy="55.5" rx="7" ry="4.8" fill="${p.n}"/><ellipse cx="48" cy="54" rx="2" ry="1.2" fill="#ffffff66"/>
      <path d="M50 60 v4 M50 64 q-5 5 -9 1 M50 64 q5 5 9 1" fill="none" stroke="${p.d}" stroke-width="2"/>
      <path class="tongue" style="transform-origin:50px 66px" d="M46 67 q4 10 8 0z" fill="#ef8a9a"/>
      <circle cx="37" cy="37" r="2.2" fill="${p.d}" opacity=".8"/><circle cx="63" cy="37" r="2.2" fill="${p.d}" opacity=".8"/>
      ${aEye(38, 46, 3.8)}${aEye(62, 46, 3.8)}`)}`;
  },
  rabbit(p, S, has) {
    const lop = has('lop');
    const ears = lop
      ? aEar(`<ellipse cx="20" cy="56" rx="9" ry="20" fill="${p.d}" ${S} transform="rotate(14 20 56)"/>`, 24, 42)
        + aEar(`<ellipse cx="80" cy="56" rx="9" ry="20" fill="${p.d}" ${S} transform="rotate(-14 80 56)"/>`, 76, 42, true)
      : aEar(`<ellipse cx="35" cy="20" rx="9" ry="22" fill="${p.f}" ${S} transform="rotate(-8 35 20)"/><ellipse cx="35" cy="22" rx="4" ry="15" fill="${p.i || '#f0b4b4'}" transform="rotate(-8 35 22)"/>`, 38, 40)
        + aEar(`<ellipse cx="65" cy="20" rx="9" ry="22" fill="${has('darkear') ? p.k : p.f}" ${S} transform="rotate(8 65 20)"/><ellipse cx="65" cy="22" rx="4" ry="15" fill="${p.i || '#f0b4b4'}" transform="rotate(8 65 22)"/>`, 62, 40, true);
    return `
      ${aTail(`<circle cx="78" cy="86" r="8" fill="#fffdf8" ${S}/>`, 74, 86, 'wag')}
      <ellipse cx="50" cy="84" rx="25" ry="16" fill="${p.f}" ${S}/>
      <ellipse cx="38" cy="95" rx="8" ry="4.5" fill="${p.l}" ${S}/><ellipse cx="62" cy="95" rx="8" ry="4.5" fill="${p.l}" ${S}/>
      ${aHead(`${ears}
      <ellipse cx="50" cy="58" rx="26" ry="22" fill="${p.f}" ${S}/>
      ${has('spots') ? `<ellipse cx="34" cy="48" rx="8" ry="7" fill="${p.k}"/>` : ''}
      <ellipse cx="50" cy="66" rx="12" ry="8" fill="${p.l}"/>
      <polygon class="nose" style="transform-origin:50px 63px" points="47,62 53,62 50,66" fill="#e89aa6"/>
      <path d="M50 66 q-3 4 -7 1 M50 66 q3 4 7 1" fill="none" stroke="${p.d}" stroke-width="1.8"/>
      <rect x="48" y="68" width="4" height="4" rx="1" fill="#fff" stroke="${p.d}" stroke-width="1"/>
      ${aEye(39, 54, 3.8)}${aEye(61, 54, 3.8)}`, '', 84)}`;
  },
  turtle(p, S, has) {
    const sea = has('flipper');
    const paint = has('paint') ? ['#e0a24a', '#d86a6a', '#6aa0d8', '#f0d46a'].map((c, i) => `<circle cx="${[27, 53, 40, 40][i]}" cy="${[66, 66, 54, 76][i]}" r="5" fill="${c}"/>`).join('') : '';
    const moss = has('leaf') ? `<circle cx="26" cy="62" r="7" fill="#7fb35a"/><circle cx="54" cy="70" r="6" fill="#8fc06a"/><circle cx="40" cy="52" r="4" fill="#7fb35a"/>` : '';
    const ridge = has('ridge') ? `<path d="M14 80 Q40 62 66 80 M20 68 Q40 54 60 68" fill="none" stroke="${p.l}" stroke-width="2" opacity=".6"/>` : '';
    const backLeg = sea
      ? `<ellipse class="paddle" style="transform-origin:22px 88px" cx="16" cy="90" rx="11" ry="5" fill="${p.l}" ${S} transform="rotate(18 16 90)"/>`
      : `<ellipse cx="22" cy="92" rx="10" ry="7" fill="${p.l}" ${S}/>`;
    const frontLeg = sea
      ? `<ellipse class="paddle" style="transform-origin:50px 84px" cx="62" cy="88" rx="16" ry="6" fill="${p.l}" ${S} transform="rotate(-26 62 88)"/>`
      : `<ellipse class="paddle" style="transform-origin:58px 88px" cx="58" cy="92" rx="10" ry="7" fill="${p.l}" ${S}/>`;
    return `
      ${aTail(`<path d="M12 86 Q0 86 3 94 Q9 94 16 91Z" fill="${p.l}" ${S}/>`, 14, 88)}
      ${backLeg}
      <g class="poke">
        <ellipse cx="68" cy="70" rx="13" ry="11" fill="${p.l}" ${S}/>
        <circle cx="81" cy="58" r="14" fill="${p.l}" ${S}/>
        <circle cx="73" cy="64" r="3.4" fill="#ff9aa8" opacity=".55"/><circle cx="90" cy="64" r="3.4" fill="#ff9aa8" opacity=".55"/>
        <path d="M76 66 Q81 71 87 66" fill="none" stroke="${p.d}" stroke-width="2" stroke-linecap="round"/>
        ${aEye(76, 56, 3)}${aEye(87, 56, 3)}
      </g>
      <ellipse cx="40" cy="88" rx="32" ry="8" fill="${p.l}" ${S}/>
      <path d="M8 84 Q6 34 40 34 Q74 34 72 84 Q40 94 8 84Z" fill="${p.f}" ${S}/>
      <path d="M26 82 Q22 58 40 48 Q58 58 54 82 M40 48 V86 M18 68 H62" fill="none" stroke="${p.k}" stroke-width="2.4" opacity=".75"/>
      ${paint}${moss}${ridge}
      ${frontLeg}`;
  },
  fox(p, S, has) {
    const big = has('bigears'), small = has('small');
    const ear = (sx) => {
      const px = x => (sx < 0 ? 100 - x : x);
      const tip = big ? 2 : small ? 14 : 8;
      return aEar(`<polygon points="${px(18)},50 ${px(big ? 12 : 20)},${tip} ${px(44)},30" fill="${p.d}" ${S}/><polygon points="${px(24)},42 ${px(big ? 19 : 24)},${tip + 12} ${px(38)},32" fill="${p.l}"/>`, px(30), 42, sx < 0);
    };
    const eyeCol = p.e || '#e9a23c';
    const aniEye = (x, y) => `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="5.6" ry="6.8" fill="#fffaf2"/><g class="look"><ellipse cx="${x}" cy="${y + .4}" rx="4.5" ry="6" fill="${eyeCol}"/><ellipse cx="${x}" cy="${y + .6}" rx="2.7" ry="4" fill="#1c1410"/><circle cx="${x + 1.7}" cy="${y - 2.4}" r="1.9" fill="#fff"/><circle cx="${x - 1.5}" cy="${y + 2.6}" r=".9" fill="#fff"/></g><path d="M${x - 6.4} ${y - 1.4} Q${x - 1} ${y - 8.6} ${x + 6.4} ${y - 2.6}" fill="none" stroke="#2a1b14" stroke-width="2.2" stroke-linecap="round"/></g>`;
    const star = (x, y, cls) => `<path class="sparkle ${cls}" d="M${x} ${y - 4.5} Q${x + .9} ${y - .9} ${x + 4.5} ${y} Q${x + .9} ${y + .9} ${x} ${y + 4.5} Q${x - .9} ${y + .9} ${x - 4.5} ${y} Q${x - .9} ${y - .9} ${x} ${y - 4.5}Z" fill="#ffd86b"/>`;
    return `
      ${aTail(`<path d="M67 94 C78 99 94 96 96 84 C99 70 92 58 82 60 C74 61 72 71 77 78 C81 84 76 88 67 94Z" fill="${p.f}" ${S}/><path d="M96 84 C99 70 92 58 82 60 C86 59 91 61 93 66 C96 72 98 78 96 84Z" fill="${p.l}"/>`, 67, 94, 'slow')}
      <ellipse cx="50" cy="84" rx="23" ry="16" fill="${p.f}" ${S}/>
      <path d="M38 84 L43 96 L50 86 L57 96 L62 84Z" fill="${p.l}"/>
      <ellipse cx="38" cy="95" rx="8" ry="4.6" fill="${p.d}" ${S}/><ellipse cx="62" cy="95" rx="8" ry="4.6" fill="${p.d}" ${S}/>
      ${aHead(`${ear(1)}${ear(-1)}
      <path d="M20 54 C17 39 21 30 33 26 C39 23 61 23 67 26 C79 30 83 39 80 54 C87 61 82 68 77 74 C72 82 62 85 50 85 C38 85 28 82 23 74 C18 68 13 61 20 54Z" fill="${p.f}" ${S}/>
      ${has('cross') ? `<path d="M50 28 V40 M44 34 H56" stroke="${p.k}" stroke-width="3.6" stroke-linecap="round"/>` : ''}
      ${has('speck') ? `<circle cx="34" cy="38" r="1.8" fill="${p.k}"/><circle cx="66" cy="38" r="1.8" fill="${p.k}"/><circle cx="50" cy="33" r="1.8" fill="${p.k}"/><circle cx="42" cy="42" r="1.5" fill="${p.k}"/>` : ''}
      <path d="M29 60 C34 56 42 56 50 67 C58 56 66 56 71 60 C69 72 62 79 50 82 C38 79 31 72 29 60Z" fill="${p.l}"/>
      <path d="M27 51 Q18 48 11 53 M27 55 Q20 55 15 60" fill="none" stroke="#d8483a" stroke-width="2" stroke-linecap="round"/><path d="M73 51 Q82 48 89 53 M73 55 Q80 55 85 60" fill="none" stroke="#d8483a" stroke-width="2" stroke-linecap="round"/>
      <path d="M20 66 l5 -1.4 M21 70 l5 -2.2" stroke="#d8483a" stroke-width="1.6" stroke-linecap="round"/><path d="M80 66 l-5 -1.4 M79 70 l-5 -2.2" stroke="#d8483a" stroke-width="1.6" stroke-linecap="round"/>
      ${has('cross') ? '' : `<path class="mark" d="M50 31 Q55.5 36 50 42 Q44.5 36 50 31Z" fill="#d8483a"/>`}
      <ellipse cx="27" cy="64" rx="5" ry="3.4" fill="#ff9a8a" opacity=".5"/><ellipse cx="73" cy="64" rx="5" ry="3.4" fill="#ff9a8a" opacity=".5"/>
      ${aniEye(35, 53)}${aniEye(65, 53)}
      <ellipse class="nose" style="transform-origin:50px 66px" cx="50" cy="66" rx="3.6" ry="2.6" fill="#2a2024"/>
      <path d="M43 71 Q46.5 75.5 50 70.5 Q53.5 75.5 57 71" fill="none" stroke="${p.d}" stroke-width="1.8" stroke-linecap="round"/>`)}
      ${star(87, 22, 'a')}${star(12, 30, 'b')}`;
  },
  raccoon(p, S, has) {
    return `
      ${aTail(`<path d="M72 90 Q100 84 92 54" fill="none" stroke="${p.f}" stroke-width="11" stroke-linecap="round"/>
      <path d="M82 80 l8 -5 M90 70 l7 -5 M92 58 l6 -2" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/>`, 72, 88, 'slow')}
      <ellipse cx="50" cy="84" rx="24" ry="16" fill="${p.f}" ${S}/>
      <ellipse cx="38" cy="95" rx="8" ry="4.6" fill="${p.k}" ${S}/><ellipse cx="62" cy="95" rx="8" ry="4.6" fill="${p.k}" ${S}/>
      ${aHead(`${aEar(`<circle cx="27" cy="31" r="10" fill="${p.f}" ${S}/><circle cx="27" cy="31" r="4.6" fill="${p.k}"/>`, 27, 36)}${aEar(`<circle cx="73" cy="31" r="10" fill="${p.f}" ${S}/><circle cx="73" cy="31" r="4.6" fill="${p.k}"/>`, 73, 36, true)}
      <ellipse cx="50" cy="52" rx="31" ry="25" fill="${p.f}" ${S}/>
      ${has('forehead') ? `<ellipse cx="50" cy="34" rx="7" ry="5" fill="${p.l}"/>` : ''}
      <path d="M19 50 Q50 34 81 50 Q76 64 60 60 Q50 55 40 60 Q24 64 19 50Z" fill="${p.k}"/>
      <ellipse cx="50" cy="63" rx="14" ry="10" fill="${p.l}"/>
      <ellipse cx="50" cy="58" rx="5" ry="3.6" fill="${p.n === '#30241e' ? '#2a2024' : p.n}"/>
      <path d="M50 61 q-3 4 -7 1 M50 61 q3 4 7 1" fill="none" stroke="${p.d}" stroke-width="1.8"/>
      <circle cx="38" cy="50" r="5.2" fill="#fff"/><circle cx="62" cy="50" r="5.2" fill="#fff"/>${aEye(38, 50, 2.6)}${aEye(62, 50, 2.6)}`)}`;
  },
  frog(p, S, has) {
    const spots = (has('spots') || has('mottle')) ? [[34, 58, 4], [66, 56, 3.5], [50, 70, 3.5], [28, 72, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.k}" opacity=".7"/>`).join('') : '';
    return `
      <ellipse cx="22" cy="92" rx="14" ry="6" fill="${p.f}" ${S}/><ellipse cx="78" cy="92" rx="14" ry="6" fill="${p.f}" ${S}/>
      <ellipse cx="50" cy="76" rx="32" ry="22" fill="${p.f}" ${S}/>
      <ellipse class="throat" style="transform-origin:50px 82px" cx="50" cy="82" rx="20" ry="12" fill="${p.l}"/>
      <circle cx="32" cy="36" r="13" fill="${p.f}" ${S}/><circle cx="68" cy="36" r="13" fill="${p.f}" ${S}/>
      <ellipse cx="50" cy="56" rx="34" ry="22" fill="${p.f}" ${S}/>
      ${has('stripe') ? `<path d="M34 50 Q50 42 66 50" fill="none" stroke="${p.k}" stroke-width="4" stroke-linecap="round"/>` : ''}
      ${spots}
      <g class="eye"><circle cx="32" cy="36" r="8.5" fill="${p.e || '#f0f0e0'}"/><g class="look"><ellipse cx="32" cy="36" rx="4" ry="6" fill="#1c1410"/><circle cx="33.4" cy="33.4" r="1.8" fill="#fff"/></g></g>
      <g class="eye"><circle cx="68" cy="36" r="8.5" fill="${p.e || '#f0f0e0'}"/><g class="look"><ellipse cx="68" cy="36" rx="4" ry="6" fill="#1c1410"/><circle cx="69.4" cy="33.4" r="1.8" fill="#fff"/></g></g>
      <path d="M26 62 Q50 76 74 62" fill="none" stroke="${p.d}" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="44" cy="52" r="1.4" fill="${p.d}"/><circle cx="56" cy="52" r="1.4" fill="${p.d}"/>
      <circle cx="26" cy="62" r="5" fill="#ff9aa8" opacity=".5"/><circle cx="74" cy="62" r="5" fill="#ff9aa8" opacity=".5"/>`;
  },
  owl(p, S, has) {
    const tufts = has('tufts')
      ? `<polygon points="24,30 20,6 42,22" fill="${p.d}" ${S}/><polygon points="76,30 80,6 58,22" fill="${p.d}" ${S}/>`
      : `<polygon points="26,28 24,12 42,22" fill="${p.d}" ${S}/><polygon points="74,28 76,12 58,22" fill="${p.d}" ${S}/>`;
    const bars = has('bars') ? `<path d="M30 68 H44 M56 68 H70 M32 78 H46 M54 78 H68" stroke="${p.d}" stroke-width="2.4" opacity=".7"/>` : '';
    const speck = has('speck') ? [[28, 60], [72, 62], [40, 76], [60, 78], [50, 66]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${p.k}"/>`).join('') : '';
    return `
      ${aHead(`${tufts}
      <ellipse cx="50" cy="64" rx="32" ry="34" fill="${p.f}" ${S}/>
      <ellipse cx="18" cy="68" rx="8" ry="20" fill="${p.d}" ${S} transform="rotate(8 18 68)"/><ellipse cx="82" cy="68" rx="8" ry="20" fill="${p.d}" ${S} transform="rotate(-8 82 68)"/>
      <ellipse cx="50" cy="78" rx="19" ry="18" fill="${p.l}"/>
      <path d="M40 72 q10 6 20 0 M42 82 q8 5 16 0" fill="none" stroke="${p.d}" stroke-width="1.8" opacity=".6"/>
      ${bars}${speck}
      ${has('heart') ? `<path d="M50 38 C42 30 28 34 28 46 C28 58 44 60 50 70 C56 60 72 58 72 46 C72 34 58 30 50 38Z" fill="${p.l}"/>` : `<circle cx="36" cy="46" r="15" fill="${p.l}"/><circle cx="64" cy="46" r="15" fill="${p.l}"/>`}
      ${aEye(37, 46, 6, p.e || '#e8a828')}${aEye(63, 46, 6, p.e || '#e8a828')}
      <polygon points="46,52 54,52 50,62" fill="#e0a030" ${S}/>`, 'tilt', 96)}
      <path d="M38 96 l0 -4 M44 96 l0 -4 M56 96 l0 -4 M62 96 l0 -4" stroke="#e0a030" stroke-width="3" stroke-linecap="round"/>`;
  },
  hedgehog(p, S, has) {
    let spines = '';
    for (let a = 170; a <= 370; a += 12) {
      const r = a * Math.PI / 180, r2 = (a + 6) * Math.PI / 180, r3 = (a + 12) * Math.PI / 180;
      spines += `<polygon points="${(50 + 40 * Math.cos(r)).toFixed(1)},${(66 + 40 * Math.sin(r)).toFixed(1)} ${(50 + 53 * Math.cos(r2)).toFixed(1)},${(66 + 53 * Math.sin(r2)).toFixed(1)} ${(50 + 40 * Math.cos(r3)).toFixed(1)},${(66 + 40 * Math.sin(r3)).toFixed(1)}" fill="${a % 24 ? p.d : p.f}"/>`;
    }
    return `
      ${spines}
      <ellipse cx="50" cy="68" rx="42" ry="30" fill="${p.f}" ${S}/>
      <circle cx="30" cy="40" r="7" fill="${p.l}" ${S}/><circle cx="70" cy="40" r="7" fill="${p.l}" ${S}/>
      <path d="M22 70 Q24 46 50 46 Q76 46 78 70 Q76 90 50 92 Q24 90 22 70Z" fill="${p.l}" ${S}/>
      ${has('mask') ? `<path d="M26 62 Q50 52 74 62 Q68 70 56 66 Q50 63 44 66 Q32 70 26 62Z" fill="${p.k}" opacity=".85"/>` : ''}
      <ellipse cx="50" cy="76" rx="14" ry="12" fill="${p.l}"/>
      <ellipse class="nose" style="transform-origin:50px 72px" cx="50" cy="72" rx="4.4" ry="3.4" fill="${p.n}"/>
      <path d="M50 75 q-3 4 -7 1 M50 75 q3 4 7 1" fill="none" stroke="${p.d}" stroke-width="1.8"/>
      ${aEye(39, 62, 3.4)}${aEye(61, 62, 3.4)}
      <ellipse cx="36" cy="94" rx="8" ry="4" fill="${p.l}" ${S}/><ellipse cx="64" cy="94" rx="8" ry="4" fill="${p.l}" ${S}/>`;
  }
};

function renderAnimalSvg(creature, ko = false, mood = 'normal') {
  const raw = creature.palette || {};
  const p = {
    d: shadeHex(raw.f, -.2), l: shadeHex(raw.f, .4), m: raw.l || shadeHex(raw.f, .4),
    n: '#30241e', i: '#e9b0a0', k: shadeHex(raw.f, -.4), ...raw
  };
  const outline = shadeHex(p.d, -.5);
  const S = `stroke="${outline}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  const tokens = new Set(String(creature.feats || '').split(/\s+/).filter(Boolean));
  const draw = ANIMAL_DRAW[creature.type] || ANIMAL_DRAW.bear;
  const seed = [...String(creature.id || creature.name || creature.type)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return `
    <svg class="bot-svg animal animal-${creature.type} ${ko ? 'ko' : ''} ${mood === 'loyal' ? 'loyal' : mood === 'slow' ? 'slow' : ''}" viewBox="0 0 100 100" style="--ad:-${seed % 9}.${seed % 7}s" aria-label="${esc(creature.name)}">
      ${CHIBI_ART[creature.id]?.() || draw(p, S, token => tokens.has(token))}
    </svg>`;
}
