// WordSnitch — Cloudflare Workers + Durable Objects (SQLite + WebSocket Hibernation)
// Ultra-low-data real-time multiplayer secret-word chat game (2-16 players, 24 distinct AI bots)

const STARTER_WORDS = [
  "umbrella", "pineapple", "tornado", "velvet", "compass", "flamingo", "avocado", "submarine", "lantern", "pretzel",
  "cactus", "meteor", "origami", "pancake", "dolphin", "backpack", "volcano", "hammock", "crystal", "popcorn",
  "penguin", "trampoline", "espresso", "accordion", "glacier", "jellyfish", "mustache", "saxophone", "pyramid", "cupcake",
  "boomerang", "chandelier", "squirrel", "blueberry", "telescope", "cinnamon", "parachute", "broccoli", "labyrinth", "fireworks",
  "chameleon", "marshmallow", "typewriter", "waterfall", "croissant", "dinosaur", "snowflake", "harmonica", "sunglasses", "watermelon",
  "lighthouse", "caterpillar", "milkshake", "rollercoaster", "porcupine", "astronaut", "cappuccino", "billiards", "tangerine", "windmill",
  "dragonfly", "spaghetti", "hourglass", "platypus", "strawberry", "megaphone", "lumberjack", "skateboard", "artichoke", "carousel",
  "cheesecake", "binoculars", "hedgehog", "pistachio", "confetti", "macaroni", "pendulum", "octopus", "kaleidoscope", "waffle",
  "peacock", "blizzard", "guacamole", "starfish", "bubblegum", "catapult", "chipmunk", "lemonade", "microscope", "scarecrow",
  "tiramisu", "zephyr", "albatross", "banjo", "casserole", "daffodil", "emerald", "fountain", "gazelle", "hazelnut",
  "iguana", "jukebox", "kangaroo", "lavender", "mandolin", "narwhal", "oatmeal", "papaya", "quicksand", "raccoon",
  "sapphire", "tambourine", "ukulele", "vampire", "walrus", "xylophone", "yoghurt", "zucchini", "anchor", "balloon",
  "cabaret", "domino", "eclipse", "feather", "gondola", "horizon", "icicle", "jasmine", "kettle", "leopard",
  "monsoon", "noodle", "orchard", "pelican", "quartet", "rainbow", "sandcastle", "thimble", "unicorn", "vinegar",
  "whistle", "yacht", "zigzag", "apricot", "biscuit", "detective", "envelope", "festival", "giraffe", "hamster",
  "island", "jackpot", "keyboard", "lollipop", "magnet", "necklace", "omelette", "passport", "quilt", "riddle",
  "suitcase", "treasure", "uniform", "velcro", "wardrobe", "zipper", "acorn", "beetle", "candle", "diary",
  "fossil", "goblin", "helmet", "inkwell", "jigsaw", "kayak", "locket", "muffin", "nutmeg", "oyster",
  "pebble", "quiver", "ribbon", "snorkel", "teacup", "urchin", "violin", "wombat", "yodel", "zenith",
  "almond", "bonfire", "cobweb", "drizzle", "earring", "firefly", "gadget", "harbor", "ivory", "jungle",
  "kimono", "lagoon", "marble", "nebula", "parrot", "quartz", "raisin", "scooter", "trophy", "utopia",
  "vortex", "yarrow", "zeppelin", "amber", "breeze", "clover", "dimple", "ember", "flute", "ginger",
  "hollow", "indigo", "jester", "kernel", "lichen", "meadow", "nectar", "osprey", "puddle", "quasar",
  "rustle", "sprout", "tundra", "willow", "yonder", "atlas", "bamboo", "canyon", "dagger", "falcon",
  "garnet", "hustle", "impact", "jargon", "kiosk", "luster", "mosaic", "nugget", "oracle", "plaza",
  "ripple", "summit", "tempo", "uplift", "verdict", "whisper", "arcade", "beacon", "cipher", "elixir",
  "fable", "glimmer", "havoc", "impulse", "karma", "lyric", "mirage", "nexus", "ovation", "prism",
  "quest", "relic", "spark", "truce", "banter", "cosmos", "doodle", "enigma", "fizzle", "giggle",
  "irony", "juggle", "knack", "lounge", "mingle", "nudge", "oddity", "prank", "quirk", "rumor",
  "smirk", "trivia", "witty", "bistro", "chuckle", "dazzle", "frenzy", "groove", "huddle", "jovial",
  "kudos", "lively", "mirth", "nifty", "peppy", "quaint", "snazzy", "tangle", "upbeat", "vivid",
  "namaste", "samosa", "biryani", "jugaad", "masala", "rasgulla", "tamasha", "khichdi", "bindaas", "pataka",
  "kawaii", "sushi", "bento", "senpai", "katana", "sakura", "ramen", "matcha", "tsunami", "karate",
  "bonsai", "dojo", "mochi", "fiesta", "siesta", "amigo", "churro", "sombrero", "salsa", "bonjour",
  "baguette", "voila", "encore", "parfait", "gelato", "bravo", "ciao", "kimchi", "habibi", "yalla",
  "falafel", "hummus", "wanderlust", "zeitgeist", "shukriya", "paneer", "lassi", "chai", "tandoor", "pakora",
  "abacus", "abalone", "abstract", "abyss", "academy", "acclaim", "acrobat", "acronym", "adapter", "admiral",
  "adobe", "advent", "aerial", "afraid", "agenda", "alchemy", "alfalfa", "algebra", "alibi", "allegro",
  "allergy", "almanac", "alpaca", "alpha", "alpine", "altitude", "amateur", "ambush", "amethyst", "amnesia",
  "amoeba", "amplify", "amulet", "anagram", "analog", "anatomy", "ancient", "android", "anemone", "angel",
  "angler", "angora", "animal", "ankle", "anthem", "anthill", "antic", "antler", "anvil", "apathy",
  "aperture", "apex", "aplomb", "apology", "apostle", "apparel", "appeal", "apple", "apron", "aquarium",
  "archery", "arctic", "ardent", "arena", "argent", "armor", "aroma", "array", "arrival", "arrow",
  "arsenal", "artery", "article", "artisan", "asphalt", "aspirin", "asteroid", "astound", "asylum", "athlete",
  "atom", "attic", "auction", "audio", "aurora", "author", "autumn", "avatar", "avenge", "avenue",
  "award", "awning", "axiom", "azalea", "azimuth", "baboon", "backdrop", "badger", "baffle", "bagel",
  "bagpipe", "bakery", "balance", "balcony", "ballad", "ballast", "ballet", "ballot", "banana", "bandana",
  "bandit", "banish", "banner", "banquet", "banshee", "banyan", "baptism", "barbell", "barber", "bargain",
  "baritone", "barkeep", "barley", "barnacle", "barometer", "baron", "barracks", "barrel", "barrier", "barter",
  "basalt", "baseline", "basil", "basin", "basket", "bassoon", "bastion", "bathtub", "baton", "battery",
  "battle", "bauble", "bayonet", "bayou", "bazaar", "beagle", "beaker", "bearing", "beaver", "bedrock",
  "beehive", "beeswax", "begonia", "behemoth", "belfry", "belief", "bellow", "belly", "beloved", "benchmark",
  "beneath", "benefit", "bengal", "bequest", "beret", "bergamot", "berry", "berth", "bespoke", "bestow",
  "betray", "bettor", "beverage", "bewitch", "beyond", "bicycle", "billion", "binary", "bindle", "bionic",
  "birch", "birdhouse", "bishop", "bison", "bitumen", "bizarre", "blackbird", "bladder", "blade", "blanket",
  "blaster", "blazer", "bleach", "blender", "blessing", "blimp", "blister", "blossom", "blotter", "blouse",
  "bluebell", "bluebird", "blueprint", "blunder", "bobcat", "bodice", "boggle", "boiler", "bolero", "bolster",
  "bonanza", "bonnet", "booby", "bookcase", "booklet", "bookmark", "booster", "bootleg", "border", "boreal",
  "borough", "borrow", "bother", "bottle", "bottom", "boulder", "bouquet", "bourbon", "boutique", "bowling",
  "boxcar", "boxer", "boycott", "bracelet", "bracken", "bracket", "braid", "bramble", "branch", "brandy",
  "brass", "bravado", "bravery", "brazier", "breach", "breadbox", "breaker", "breath", "brewery", "bribe",
  "brick", "bridal", "bridge", "bridle", "brief", "brigade", "bright", "brimstone", "brine", "brisket",
  "bristle", "britain", "brocade", "brochure", "broiler", "broken", "broker", "bronco", "bronze", "brooch",
  "brood", "brook", "broom", "brother", "browbeat", "brownie", "browse", "bruise", "brunch", "brunette",
  "brutal", "bubble", "bucket", "buckle", "buckskin", "budget", "buffalo", "buffer", "buffet", "buggy",
  "bugle", "builder", "bulbous", "bulldog", "bullet", "bulletin", "bullfrog", "bullion", "bulwark", "bumble",
  "bumper", "bundle", "bungalow", "bungee", "bunker", "bunny", "bunting", "buoyant", "burden", "bureau",
  "burger", "burglar", "burlap", "burner", "burnish", "burrow", "burst", "bushel", "business", "bustle",
  "butcher", "butler", "butter", "button", "buttress", "buzzard", "buzzer", "bypass", "cabana", "cabbage",
  "cabin", "cabinet", "cable", "caboose", "cackle", "cadence", "cadet", "cadmium", "caesar", "caffeine",
  "cajole", "calamity", "calcium", "calculus", "caldera", "calendar", "caliber", "calico", "caliper", "caliph",
  "caller", "callous", "calorie", "calypso", "camber", "camel", "cameo", "camera", "camper", "camphor",
  "campus", "canary", "cancel", "cancer", "candid", "candor", "canine", "canister", "canker", "cannibal",
  "cannon", "canoe", "canopy", "cantata", "canteen", "canter", "canvas", "capable", "capacity", "caper",
  "capital", "capitol", "capsule", "captain", "caption", "captive", "capture", "carafe", "caramel", "caravan",
  "carbon", "carcass", "cardiac", "cardigan", "cardinal", "career", "careful", "caress", "cargo", "caribou",
  "carmine", "carnival", "carol", "carom", "carouse", "carpet", "carriage", "carrier", "carrot", "carry",
  "cartel", "carton", "cartoon", "cartridge", "carver", "cascade", "cashew", "cashier", "casino", "casket",
  "cassava", "cassette", "castaway", "caster", "castle", "castor", "casual", "catalog", "catalyst", "cataract",
  "catcall", "catcher", "category", "cater", "catfish", "cathedral", "cathode", "catnap", "catnip", "cattle",
  "caucus", "cauldron", "caulk", "causal", "causeway", "caution", "cavalry", "caveat", "cavern", "caviar",
  "cavity", "cayenne", "cedar", "ceiling", "celery", "celestial", "cellar", "cello", "cement", "censor",
  "census", "centaur", "center", "centipede", "central", "century", "ceramic", "cereal", "ceremony", "certain",
  "certify", "chafe", "chaff", "chain", "chair", "chalet", "chalice", "chalk", "challenge", "chamber",
  "champ", "champion", "chance", "chancellor", "change", "channel", "chant", "chaos", "chapel", "chaplain",
  "chapter", "charade", "charcoal", "charge", "chariot", "charity", "charm", "charter", "chase", "chasm",
  "chassis", "chaste", "chateau", "chatter", "chauffeur", "cheap", "cheat", "check", "checker", "cheddar",
  "cheek", "cheer", "cheese", "cheetah", "chemical", "chemist", "chenille", "cherish", "cherry", "cherub",
  "chess", "chest", "chestnut", "chevron", "chewy", "chick", "chicken", "chide", "chief", "chiffon",
  "child", "chili", "chill", "chime", "chimera", "chimney", "chimp", "china", "chinchilla", "chisel",
  "chivalry", "chive", "chlorine", "chocolate", "choice", "choir", "choke", "cholera", "choose", "chopper"
];

const CHAT_TOPICS = [
  "What's the weirdest food combo you secretly love?",
  "If you won a free ticket to anywhere tonight, where are you going?",
  "What's a movie everyone loves that you think is overrated?",
  "If animals could talk, which one would be the rudest?",
  "What's the most chaotic thing that happened in school or college?",
  "Design the worst possible superpower that's still slightly useful.",
  "What's your 3 AM snack of choice?",
  "If you had to survive a zombie apocalypse in a supermarket, what's your plan?",
  "What everyday object would be terrifying if it were 10x bigger?",
  "Coffee, chai, or chaotic energy drinks — defend your pick!",
  "If aliens landed in your city today, what would confuse them first?",
  "Rainy Sunday afternoon: cozy nap, street food, or gaming marathon?",
  "What's the most absurd thing you believed as a kid?",
  "If your life had background music, what genre would play right now?"
];

const MISSIONS = [
  { id: "question", label: "Sneak it into a question (?)", check: (txt) => txt.includes("?") },
  { id: "exclaim", label: "Drop it in an excited message (!)", check: (txt) => txt.includes("!") },
  { id: "long8", label: "Weave it into a message of 8+ words", check: (txt) => txt.trim().split(/\s+/).length >= 8 },
  { id: "short6", label: "Slip it into a short reply (6 words or fewer)", check: (txt) => txt.trim().split(/\s+/).length <= 6 },
  { id: "number", label: "Use it alongside any number (e.g. 2, 10, 99)", check: (txt) => /\d/.test(txt) },
  { id: "connector", label: "Use it with 'because', 'but', or 'actually'", check: (txt) => /\b(because|but|actually)\b/i.test(txt) },
  { id: "edge", label: "Put it as the first or last word of your message", check: (txt, word) => {
    const clean = txt.toLowerCase().replace(/[^a-z0-9'\s-]/g, " ").trim().split(/\s+/).filter(Boolean);
    if (!clean.length) return false;
    const w = word.toLowerCase();
    return clean[0].startsWith(w) || clean[clean.length - 1].startsWith(w);
  }},
  { id: "nocaps", label: "Use it in all lowercase with zero emojis", check: (txt) => txt === txt.toLowerCase() && !/[\u{1F300}-\u{1FAFF}]/u.test(txt) },
  { id: "reply", label: "Sneak it into a reply mentioning any player's name", check: (txt, word, others) => (others || []).some((n) => n && txt.toLowerCase().includes(n.toLowerCase().split(" ")[0])) },
  { id: "doublepunct", label: "Use it in a message with 2+ punctuation marks", check: (txt) => (txt.match(/[!?.,;:]/g) || []).length >= 2 },
  { id: "natural", label: "Blend it naturally anywhere in chat", check: () => true }
];

const PERKS = [
  { id: "shield", label: "🛡️ Shield", desc: "Blocks the next Caught You! against you" },
  { id: "double", label: "⚡ Double Stakes", desc: "Next completed card scores 2x points" },
  { id: "swap", label: "🔄 Swap Word", desc: "Replace one active card with a fresh word" },
  { id: "hijack", label: "🎭 Topic Hijack", desc: "Swap the room chat topic mid-game" },
  { id: "noq", label: "🚫 No-Questions Curse", desc: "Curse an opponent: their next message cannot use '?'" }
];

const THEME_PACKS = {
  classic: [],
  desi: ["samosa","biryani","chai","jugaad","tamasha","bindaas","chappal","nautanki","bakwaas","pataka","golgappa","paneer","pakora","mast","yaar","dost","gully","rickshaw","tandoor","masala","lassi","barfi","jalebi","papad","chutney","thali","khichdi","kurta","dupatta","diwali","holi","monsoon","tiffin","mithai","adda","bhujia","kulfi","nimbu","adrak","dhabha"],
  gaming: ["respawn","headshot","nerf","buff","speedrun","hitbox","camping","clutch","lootbox","glitch","pixel","quest","bossfight","noob","afk","cooldown","combo","craft","dungeon","mana","stamina","portal","shield","sniper","stealth","avatar","console","arcade","joystick","lagging","rankup","teammate","ranked","sandbox","modpack","checkpoint","easteregg","cutscene","miniboss","inventory"],
  college: ["proxy","viva","attendance","canteen","hostel","deadline","backbench","syllabus","midterm","practical","bunk","notes","xerox","assignment","semester","cgpa","allnighter","maggi","kettle","warden","curfew","lecture","tutorial","labcoat","project","intern","placement","library","seminar","fresher","alumni","timetable","recheck","detained","scholars","benchmate","chalk","duster","whiteboard","rollcall"],
  movies: ["spoiler","cliffhanger","sequel","cameo","plot","twist","trailer","popcorn","villain","director","script","stunt","soundtrack","blockbuster","thriller","comedy","horror","flashback","monologue","audition","casting","premiere","redcarpet","oscar","credits","dubbing","subtitles","montage","remake","spinoff","trilogy","heroine","sidekick","detective","alibi","ransom","heist","chase","finale","encore"]
};

const BOTS_24 = [
  { id: "b1", name: "Zara", emoji: "⚡", style: "genz", lines: ["no cap {w} literally lives rent free in my head", "wait why is {w} giving main character energy rn?", "lowkey {w} is peak vibes fr!", "bro imagine 10/10 {w} at 2am actually"] },
  { id: "b2", name: "Sir Reginald", emoji: "🧐", style: "posh", lines: ["Indubitably, one must consider {w} with utmost elegance!", "Pray tell, have you encountered a finer {w}?", "Quite splendid, because {w} elevates the entire discourse.", "My good fellow, {w} is simply magnificent."] },
  { id: "b3", name: "Kabir", emoji: "🎬", style: "bollywood", lines: ["Picture abhi baaki hai, {w} enters in slow motion!", "Wait—is {w} the real plot twist here?", "Honestly 100% dramatic, because {w} changes everything!", "Cue the violin music for {w} right now."] },
  { id: "b4", name: "Byte", emoji: "💻", style: "coder", lines: ["sudo deploy {w} --force before prod breaks!", "Have you tried turning {w} off and on again?", "Works on my machine, but {w} threw 404 errors.", "Technically {w} has O(1) chaos complexity."] },
  { id: "b5", name: "Chef Mimi", emoji: "🍳", style: "foodie", lines: ["Add a pinch of {w} and boom, Michelin star!", "Wait would {w} taste good with melted cheese?", "I tried 3 recipes today because {w} was trending!", "Honestly {w} needs extra spice."] },
  { id: "b6", name: "MulderX", emoji: "🛸", style: "conspiracy", lines: ["Wake up people, {w} is clearly a cover-up!", "Ever notice how {w} disappears every Tuesday?", "I saw 2 documentaries, actually {w} is behind it all.", "They don't want you talking about {w}."] },
  { id: "b7", name: "Sora", emoji: "🌸", style: "poetic", lines: ["Soft breeze drifts past {w}, quiet and bright.", "Does {w} shimmer beneath a silver moon?", "Three petals fall, but {w} stays in memory.", "{w} whispers softly to the evening sky!"] },
  { id: "b8", name: "Cap'n Red", emoji: "🏴‍☠️", style: "pirate", lines: ["Ahoy mateys, guard the {w} before the storm hits!", "Where in the 7 seas did ye hide {w}?", "Arrr, {w} be worth more than gold doubloons!", "Blimey, {w} saved the whole crew!"] },
  { id: "b9", name: "ChadOps", emoji: "📊", style: "corporate", lines: ["Let's circle back and synergize around {w}!", "Can we get a Q4 KPI update on {w}?", "Per my last email, {w} moves the needle by 20%.", "Let's take {w} offline, actually great alignment."] },
  { id: "b10", name: "Kai", emoji: "🏄", style: "surfer", lines: ["Whoa dude, {w} is totally radical right now!", "You ever chill by the waves with {w}?", "Catching 5 gnarly swells, but {w} stole the show.", "Pure chill vibes and {w}, bro."] },
  { id: "b11", name: "Nani Ji", emoji: "🧶", style: "grandma", lines: ["Beta, eat properly and don't forget {w}!", "Back in 1975, did we ever complain about {w}?", "Listen to me, because {w} fixes everything!", "Oh bless your heart, {w} is lovely."] },
  { id: "b12", name: "Marlowe", emoji: "🕵️", style: "noir", lines: ["The rain fell hard, and {w} smelled like trouble.", "Who left {w} in the alley at midnight?", "I tracked 4 leads, but {w} cracked the case.", "In this city, {w} never lies!"] },
  { id: "b13", name: "Pixel", emoji: "🎮", style: "gamer", lines: ["GG ez, {w} just carried the whole lobby!", "Wait did they buff {w} in patch 2.4?", "No way, {w} is literally S-tier meta right now!", "Respawned fast because {w} clutched it."] },
  { id: "b14", name: "Aurelius", emoji: "🏛️", style: "stoic", lines: ["One cannot control the storm, only one's {w}.", "What is {w} if not a mirror of the mind?", "Endure 10 trials, actually {w} teaches patience.", "Accept {w} with calm resolve!"] },
  { id: "b15", name: "Chloe", emoji: "🙄", style: "sarcastic", lines: ["Oh wow, {w}, truly groundbreaking stuff here!", "Seriously, are we really debating {w} right now?", "Yeah sure, 100% genius idea, but {w} is funnier.", "Revolutionary. Simply {w}."] },
  { id: "b16", name: "Rico", emoji: "🎙️", style: "commentator", lines: ["AND HE GOES FOR {w} AT THE BUZZER!", "Can you believe that play with {w}?!", "Down by 3 points, because {w} just stunned the crowd!", "Unbelievable scenes featuring {w}!"] },
  { id: "b17", name: "Toby", emoji: "🤪", style: "chaotic", lines: ["HOLD EVERYTHING I JUST DROPPED {w}!", "Wait why is {w} vibrating like that?", "I ate 4 snacks and actually {w} makes total sense now.", "{w} chaos unlocked!"] },
  { id: "b18", name: "Unit-7", emoji: "🤖", style: "robot", lines: ["BEEP. Analyzing {w}. Efficiency at 98%!", "QUERY: Do humans enjoy {w}?", "Processing complete, because {w} is optimal.", "Executing protocol {w}."] },
  { id: "b19", name: "Luna", emoji: "🌙", style: "sleepy", lines: ["yawn... wait did someone say {w}?", "too tired for this, is {w} even real?", "need 8 hours of sleep, but {w} sounds cozy.", "sleepy thoughts about {w}!"] },
  { id: "b20", name: "Diva", emoji: "💅", style: "dramatic", lines: ["Darling, {w} is literally an iconic moment!", "Excuse me, who authorized {w} without glitter?", "I gasped 3 times, because {w} was breathtaking!", "Fabulous, darling, pure {w}!"] },
  { id: "b21", name: "Uncle Bob", emoji: "🥸", style: "dadjoke", lines: ["Why did {w} cross the road? To steal the spotlight!", "Wanna hear a 10/10 pun about {w}?", "I'm not joking, actually {w} is pretty punny!", "Classic {w}, gets 'em every time!"] },
  { id: "b22", name: "Master Wu", emoji: "🍵", style: "zen", lines: ["Breathe in peace, breathe out {w}.", "When the cup is empty, does {w} appear?", "Walk 1000 steps, but {w} begins with one.", "Harmony flows through {w}!"] },
  { id: "b23", name: "Pippa", emoji: "🗞️", style: "gossip", lines: ["Spill the tea—word on the street is {w}!", "Did you hear who brought {w} to the party?", "Sources say 5 people saw {w}, actually wild!", "Exclusive scoop: {w} is trending!"] },
  { id: "b24", name: "DJ Nova", emoji: "🎧", style: "dj", lines: ["DROP THE BASS AND SCREAM FOR {w}!", "Are y'all ready to remix {w} tonight?!", "3, 2, 1—let's go, because {w} is a banger!", "Hands up for {w}!"] }
];

const BOT_DIFFICULTY = {
  easy:   { minMs: 8500, jitterMs: 3500, catchChance: 0.18, spotChance: 0.50, bluffChance: 0.10, stealthChance: 0.35 },
  medium: { minMs: 6500, jitterMs: 3000, catchChance: 0.32, spotChance: 0.72, bluffChance: 0.22, stealthChance: 0.68 },
  hard:   { minMs: 4800, jitterMs: 2400, catchChance: 0.48, spotChance: 0.88, bluffChance: 0.32, stealthChance: 0.90 }
};

const BLUFF_DECOY_WORDS = [
  "pineapple","tornado","chameleon","samosa","kaleidoscope","boomerang","flamingo","espresso",
  "trampoline","guacamole","labyrinth","origami","croissant","submarine","fireworks","marshmallow"
];

const STOPWORDS = new Set(["what","that","this","with","from","your","about","would","could","should","just","like","really","have","into","been","they","them","their","there","when","where","which","while","were","some","more","very","only","even","also","than","then","make","made","here","everyone","someone","something","anything","nothing","because","actually","honestly"]);

function pickKeywords(text) {
  return String(text || "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

const STEALTH_TEMPLATES = [
  "Wait {prev}, talking about {kw} actually reminds me of {w}—don't ask why lol",
  "Okay but regarding {topicKw}, my cousin swore by {w} and it ended in total chaos.",
  "I feel like {prev} is right about {kw}, though {w} makes the whole thing way funnier.",
  "Not gonna lie, if you mix {topicKw} with a random {w} at 2 AM it weirdly works.",
  "Why is nobody mentioning {w} when we're literally discussing {topicKw}?",
  "Honestly {prev}, I had that exact thought about {kw} right before I tripped over a {w}.",
  "You say that now, until someone shows up with a {w} and ruins the {topicKw} plan.",
  "Lowkey {w} is the only logical answer to this whole {topicKw} debate."
];

const TROLL_TEMPLATES = [
  "Hold up {prev}, why did you randomly slip '{kw}' in there? My finger is on Caught You 👀",
  "Nice try {prev}, nobody talks about '{kw}' that casually unless it's on their card 🚨",
  "Wait is {prev} sweating right now? That last message sounded SO rehearsed 😂",
  "Everyone act normal, {prev} is definitely trying to sneak a word past us right now.",
  "Bro {prev} really typed '{kw}' thinking we wouldn't notice 💀",
  "I'm 99% sure {prev} is bluffing just to farm -1s from us, don't fall for it!",
  "Okay {prev}, blink twice if someone forced you to mention '{kw}' in chat.",
  "Plot twist: what if {prev} already finished all their cards and is just trolling us?"
];

const CONTEXT_CHAT = [
  "Wait {prev}, do you actually stand by that take on {topicKw}? Bold choice.",
  "Okay {prev} has a point about {kw}, I hadn't thought of it like that.",
  "Hold on, how did we go from {topicKw} to {prev} talking about {kw}?!",
  "I'm siding with {prev} on this one, {kw} is undefeated.",
  "Wait {prev}, explain the {kw} part again because that sounded wild.",
  "Honestly this {topicKw} question is exposing everyone's weirdest habits today.",
  "No way {prev} actually believes that about {kw} 😂",
  "If we're still talking about {topicKw}, I need at least 3 more details from {prev}."
];

function pickUnused(pool, usedSet) {
  const avail = pool.filter((item) => !usedSet.has(item));
  const src = avail.length ? avail : pool;
  if (!avail.length) usedSet.clear();
  const chosen = src[Math.floor(Math.random() * src.length)];
  usedSet.add(chosen);
  return chosen;
}

function buildContextReply(room, actor, spec, card, isBluff, decoyWord) {
  if (!room.usedBotTpls) room.usedBotTpls = new Set();
  if (!room.usedBotLines) room.usedBotLines = new Set();

  const otherNames = room.players.filter((p) => p.id !== actor.id).map((p) => p.name);
  const lastChat = [...room.msgs].reverse().find((m) => m.pid && m.pid !== actor.id && !m.sys);
  const lastSys = room.msgs[room.msgs.length - 1];
  const prevName = lastChat ? lastChat.n.split(" ")[0] : (otherNames[0]?.split(" ")[0] || "y'all");
  const msgKws = lastChat ? pickKeywords(lastChat.txt) : [];
  const topicKws = pickKeywords(room.topic);
  const kw = msgKws[Math.floor(Math.random() * msgKws.length)] || topicKws[0] || "that";
  const topicKw = topicKws[Math.floor(Math.random() * topicKws.length)] || "this";

  const fill = (tpl, w = "") => tpl
    .replace(/\{w\}/g, w)
    .replace(/\{prev\}/g, prevName)
    .replace(/\{kw\}/g, kw)
    .replace(/\{topicKw\}/g, topicKw);

  let txt = "";
  if (isBluff) {
    const tpl = pickUnused(STEALTH_TEMPLATES, room.usedBotTpls);
    txt = fill(tpl, decoyWord);
  } else if (card) {
    const dcfg = BOT_DIFFICULTY[room.botDiff || "medium"] || BOT_DIFFICULTY.medium;
    const useStealth = Math.random() < dcfg.stealthChance;
    if (useStealth) {
      const tpl = pickUnused(STEALTH_TEMPLATES, room.usedBotTpls);
      txt = fitBotLineToMission(fill(tpl, "{w}"), card, otherNames);
    } else {
      const tpl = pickUnused(spec.lines, room.usedBotTpls);
      txt = fitBotLineToMission(tpl, card, otherNames);
    }
  } else if (lastSys && lastSys.sys && /CAUGHT!|BLUFF!|WRONG CATCH/i.test(lastSys.txt) && Math.random() < 0.75) {
    const roasts = [
      "LMAOOO that Caught You moment had me shaking 😂",
      "Bro that pause just took 5 years off my lifespan 💀",
      "Everyone pretending they weren't sweating during that 30s timer!",
      "Okay that was hilarious, back to the {topicKw} debate before I lose my mind."
    ];
    txt = fill(pickUnused(roasts, room.usedBotTpls));
  } else if (lastChat && Math.random() < 0.45) {
    txt = fill(pickUnused(TROLL_TEMPLATES, room.usedBotTpls));
  } else {
    txt = fill(pickUnused(CONTEXT_CHAT, room.usedBotTpls));
  }

  if (room.usedBotLines.has(txt)) {
    txt = `${prevName}, ${txt.charAt(0).toLowerCase() + txt.slice(1)}`;
  }
  room.usedBotLines.add(txt);
  if (room.usedBotLines.size > 120) room.usedBotLines.clear();
  return txt;
}

const ONLINE_WORDLIST_URLS = [
  "https://raw.githubusercontent.com/first20hours/google-10000-english/master/google-10000-english-no-swears.txt",
  "https://raw.githubusercontent.com/dwyl/english-words/master/words_alpha.txt"
];

function cardPoints(index) {
  return index % 2 === 1 ? 4 : 3; // 3, 4, 3, 4, 3, 4
}

function calcTargetScore(cardsCount) {
  let sum = 0;
  for (let i = 0; i < cardsCount; i++) sum += cardPoints(i);
  return sum;
}

function normalizeWord(w) {
  return String(w || "").toLowerCase().replace(/[^a-z]/g, "");
}

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[n];
}

function isWordMatch(cleanToken, secretWord) {
  const target = normalizeWord(secretWord);
  if (!target || !cleanToken) return false;
  if (cleanToken === target || cleanToken === target + "s" || cleanToken === target + "es" || cleanToken === target + "ed" || cleanToken === target + "ing") return true;
  return target.length >= 5 && Math.abs(cleanToken.length - target.length) <= 1 && levenshtein(cleanToken, target) <= 1;
}

function messageContainsWord(text, secretWord) {
  const tokens = String(text || "").toLowerCase().replace(/[^a-z0-9'\s-]/g, " ").split(/\s+/);
  return tokens.some((tok) => isWordMatch(tok.replace(/[^a-z]/g, ""), secretWord));
}

function validateCardMission(card, messages, otherNames = [], opts = {}) {
  const waitMs = opts.waitMs || 20000;
  const stealth = !!opts.stealth;
  const mission = MISSIONS.find((m) => m.id === card.mid) || MISSIONS[MISSIONS.length - 1];
  const now = Date.now();
  let newestWaitSec = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg.caught) continue;
    if (stealth && msg.txt.trim().split(/\s+/).length < 10) continue;
    if (messageContainsWord(msg.txt, card.w) && mission.check(msg.txt, card.w, otherNames)) {
      const age = now - (msg.ts || 0);
      if (age >= waitMs) return { ok: true, msgId: msg.id, msg };
      newestWaitSec = Math.max(newestWaitSec, Math.ceil((waitMs - age) / 1000));
    }
  }
  if (newestWaitSec > 0) {
    return { ok: false, waitSec: newestWaitSec, reason: `Auto-completes in ${newestWaitSec}s if uncaught!` };
  }
  const usedWord = messages.some((m) => !m.caught && messageContainsWord(m.txt, card.w));
  if (!usedWord) return { ok: false, reason: `Use "${card.w}" in chat first!` };
  return { ok: false, reason: `Mission rule not met: ${mission.label}` };
}

function fitBotLineToMission(tpl, card, otherNames = []) {
  let txt = tpl.replace("{w}", card.w);
  if (card.mid === "question" && !txt.includes("?")) txt += "?";
  else if (card.mid === "exclaim" && !txt.includes("!")) txt += "!";
  else if (card.mid === "number" && !/\d/.test(txt)) txt += " (like 3 times)";
  else if (card.mid === "connector" && !/\b(because|but|actually)\b/i.test(txt)) txt = "Actually, " + txt;
  else if (card.mid === "edge") txt = `${card.w} is honestly the best part`;
  else if (card.mid === "short6") txt = `Totally ${card.w} vibes!`;
  else if (card.mid === "long8" && txt.trim().split(/\s+/).length < 8) txt += " and everyone in the room knows it";
  else if (card.mid === "nocaps") txt = txt.toLowerCase().replace(/[\u{1F300}-\u{1FAFF}]/gu, "");
  else if (card.mid === "reply" && otherNames.length) {
    const target = otherNames[Math.floor(Math.random() * otherNames.length)].split(" ")[0];
    txt = `${target}, ${txt.charAt(0).toLowerCase() + txt.slice(1)}`;
  } else if (card.mid === "doublepunct" && (txt.match(/[!?.,;:]/g) || []).length < 2) {
    txt = txt + "... really!";
  }
  return txt;
}

function randId(len = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/ws" || url.pathname.startsWith("/api/")) {
      const id = env.GAME_HUB.idFromName("global-wordsnitch-hub");
      const stub = env.GAME_HUB.get(id);
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
};

export class GameHub {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.rooms = new Map();
    this.refilling = false;
    this.initDb();
  }

  initDb() {
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS word_ledger (
        word TEXT PRIMARY KEY,
        used_at INTEGER DEFAULT 0,
        batch INTEGER DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS idx_word_used ON word_ledger(used_at);
      CREATE TABLE IF NOT EXISTS players_auth (
        player_id TEXT PRIMARY KEY,
        pass_hash TEXT NOT NULL,
        display_name TEXT NOT NULL,
        emoji TEXT DEFAULT '😎',
        wins INTEGER DEFAULT 0,
        streak INTEGER DEFAULT 0,
        best_streak INTEGER DEFAULT 0,
        games INTEGER DEFAULT 0,
        catches INTEGER DEFAULT 0,
        created_at INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS kv_state (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS device_sessions (
        session_token TEXT PRIMARY KEY,
        player_id TEXT NOT NULL,
        device_tok TEXT DEFAULT '',
        updated_at INTEGER DEFAULT 0
      );
    `);
    const countRow = this.sql.exec("SELECT COUNT(*) as c FROM word_ledger").one();
    if (!countRow || countRow.c < 100) {
      this.ctx.storage.transactionSync(() => {
        for (const raw of STARTER_WORDS) {
          const w = normalizeWord(raw);
          if (w.length >= 4 && w.length <= 14) {
            this.sql.exec("INSERT OR IGNORE INTO word_ledger (word, used_at, batch) VALUES (?, 0, 0)", w);
          }
        }
      });
    }
    this.loadRooms();
  }

  loadRooms() {
    try {
      const row = this.sql.exec("SELECT v FROM kv_state WHERE k = 'rooms'").toArray()[0] || null;
      if (!row || !row.v) return;
      const arr = JSON.parse(row.v);
      if (!Array.isArray(arr)) return;
      const now = Date.now();
      for (const r of arr) {
        if (!r || !r.id) continue;
        if (r.phase === "ended" && r.resetAt && now > r.resetAt + 60000) continue;
        r.usedBotTpls = new Set(Array.isArray(r.usedBotTpls) ? r.usedBotTpls : []);
        r.usedBotLines = new Set(Array.isArray(r.usedBotLines) ? r.usedBotLines : []);
        this.rooms.set(r.id, r);
      }
    } catch (_) {}
  }

  saveRooms() {
    try {
      const arr = Array.from(this.rooms.values()).map((r) => ({
        ...r,
        usedBotTpls: r.usedBotTpls instanceof Set ? Array.from(r.usedBotTpls).slice(-200) : [],
        usedBotLines: r.usedBotLines instanceof Set ? Array.from(r.usedBotLines).slice(-200) : []
      }));
      this.sql.exec("INSERT OR REPLACE INTO kv_state (k, v) VALUES ('rooms', ?)", JSON.stringify(arr));
    } catch (_) {}
  }

  async hashPassword(pw) {
    const data = new TextEncoder().encode("ws_salt_v1:" + String(pw || ""));
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  getGlobalLeaderboard() {
    return this.sql.exec(
      "SELECT player_id as id, display_name as name, emoji, wins, streak, best_streak as bestStreak, catches FROM players_auth ORDER BY wins DESC, best_streak DESC, catches DESC LIMIT 20"
    ).toArray();
  }

  getWordStats() {
    const total = this.sql.exec("SELECT COUNT(*) as c FROM word_ledger").one()?.c || 0;
    const unused = this.sql.exec("SELECT COUNT(*) as c FROM word_ledger WHERE used_at = 0").one()?.c || 0;
    return { total, unused, refilling: this.refilling };
  }

  async refillWordsInBackground() {
    if (this.refilling) return;
    this.refilling = true;
    try {
      for (const url of ONLINE_WORDLIST_URLS) {
        try {
          const resp = await fetch(url);
          if (!resp.ok) continue;
          const text = await resp.text();
          const lines = text.split(/\r?\n/);
          let added = 0;
          const batchId = Date.now();
          const pool = [];
          for (let i = 0; i < lines.length; i++) {
            const w = normalizeWord(lines[i]);
            if (w.length >= 5 && w.length <= 12) pool.push(w);
          }
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          const limit = Math.min(pool.length, 10000);
          for (let i = 0; i < limit; i++) {
            this.sql.exec("INSERT OR IGNORE INTO word_ledger (word, used_at, batch) VALUES (?, 0, ?)", pool[i], batchId);
            added++;
          }
          if (added > 500) break;
        } catch (_) {}
      }
    } finally {
      this.refilling = false;
    }
  }

  drawUniqueWords(count, excludeSet = new Set()) {
    const now = Date.now();
    const picked = [];
    const unusedRows = this.sql.exec(
      "SELECT word FROM word_ledger WHERE used_at = 0 ORDER BY RANDOM() LIMIT ?",
      count + excludeSet.size + 20
    ).toArray();

    for (const row of unusedRows) {
      if (picked.length >= count) break;
      if (!excludeSet.has(row.word)) {
        picked.push(row.word);
        excludeSet.add(row.word);
      }
    }

    // Automatic background refill when running low on words
    const stats = this.getWordStats();
    if (stats.unused - picked.length < 600 && !this.refilling) {
      this.ctx.waitUntil(this.refillWordsInBackground());
    }

    // Fallback: reuse farthest-time-of-use words if offline/empty
    if (picked.length < count) {
      const needed = count - picked.length;
      const oldestRows = this.sql.exec(
        "SELECT word FROM word_ledger WHERE used_at > 0 ORDER BY used_at ASC LIMIT ?",
        needed + excludeSet.size + 20
      ).toArray();
      for (const row of oldestRows) {
        if (picked.length >= count) break;
        if (!excludeSet.has(row.word)) {
          picked.push(row.word);
          excludeSet.add(row.word);
        }
      }
    }

    for (let i = 0; i < picked.length; i++) {
      this.sql.exec("UPDATE word_ledger SET used_at = ? WHERE word = ?", now + i, picked[i]);
    }
    return picked;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return Response.json({ ok: true, words: this.getWordStats(), rooms: this.rooms.size });
    }
    if (url.pathname === "/api/lobbies") {
      return Response.json({ lobbies: this.getLobbySummaries(), words: this.getWordStats() });
    }
    if (url.pathname === "/api/leaderboard") {
      return Response.json({ leaderboard: this.getGlobalLeaderboard() });
    }
    if (url.pathname === "/ws" && request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      const pid = "p_" + randId(8);
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ pid, roomId: null, name: "Player" });
      this.send(server, { t: "hi", pid, lobbies: this.getLobbySummaries(), words: this.getWordStats() });
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response("Not Found", { status: 404 });
  }

  send(ws, obj) {
    try { ws.send(JSON.stringify(obj)); } catch (_) {}
  }

  getSocketByPid(pid) {
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && att.pid === pid) return ws;
    }
    return null;
  }

  broadcastRoom(room, obj, excludePid = null) {
    const payload = JSON.stringify(obj);
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && att.roomId === room.id && att.pid !== excludePid) {
        try { ws.send(payload); } catch (_) {}
      }
    }
  }

  broadcastLobbies() {
    const payload = JSON.stringify({ t: "lob", l: this.getLobbySummaries(), w: this.getWordStats() });
    for (const ws of this.ctx.getWebSockets()) {
      const att = ws.deserializeAttachment();
      if (att && !att.roomId) {
        try { ws.send(payload); } catch (_) {}
      }
    }
  }

  getLobbySummaries() {
    const list = [];
    for (const r of this.rooms.values()) {
      if (r.phase === "ended" && Date.now() > r.resetAt) continue;
      list.push({
        id: r.id,
        name: r.name,
        host: r.hostName,
        phase: r.phase,
        count: r.players.length,
        max: r.maxPlayers,
        cards: r.cardsPerPlayer,
        target: r.targetScore,
        topic: r.topic,
        botDiff: r.botDiff || "medium",
        players: r.players.map((p) => ({
          n: p.botTakeover && p.takeoverBot ? `${p.name} (${p.takeoverBot.name})` : p.name,
          e: p.botTakeover && p.takeoverBot ? p.takeoverBot.emoji : p.emoji,
          bot: !!(p.bot || p.botTakeover),
          host: p.id === r.hostId
        }))
      });
    }
    return list;
  }

  publicRoomView(room, viewerPid) {
    const viewer = room.players.find((p) => p.id === viewerPid);
    return {
      id: room.id,
      name: room.name,
      hostId: room.hostId,
      phase: room.phase,
      topic: room.topic,
      maxPlayers: room.maxPlayers,
      cardsPerPlayer: room.cardsPerPlayer,
      targetScore: room.targetScore,
      botCount: room.botCount,
      botDiff: room.botDiff || "medium",
      themePack: room.themePack || "classic",
      modifier: room.modifier || "normal",
      doubleAgent: !!room.doubleAgent,
      countdownEnds: room.countdownEnds || 0,
      countdownMs: room.phase === "countdown" && room.countdownEnds ? Math.max(0, room.countdownEnds - Date.now()) : 0,
      resetAt: room.resetAt || 0,
      endReason: room.endReason || "",
      pause: room.pause,
      pending: viewerPid === room.hostId ? room.pendingJoins : [],
      players: room.players.map((p) => ({
        id: p.id,
        n: p.botTakeover && p.takeoverBot ? `${p.name} (${p.takeoverBot.name} 🤖)` : p.name,
        e: p.botTakeover && p.takeoverBot ? p.takeoverBot.emoji : p.emoji,
        bot: !!(p.bot || p.botTakeover),
        takeover: !!p.botTakeover,
        s: p.score,
        wins: p.wins || 0,
        streak: p.streak || 0,
        done: p.cards.filter((c) => c.st === "done").length,
        left: p.cards.filter((c) => c.st === "active").length,
        catches: p.catches,
        stealthStreak: p.stealthStreak || 0,
        frozenUntil: p.frozenUntil || 0,
        noQCurse: !!p.noQCurse,
        cards: room.phase === "ended" ? p.cards : undefined
      })),
      suddenDeath: !!room.suddenDeath,
      myPerk: viewer ? { id: viewer.perk, used: !!viewer.perkUsed, shield: !!viewer.shieldActive, dbl: !!viewer.doubleActive } : null,
      myIntel: viewer?.agentIntel || null,
      myCards: viewer ? viewer.cards : [],
      msgs: room.msgs,
      words: this.getWordStats()
    };
  }

  dealCardsForPlayer(room) {
    const usedInRoom = new Set();
    for (const p of room.players) {
      for (const c of p.cards) usedInRoom.add(c.w);
    }
    const words = [];
    const customPool = Array.isArray(room.customWords) ? [...room.customWords].sort(() => Math.random() - 0.5) : [];
    for (const cw of customPool) {
      if (words.length >= room.cardsPerPlayer) break;
      if (!usedInRoom.has(cw)) { usedInRoom.add(cw); words.push(cw); }
    }
    const packList = THEME_PACKS[room.themePack || "classic"] || [];
    if (words.length < room.cardsPerPlayer && packList.length) {
      const shuffled = [...packList].sort(() => Math.random() - 0.5);
      for (const pw of shuffled) {
        if (words.length >= room.cardsPerPlayer) break;
        if (!usedInRoom.has(pw)) { usedInRoom.add(pw); words.push(pw); }
      }
    }
    if (words.length < room.cardsPerPlayer) {
      const extra = this.drawUniqueWords(room.cardsPerPlayer - words.length, usedInRoom);
      words.push(...extra);
    }
    return words.map((w, idx) => {
      const m = MISSIONS[Math.floor(Math.random() * MISSIONS.length)];
      return {
        id: "c" + idx + "_" + randId(3),
        w,
        pts: cardPoints(idx),
        mid: m.id,
        ml: m.label,
        st: "active"
      };
    });
  }

  scheduleNextAlarm() {
    let soonest = Infinity;
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (room.phase === "countdown" && room.countdownEnds) soonest = Math.min(soonest, room.countdownEnds);
      if (room.phase === "playing") {
        if (room.pause) {
          if (room.pause.botPickAt) soonest = Math.min(soonest, room.pause.botPickAt);
          if (room.pause.endsAt) soonest = Math.min(soonest, room.pause.endsAt);
        } else {
          if (room.nextBotAt) soonest = Math.min(soonest, room.nextBotAt);
          for (const m of room.msgs) {
            const wms = room.modifier === "blitz" ? 10100 : 20100;
            if (m.pid && !m.caught && !m.autoChecked && m.ts + wms > now) {
              soonest = Math.min(soonest, m.ts + wms);
            }
          }
        }
      }
      if (room.phase === "ended" && room.resetAt) soonest = Math.min(soonest, room.resetAt);
    }
    if (soonest < Infinity) {
      this.ctx.storage.setAlarm(Math.max(now + 250, soonest));
    }
  }

  async alarm() {
    try {
      await this._handleAlarm();
    } finally {
      this.saveRooms();
    }
  }

  async _handleAlarm() {
    const now = Date.now();
    for (const room of this.rooms.values()) {
      if (room.phase === "countdown" && now >= room.countdownEnds) {
        const dcfg = BOT_DIFFICULTY[room.botDiff || "medium"] || BOT_DIFFICULTY.medium;
        room.phase = "playing";
        room.nextBotAt = now + dcfg.minMs + Math.floor(Math.random() * dcfg.jitterMs);
        this.broadcastRoom(room, { t: "go", ts: now });
        this.broadcastLobbies();
      }

      if (room.phase === "playing" && room.pause) {
        if (room.pause.botPickAt && now >= room.pause.botPickAt) {
          this.resolvePauseCatch(room, room.pause.botGuess || "", false);
        } else if (now >= room.pause.endsAt) {
          this.resolvePauseCatch(room, "", true);
        }
      }

      if (room.phase === "playing" && !room.pause) {
        this.autoClaimExpiredMissions(room, now);
      }
      if (room.phase === "playing" && !room.pause && room.nextBotAt && now >= room.nextBotAt) {
        const dcfg = BOT_DIFFICULTY[room.botDiff || "medium"] || BOT_DIFFICULTY.medium;
        const humanClose = room.players.some((p) => !p.bot && !p.botTakeover && (room.targetScore - p.score) <= 4);
        const speedMult = humanClose ? 0.8 : 1;
        this.runBotTurn(room, humanClose);
        room.nextBotAt = now + Math.round((dcfg.minMs + Math.random() * dcfg.jitterMs) * speedMult);
      }

      if (room.phase === "ended" && room.resetAt && now >= room.resetAt) {
        this.broadcastRoom(room, { t: "home" });
        for (const ws of this.ctx.getWebSockets()) {
          const att = ws.deserializeAttachment();
          if (att && att.roomId === room.id) {
            att.roomId = null;
            ws.serializeAttachment(att);
          }
        }
        this.rooms.delete(room.id);
        this.broadcastLobbies();
      }
    }
    this.scheduleNextAlarm();
  }

  autoClaimExpiredMissions(room, now = Date.now()) {
    const waitMs = room.modifier === "blitz" ? 10000 : 20000;
    const stealth = room.modifier === "stealth";
    for (const player of room.players) {
      if (room.phase !== "playing") break;
      if (player.bot || player.botTakeover) continue;
      const pMsgs = room.msgs.filter((m) => m.pid === player.id);
      const otherNames = room.players.filter((p) => p.id !== player.id).map((p) => p.name);
      let changed = false;
      for (const card of player.cards) {
        if (card.st !== "active") continue;
        const check = validateCardMission(card, pMsgs, otherNames, { waitMs, stealth });
        if (check.ok) {
          const mult = player.doubleActive ? 2 : 1;
          if (player.doubleActive) player.doubleActive = false;
          player.stealthStreak = (player.stealthStreak || 0) + 1;
          const streakBonus = player.stealthStreak >= 2 ? 1 : 0;
          const earned = (card.pts * mult) + streakBonus;
          card.st = "done";
          if (check.msg) card.sneakMsg = { n: player.name, txt: check.msg.txt, w: card.w };
          player.score += earned;
          changed = true;
          this.broadcastRoom(room, {
            t: "clm",
            pid: player.id,
            n: player.name,
            pts: earned,
            streak: player.stealthStreak,
            s: player.score,
            left: player.cards.filter((c) => c.st === "active").length
          });
          this.checkGameEnd(room);
          if (room.phase !== "playing") break;
        }
      }
      if (changed) {
        const pws = this.getSocketByPid(player.id);
        if (pws) this.send(pws, { t: "cards", c: player.cards, perk: { id: player.perk, used: player.perkUsed, shield: player.shieldActive, dbl: player.doubleActive } });
      }
    }
    for (const m of room.msgs) {
      if (m.pid && !m.autoChecked && now - m.ts >= waitMs) m.autoChecked = true;
    }
  }

  runBotTurn(room, humanClose = false) {
    // Bots AND human players currently under botTakeover participate
    const botActors = room.players.filter((p) => p.bot || p.botTakeover);
    if (!botActors.length) return;
    const actor = botActors[Math.floor(Math.random() * botActors.length)];
    const activeCards = actor.cards.filter((c) => c.st === "active");
    const displayName = actor.botTakeover && actor.takeoverBot ? `${actor.name} (${actor.takeoverBot.name})` : actor.name;
    const displayEmoji = actor.botTakeover && actor.takeoverBot ? actor.takeoverBot.emoji : actor.emoji;
    const specName = actor.botTakeover && actor.takeoverBot ? actor.takeoverBot.name : actor.name;

    const now = Date.now();
    // Bots also catch! Scan recent uncaught messages from others within the 40s window
    const recentMsgs = room.msgs.filter((m) => m.pid && m.pid !== actor.id && !m.caught && !m.catchUsed && (now - m.ts) >= 2000 && (now - m.ts) <= 18000);
    const dcfg = BOT_DIFFICULTY[room.botDiff || "medium"] || BOT_DIFFICULTY.medium;
    if (recentMsgs.length && Math.random() < dcfg.catchChance) {
      let bestTarget = null;
      let spottedWord = null;
      for (const m of recentMsgs) {
        const author = room.players.find((p) => p.id === m.pid);
        const hit = author?.cards.find((c) => c.st === "active" && messageContainsWord(m.txt, c.w));
        if (hit) { bestTarget = m; spottedWord = hit.w; break; }
      }
      const effSpot = Math.min(0.95, dcfg.spotChance + (humanClose ? 0.12 : 0));
      if ((bestTarget && Math.random() < effSpot) || (!bestTarget && Math.random() < 0.14)) {
        const targetMsg = bestTarget || recentMsgs[Math.floor(Math.random() * recentMsgs.length)];
        const tokens = String(targetMsg.txt || "").split(/\s+/).filter(Boolean);
        const randomTok = tokens.length ? tokens[Math.floor(Math.random() * tokens.length)] : "guess";
        const guess = spottedWord && Math.random() < 0.85 ? spottedWord : randomTok;
        targetMsg.catchUsed = true;
        this.broadcastRoom(room, { t: "m_used", mid: targetMsg.id });
        room.pause = {
          by: actor.id,
          byName: displayName,
          mid: targetMsg.id,
          targetPid: targetMsg.pid,
          targetName: targetMsg.n,
          txt: targetMsg.txt,
          endsAt: now + 20000,
          botPickAt: now + 2400,
          botGuess: guess
        };
        this.broadcastRoom(room, { t: "pause", pause: room.pause });
        return;
      }
    }

    const otherNames = room.players.filter((p) => p.id !== actor.id).map((p) => p.name);
    if (activeCards.length && Math.random() < 0.45) {
      const actorMsgs = room.msgs.filter((m) => m.pid === actor.id);
      for (const card of activeCards) {
        const res = validateCardMission(card, actorMsgs, otherNames);
        if (res.ok) {
          card.st = "done";
          actor.score += card.pts;
          this.broadcastRoom(room, {
            t: "clm",
            pid: actor.id,
            n: displayName,
            pts: card.pts,
            s: actor.score,
            left: actor.cards.filter((c) => c.st === "active").length
          });
          this.checkGameEnd(room);
          return;
        }
      }
    }

    const spec = BOTS_24.find((b) => b.name === specName) || BOTS_24[Math.floor(Math.random() * BOTS_24.length)];
    const myWords = new Set(actor.cards.map((c) => c.w));
    const isBluff = Math.random() < dcfg.bluffChance;
    const decoys = BLUFF_DECOY_WORDS.filter((w) => !myWords.has(w));
    const decoyWord = decoys[Math.floor(Math.random() * decoys.length)] || "pineapple";
    const card = (!isBluff && activeCards.length && Math.random() < 0.62)
      ? activeCards[Math.floor(Math.random() * activeCards.length)]
      : null;
    const txt = buildContextReply(room, actor, spec, card, isBluff, decoyWord);

    const lastHumanOrBot = [...room.msgs].reverse().find((m) => m.pid && m.pid !== actor.id && !m.sys);
    const replyTo = (lastHumanOrBot && Math.random() < 0.30) ? { n: lastHumanOrBot.n, txt: lastHumanOrBot.txt.slice(0, 55) } : null;
    const msg = { id: "m" + randId(6), pid: actor.id, n: displayName, e: displayEmoji, txt, replyTo, ts: Date.now(), caught: false };
    room.msgs.push(msg);
    if (room.msgs.length > 1000) room.msgs.shift();
    this.broadcastRoom(room, { t: "m", m: msg });
  }

  resolvePauseCatch(room, rawWord, timedOut = false) {
    if (!room.pause) return;
    const pause = room.pause;
    const tapped = normalizeWord(rawWord);
    const presser = room.players.find((p) => p.id === pause.by);
    const author = room.players.find((p) => p.id === pause.targetPid);
    const targetMsg = room.msgs.find((m) => m.id === pause.mid);

    let matchedCard = null;
    if (!timedOut && author && tapped) {
      matchedCard = author.cards.find((c) => c.st === "active" && isWordMatch(tapped, c.w));
    }

    let result;
    if (matchedCard && presser) {
      matchedCard.st = "caught";
      if (author) author.stealthStreak = 0;
      presser.falseCatches = 0;
      if (targetMsg) targetMsg.caught = true;
      presser.score += matchedCard.pts;
      presser.catches += 1;
      if (targetMsg?.ts) {
        const reactMs = Math.max(500, Date.now() - targetMsg.ts);
        presser.fastestCatchMs = presser.fastestCatchMs ? Math.min(presser.fastestCatchMs, reactMs) : reactMs;
      }
      result = {
        ok: true,
        by: presser.id,
        byName: pause.byName || presser.name,
        targetName: author.name,
        word: matchedCard.w,
        pts: matchedCard.pts,
        sound: "success"
      };
      const authorWs = this.getSocketByPid(author.id);
      if (authorWs) this.send(authorWs, { t: "cards", c: author.cards });
    } else {
      if (presser) {
        presser.score -= 1;
        presser.falseCatches = (presser.falseCatches || 0) + 1;
        if (presser.falseCatches >= 2) {
          presser.frozenUntil = Date.now() + 10000;
        }
      }
      if (author) { author.score += 1; author.bluffs = (author.bluffs || 0) + 1; }
      result = {
        ok: false,
        by: pause.by,
        byName: pause.byName || presser?.name || "Player",
        targetName: author?.name || "Player",
        word: tapped || "?",
        reason: timedOut
          ? `Time ran out! ${pause.byName || "Presser"} -1 pt, ${author?.name || "Author"} +1 bluff pt!`
          : `Bluff! "${rawWord}" wasn't a secret word — ${pause.byName || "Presser"} -1 pt, ${author?.name || "Author"} +1 pt!`,
        sound: "fail"
      };
    }

    room.pause = null;
    room.nextBotAt = Date.now() + 3000;
    this.broadcastRoom(room, {
      t: "cres",
      r: result,
      ps: room.players.map((p) => ({
        id: p.id, s: p.score, catches: p.catches,
        frozenUntil: p.frozenUntil || 0,
        left: p.cards.filter((c) => c.st === "active").length,
        done: p.cards.filter((c) => c.st === "done").length
      }))
    });
    if (result && !result.ok && presser && presser.frozenUntil > Date.now()) {
      this.broadcastRoom(room, { t: "sys", msg: `🧊 ${presser.name} pressed Caught You falsely repeatedly — frozen for 10s!` });
    }
    this.checkGameEnd(room);
    this.scheduleNextAlarm();
  }

  checkGameEnd(room) {
    if (room.phase !== "playing") return;
    const leaders = [...room.players].sort((a, b) => b.score - a.score);
    const topScore = leaders[0]?.score ?? 0;
    const tiedTop = leaders.filter((p) => p.score === topScore);
    const winner = room.players.find((p) => p.score >= room.targetScore);
    const anyCardsLeft = room.players.some((p) => p.cards.some((c) => c.st === "active"));

    if (winner && tiedTop.length === 1) {
      this.endGame(room, `${winner.name} reached ${room.targetScore} points!`);
    } else if (!anyCardsLeft) {
      if (tiedTop.length > 1 && !room.suddenDeath) {
        room.suddenDeath = true;
        const exclude = new Set();
        room.players.forEach((p) => p.cards.forEach((c) => exclude.add(c.w)));
        const bonusWords = this.drawUniqueWords(tiedTop.length, exclude);
        tiedTop.forEach((p, idx) => {
          const w = bonusWords[idx] || "encore";
          p.cards.push({ id: "sd_" + randId(4), w, pts: 5, mid: "natural", ml: "Sudden Death: Blend it naturally in chat!", st: "active" });
          if (!p.bot && !p.botTakeover) {
            const pws = this.getSocketByPid(p.id);
            if (pws) this.send(pws, { t: "cards", c: p.cards });
          }
        });
        this.broadcastRoom(room, { t: "sys", msg: `⚡ SUDDEN DEATH TIEBREAKER! ${tiedTop.map((p) => p.name).join(" & ")} get 1 bonus 5-pt card!` });
        return;
      }
      this.endGame(room, room.suddenDeath ? "Sudden Death Tiebreaker complete!" : "All players' cards have been exhausted!");
    }
  }

  endGame(room, reason) {
    room.phase = "ended";
    room.pause = null;
    room.endReason = reason;
    room.resetAt = Date.now() + 15000;
    const ranked = [...room.players]
      .sort((a, b) => b.score - a.score || b.catches - a.catches)
      .map((p, i) => ({
        rank: i + 1,
        id: p.id,
        n: p.name,
        e: p.emoji,
        bot: !!p.bot,
        s: p.score,
        catches: p.catches,
        bluffs: p.bluffs || 0,
        fastestCatchMs: p.fastestCatchMs || 0,
        caughtCount: p.cards.filter((c) => c.st === "caught").length,
        done: p.cards.filter((c) => c.st === "done").length,
        cards: p.cards
      }));
    const bluffer = [...ranked].sort((a, b) => b.bluffs - a.bluffs)[0];
    const snitch = [...ranked].filter((x) => x.fastestCatchMs > 0).sort((a, b) => a.fastestCatchMs - b.fastestCatchMs)[0];
    const ghost = [...ranked].filter((x) => x.done > 0 && x.caughtCount === 0).sort((a, b) => b.done - a.done)[0];
    const awards = [];
    if (bluffer && bluffer.bluffs > 0) awards.push({ icon: "🎭", title: "Master Bluffer", name: bluffer.n, detail: `${bluffer.bluffs} decoy baits` });
    if (snitch) awards.push({ icon: "⚡", title: "Sharpest Snitch", name: snitch.n, detail: `${(snitch.fastestCatchMs / 1000).toFixed(1)}s catch` });
    if (ghost) awards.push({ icon: "👻", title: "Ghost", name: ghost.n, detail: `${ghost.done} missions, 0 caught` });
    for (const r of ranked) {
      const p = room.players.find((x) => x.id === r.id);
      if (p && p.authId) {
        const topScore = ranked.length ? ranked[0].s : 0;
        const won = topScore > 0 && r.rank === 1 && r.s > 0;
        const row = this.sql.exec("SELECT wins, streak, best_streak, games, catches FROM players_auth WHERE player_id = ?", p.authId).toArray()[0] || null;
        if (row) {
          const nw = row.wins + (won ? 1 : 0);
          const ns = won ? row.streak + 1 : 0;
          const nbs = Math.max(row.best_streak, ns);
          const ng = row.games + 1;
          const nc = row.catches + (p.catches || 0);
          this.sql.exec(
            "UPDATE players_auth SET wins = ?, streak = ?, best_streak = ?, games = ?, catches = ? WHERE player_id = ?",
            nw, ns, nbs, ng, nc, p.authId
          );
          p.wins = nw;
          p.streak = ns;
          const pws = this.getSocketByPid(p.id);
          if (pws) this.send(pws, { t: "stats", user: { id: p.authId, wins: nw, streak: ns, bestStreak: nbs, games: ng, catches: nc } });
        }
      }
    }
    const sneakiest = [];
    for (const p of room.players) {
      for (const c of p.cards) {
        if (c.st === "done" && c.sneakMsg) sneakiest.push(c.sneakMsg);
      }
    }
    this.broadcastRoom(room, { t: "end", reason, ranked, awards, sneakiest: sneakiest.slice(0, 3), resetAt: room.resetAt });
    this.broadcastLobbies();
    this.scheduleNextAlarm();
  }

  async webSocketMessage(ws, raw) {
    try {
      await this._handleWsMessage(ws, raw);
    } catch (err) {
      this.send(ws, { t: "err", msg: err?.message || "Server error processing request." });
    } finally {
      this.saveRooms();
    }
  }

  async _handleWsMessage(ws, raw) {
    let data;
    try { data = JSON.parse(raw); } catch (_) { return; }
    const att = ws.deserializeAttachment() || {};
    const pid = att.pid;

    if (data.t === "auth") {
      if (data.act === "logout") {
        if (data.sessionToken) {
          this.sql.exec("DELETE FROM device_sessions WHERE session_token = ?", String(data.sessionToken));
        }
        att.authId = null;
        att.deviceTok = null;
        ws.serializeAttachment(att);
        return this.send(ws, { t: "auth_ok", user: null });
      }
      if (data.act === "update") {
        if (!att.authId) return this.send(ws, { t: "err", msg: "Log in first to modify your account." });
        const existing = this.sql.exec("SELECT * FROM players_auth WHERE player_id = ?", att.authId).toArray()[0] || null;
        if (!existing) return this.send(ws, { t: "err", msg: "Account not found." });
        const dname = String(data.name || existing.display_name).slice(0, 18).trim() || existing.display_name;
        const emoji = String(data.e || existing.emoji).slice(0, 4);
        let newHash = existing.pass_hash;
        if (data.newPw) {
          if (String(data.newPw).length < 4) return this.send(ws, { t: "err", msg: "New password must be at least 4 characters." });
          const curHash = await this.hashPassword(String(data.pw || ""));
          if (curHash !== existing.pass_hash) return this.send(ws, { t: "err", msg: "Current password is incorrect." });
          newHash = await this.hashPassword(String(data.newPw));
        }
        this.sql.exec("UPDATE players_auth SET display_name = ?, emoji = ?, pass_hash = ? WHERE player_id = ?", dname, emoji, newHash, att.authId);
        att.name = dname;
        ws.serializeAttachment(att);
        for (const r of this.rooms.values()) {
          const p = r.players.find((x) => x.authId === att.authId);
          if (p) { p.name = dname; p.emoji = emoji; }
        }
        return this.send(ws, {
          t: "auth_ok",
          updated: true,
          user: { id: existing.player_id, name: dname, emoji, wins: existing.wins, streak: existing.streak, bestStreak: existing.best_streak, games: existing.games, catches: existing.catches }
        });
      }
      if (data.act === "delete") {
        if (!att.authId) return this.send(ws, { t: "err", msg: "Log in first to delete your account." });
        const existing = this.sql.exec("SELECT * FROM players_auth WHERE player_id = ?", att.authId).toArray()[0] || null;
        if (!existing) return this.send(ws, { t: "err", msg: "Account not found." });
        const curHash = await this.hashPassword(String(data.pw || ""));
        if (curHash !== existing.pass_hash) return this.send(ws, { t: "err", msg: "Password is incorrect." });
        this.sql.exec("DELETE FROM device_sessions WHERE player_id = ?", att.authId);
        this.sql.exec("DELETE FROM players_auth WHERE player_id = ?", att.authId);
        att.authId = null;
        att.deviceTok = null;
        ws.serializeAttachment(att);
        return this.send(ws, { t: "auth_ok", user: null, deleted: true });
      }
      const playerId = String(data.id || "").trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 24);
      const deviceTok = String(data.deviceTok || "").slice(0, 64);
      const isResume = data.act === "resume";
      let existing = null;
      let sessionToken = String(data.sessionToken || "").slice(0, 64);

      if (isResume) {
        if (!playerId || !sessionToken) return this.send(ws, { t: "auth_session_expired" });
        const sess = this.sql.exec("SELECT * FROM device_sessions WHERE session_token = ? AND player_id = ?", sessionToken, playerId).toArray()[0] || null;
        if (!sess) return this.send(ws, { t: "auth_session_expired" });
        existing = this.sql.exec("SELECT * FROM players_auth WHERE player_id = ?", playerId).toArray()[0] || null;
        if (!existing) {
          this.sql.exec("DELETE FROM device_sessions WHERE session_token = ?", sessionToken);
          return this.send(ws, { t: "auth_session_expired" });
        }
        this.sql.exec("UPDATE device_sessions SET device_tok = ?, updated_at = ? WHERE session_token = ?", deviceTok, Date.now(), sessionToken);
      } else {
        const pw = String(data.pw || "");
        if (playerId.length < 3 || pw.length < 4) {
          return this.send(ws, { t: "err", msg: "Player ID (min 3 chars) and password (min 4 chars) required." });
        }
        const passHash = await this.hashPassword(pw);
        existing = this.sql.exec("SELECT * FROM players_auth WHERE player_id = ?", playerId).toArray()[0] || null;
        if (data.act === "register") {
          if (existing) return this.send(ws, { t: "err", msg: "Player ID already exists. Please log in." });
          const dname = String(data.name || playerId).slice(0, 18).trim() || playerId;
          const emoji = String(data.e || "😎").slice(0, 4);
          this.sql.exec(
            "INSERT INTO players_auth (player_id, pass_hash, display_name, emoji, wins, streak, best_streak, games, catches, created_at) VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, ?)",
            playerId, passHash, dname, emoji, Date.now()
          );
          sessionToken = crypto.randomUUID().replace(/-/g, "") + randId(8);
          this.sql.exec("INSERT INTO device_sessions (session_token, player_id, device_tok, updated_at) VALUES (?, ?, ?, ?)", sessionToken, playerId, deviceTok, Date.now());
          att.authId = playerId;
          att.deviceTok = deviceTok;
          att.name = dname;
          ws.serializeAttachment(att);
          return this.send(ws, { t: "auth_ok", sessionToken, user: { id: playerId, name: dname, emoji, wins: 0, streak: 0, bestStreak: 0, games: 0, catches: 0 } });
        }
        if (!existing || existing.pass_hash !== passHash) {
          return this.send(ws, { t: "err", msg: "Invalid Player ID or password." });
        }
      }

      let resumeRoom = null;
      let oldPidToTransfer = null;
      for (const otherWs of this.ctx.getWebSockets()) {
        if (otherWs === ws) continue;
        const oAtt = otherWs.deserializeAttachment();
        if (oAtt && oAtt.authId === playerId) {
          const oRoom = oAtt.roomId ? this.rooms.get(oAtt.roomId) : null;
          const sameDevice = !!(deviceTok && oAtt.deviceTok && oAtt.deviceTok === deviceTok);
          if (!data.forceSwitch && !sameDevice) {
            return this.send(ws, {
              t: "auth_switch_prompt",
              id: playerId,
              fromResume: isResume,
              inGame: !!(oRoom && oRoom.phase !== "ended"),
              roomName: oRoom ? oRoom.name : null
            });
          }
          if (oRoom && oRoom.phase !== "ended") {
            resumeRoom = oRoom;
            oldPidToTransfer = oAtt.pid;
          }
          oAtt.authId = null;
          oAtt.roomId = null;
          otherWs.serializeAttachment(oAtt);
          this.send(otherWs, { t: "switched_away", msg: "You switched to another device." });
        }
      }

      // Also check if this authId has a botTakeover seat in an ongoing room
      if (!resumeRoom) {
        for (const r of this.rooms.values()) {
          if (r.phase === "ended") continue;
          const seat = r.players.find((p) => !p.bot && p.authId === playerId && p.botTakeover);
          if (seat) {
            resumeRoom = r;
            oldPidToTransfer = seat.id;
            break;
          }
        }
      }

      att.authId = playerId;
      att.name = existing.display_name;
      if (resumeRoom) {
        const seat = resumeRoom.players.find((p) => !p.bot && (p.id === oldPidToTransfer || p.authId === playerId));
        if (seat) {
          const prevId = seat.id;
          seat.id = pid;
          seat.botTakeover = false;
          seat.takeoverBot = null;
          if (resumeRoom.hostId === prevId) resumeRoom.hostId = pid;
          if (resumeRoom.pause) {
            if (resumeRoom.pause.by === prevId) resumeRoom.pause.by = pid;
            if (resumeRoom.pause.targetPid === prevId) resumeRoom.pause.targetPid = pid;
          }
          for (const m of resumeRoom.msgs) {
            if (m.pid === prevId) m.pid = pid;
          }
          att.roomId = resumeRoom.id;
        }
      }
      if (!isResume) {
        sessionToken = crypto.randomUUID().replace(/-/g, "") + randId(8);
        this.sql.exec("INSERT INTO device_sessions (session_token, player_id, device_tok, updated_at) VALUES (?, ?, ?, ?)", sessionToken, playerId, deviceTok, Date.now());
      }
      att.deviceTok = deviceTok;
      ws.serializeAttachment(att);
      this.send(ws, {
        t: "auth_ok",
        sessionToken,
        silent: isResume,
        user: {
          id: existing.player_id,
          name: existing.display_name,
          emoji: existing.emoji,
          wins: existing.wins,
          streak: existing.streak,
          bestStreak: existing.best_streak,
          games: existing.games,
          catches: existing.catches
        }
      });
      if (resumeRoom && att.roomId === resumeRoom.id) {
        this.send(ws, { t: "room", r: this.publicRoomView(resumeRoom, pid) });
        if (resumeRoom.pause) this.send(ws, { t: "pause", pause: resumeRoom.pause });
        this.broadcastRoom(resumeRoom, { t: "sys", msg: `📱 ${existing.display_name} switched devices and continued!` }, pid);
        this.broadcastRoom(resumeRoom, { t: "sync", r: this.publicRoomView(resumeRoom, resumeRoom.hostId) }, pid);
      }
      return;
    }

    if (data.t === "lb") {
      this.send(ws, { t: "lb", rows: this.getGlobalLeaderboard() });
      return;
    }

    if (data.t === "list") {
      this.send(ws, { t: "lob", l: this.getLobbySummaries(), w: this.getWordStats() });
      return;
    }

    if (data.t === "create") {
      const name = String(data.n || "Player").slice(0, 18).trim() || "Player";
      const token = String(data.tok || pid);
      const roomId = randId(5);
      const maxPlayers = Math.max(2, Math.min(16, Number(data.max) || 16));
      const cardsPerPlayer = Math.max(3, Math.min(6, Number(data.cards) || 3));
      const botCount = Math.max(0, Math.min(maxPlayers - 1, Number(data.bots) || 3));
      const botDiff = ["easy", "medium", "hard"].includes(data.diff) ? data.diff : "medium";
      const themePack = THEME_PACKS[data.theme] ? data.theme : "classic";
      const modifier = ["normal", "blitz", "stealth"].includes(data.mod) ? data.mod : "normal";
      const doubleAgent = !!data.da;
      const customWords = String(data.cw || "").split(",").map((x) => normalizeWord(x)).filter((x) => x.length >= 3 && x.length <= 16).slice(0, 25);
      const topic = String(data.topic || "").trim() || CHAT_TOPICS[Math.floor(Math.random() * CHAT_TOPICS.length)];
      const room = {
        id: roomId,
        name: String(data.rn || `${name}'s Room`).slice(0, 26),
        hostId: pid,
        hostName: name,
        phase: "lobby",
        maxPlayers,
        cardsPerPlayer,
        targetScore: calcTargetScore(cardsPerPlayer),
        botCount,
        botDiff,
        themePack,
        modifier,
        doubleAgent,
        customWords,
        topic,
        players: [(() => {
          const authRow = att.authId ? (this.sql.exec("SELECT wins, streak FROM players_auth WHERE player_id = ?", att.authId).toArray()[0] || null) : null;
          return { id: pid, authId: att.authId || null, wins: authRow?.wins || 0, streak: authRow?.streak || 0, token, name, emoji: data.e || "😎", bot: false, botTakeover: false, takeoverBot: null, score: 0, catches: 0, cards: [] };
        })()],
        pendingJoins: [],
        msgs: [],
        pause: null,
        countdownEnds: 0,
        nextBotAt: 0,
        resetAt: 0
      };
      this.syncBots(room);
      this.rooms.set(roomId, room);
      att.roomId = roomId;
      att.name = name;
      ws.serializeAttachment(att);
      this.send(ws, { t: "room", r: this.publicRoomView(room, pid) });
      this.broadcastLobbies();
      return;
    }

    if (data.t === "join") {
      const room = this.rooms.get(String(data.id || "").toUpperCase());
      if (!room) return this.send(ws, { t: "err", msg: "Lobby not found." });
      const name = String(data.n || "Player").slice(0, 18).trim() || "Player";
      const emoji = data.e || "🦊";
      const token = String(data.tok || pid);

      // Prevent same Player ID from joining from multiple devices
      if (att.authId) {
        const dupActive = room.players.find((p) => !p.bot && !p.botTakeover && p.authId === att.authId);
        if (dupActive) {
          return this.send(ws, { t: "err", msg: "This Player ID is already in this game from another device." });
        }
        if (room.pendingJoins.some((j) => j.authId && j.authId === att.authId)) {
          return this.send(ws, { t: "err", msg: "This Player ID already has a pending join request." });
        }
      }

      // Check if this is a returning player whose seat is currently held by a takeover bot!
      const returning = room.players.find((p) => !p.bot && p.botTakeover && ((att.authId && p.authId === att.authId) || p.token === token || p.name.toLowerCase() === name.toLowerCase()));
      if (returning && (room.phase === "playing" || room.phase === "countdown")) {
        const oldBotName = returning.takeoverBot?.name || "Bot";
        returning.id = pid;
        returning.botTakeover = false;
        returning.takeoverBot = null;
        att.roomId = room.id;
        att.name = returning.name;
        ws.serializeAttachment(att);
        this.send(ws, { t: "room", r: this.publicRoomView(room, pid) });
        this.broadcastRoom(room, { t: "sys", msg: `🔄 ${returning.name} rejoined and took back control from ${oldBotName}!` }, pid);
        this.broadcastRoom(room, { t: "sync", r: this.publicRoomView(room, room.hostId) }, pid);
        return;
      }

      if (room.players.length >= room.maxPlayers) {
        const botIdx = room.players.findIndex((p) => p.bot);
        if (botIdx >= 0 && room.phase === "lobby") {
          room.players.splice(botIdx, 1);
          room.botCount = Math.max(0, room.botCount - 1);
        } else {
          return this.send(ws, { t: "err", msg: "Room is full (max 16)." });
        }
      }

      if (room.phase === "lobby") {
        const authRow = att.authId ? (this.sql.exec("SELECT wins, streak FROM players_auth WHERE player_id = ?", att.authId).toArray()[0] || null) : null;
        room.players.push({ id: pid, authId: att.authId || null, wins: authRow?.wins || 0, streak: authRow?.streak || 0, token, name, emoji, bot: false, botTakeover: false, takeoverBot: null, score: 0, catches: 0, cards: [] });
        att.roomId = room.id;
        att.name = name;
        ws.serializeAttachment(att);
        this.send(ws, { t: "room", r: this.publicRoomView(room, pid) });
        this.broadcastRoom(room, { t: "sync", r: this.publicRoomView(room, room.hostId) }, pid);
        this.broadcastLobbies();
      } else if (room.phase === "playing" || room.phase === "countdown") {
        if (!room.pendingJoins.some((j) => j.id === pid)) {
          room.pendingJoins.push({ id: pid, authId: att.authId || null, token, n: name, e: emoji });
        }
        att.name = name;
        ws.serializeAttachment(att);
        this.send(ws, { t: "wait_ok", roomId: room.id, msg: "Waiting for Host approval to join ongoing game..." });
        const hostWs = this.getSocketByPid(room.hostId);
        if (hostWs) this.send(hostWs, { t: "jreq", req: { id: pid, n: name, e: emoji } });
      } else {
        this.send(ws, { t: "err", msg: "That game just ended." });
      }
      return;
    }

    const room = att.roomId ? this.rooms.get(att.roomId) : null;
    if (!room) return;

    if (data.t === "approve" && pid === room.hostId) {
      const idx = room.pendingJoins.findIndex((j) => j.id === data.pid);
      if (idx === -1) return;
      const req = room.pendingJoins.splice(idx, 1)[0];
      const targetWs = this.getSocketByPid(req.id);
      if (data.ok && targetWs && room.players.length < room.maxPlayers) {
        const cards = this.dealCardsForPlayer(room);
        room.players.push({ id: req.id, token: req.token || req.id, name: req.n, emoji: req.e, bot: false, botTakeover: false, takeoverBot: null, score: 0, catches: 0, cards });
        const tatt = targetWs.deserializeAttachment() || {};
        tatt.roomId = room.id;
        targetWs.serializeAttachment(tatt);
        this.send(targetWs, { t: "room", r: this.publicRoomView(room, req.id) });
        this.broadcastRoom(room, { t: "sys", msg: `${req.n} joined the ongoing game!` });
        this.broadcastRoom(room, { t: "ps", ps: room.players.map((p) => ({ id: p.id, n: p.name, e: p.emoji, bot: !!(p.bot || p.botTakeover), s: p.score, left: p.cards.filter((c) => c.st === "active").length, done: p.cards.filter((c) => c.st === "done").length })) });
        this.broadcastLobbies();
      } else if (targetWs) {
        this.send(targetWs, { t: "err", msg: "Host declined your join request." });
      }
      return;
    }

    if (data.t === "cfg" && pid === room.hostId && room.phase === "lobby") {
      if (data.cards != null) {
        room.cardsPerPlayer = Math.max(3, Math.min(6, Number(data.cards) || 3));
        room.targetScore = calcTargetScore(room.cardsPerPlayer);
      }
      if (data.max != null) room.maxPlayers = Math.max(2, Math.min(16, Number(data.max) || 16));
      if (data.bots != null) room.botCount = Math.max(0, Math.min(room.maxPlayers - 1, Number(data.bots) || 0));
      if (["easy", "medium", "hard"].includes(data.diff)) room.botDiff = data.diff;
      if (data.topic != null) room.topic = String(data.topic).slice(0, 120);
      this.syncBots(room);
      this.broadcastRoom(room, { t: "sync", r: this.publicRoomView(room, pid) });
      this.broadcastLobbies();
      return;
    }

    if (data.t === "start" && pid === room.hostId && room.phase === "lobby") {
      if (room.players.length < 2) {
        return this.send(ws, { t: "err", msg: "Need at least 2 players (or add a bot) to start!" });
      }
      room.targetScore = calcTargetScore(room.cardsPerPlayer);
      room.suddenDeath = false;
      for (const p of room.players) {
        p.score = 0;
        p.catches = 0;
        p.bluffs = 0;
        p.stealthStreak = 0;
        p.fastestCatchMs = 0;
        p.falseCatches = 0;
        p.frozenUntil = 0;
        p.noQCurse = false;
        p.agentIntel = null;
        p.perk = PERKS[Math.floor(Math.random() * PERKS.length)].id;
        p.perkUsed = false;
        p.shieldActive = false;
        p.doubleActive = false;
        p.cards = this.dealCardsForPlayer(room);
      }
      if (room.doubleAgent && room.players.length >= 2) {
        const humans = room.players.filter((p) => !p.bot);
        const agent = (humans.length ? humans : room.players)[Math.floor(Math.random() * (humans.length || room.players.length))];
        const targets = room.players.filter((p) => p.id !== agent.id && p.cards.length);
        if (targets.length) {
          const tgt = targets[Math.floor(Math.random() * targets.length)];
          agent.agentIntel = { targetName: tgt.name, word: tgt.cards[0].w };
        }
      }
      room.phase = "countdown";
      room.countdownEnds = Date.now() + 6000;
      room.msgs = [];
      for (const p of room.players) {
        if (!p.bot && !p.botTakeover) {
          const pws = this.getSocketByPid(p.id);
          if (pws) this.send(pws, { t: "room", r: this.publicRoomView(room, p.id) });
        }
      }
      this.broadcastLobbies();
      this.scheduleNextAlarm();
      return;
    }

    if (data.t === "typ" && room.phase === "playing" && !room.pause) {
      const player = room.players.find((p) => p.id === pid);
      if (player) this.broadcastRoom(room, { t: "typ", n: player.name }, pid);
      return;
    }

    if (data.t === "chat" && room.phase === "playing" && !room.pause) {
      const player = room.players.find((p) => p.id === pid);
      if (!player) return;
      const now = Date.now();
      if (player.frozenUntil && now < player.frozenUntil) {
        return this.send(ws, { t: "err", msg: `🧊 Frozen for ${Math.ceil((player.frozenUntil - now) / 1000)}s (false Caught You penalty)!` });
      }

      const txt = String(data.txt || "").trim().slice(0, 220);
      if (!txt) return;
      if (player.noQCurse) {
        if (txt.includes("?")) {
          return this.send(ws, { t: "err", msg: "🚫 You are cursed! Your next message cannot contain '?'!" });
        }
        player.noQCurse = false;
      }
      player.lastChatAt = now;
      const replyTo = (data.rep && data.rep.n && data.rep.txt) ? { n: String(data.rep.n).slice(0, 18), txt: String(data.rep.txt).slice(0, 55) } : null;
      const msg = { id: "m" + randId(6), pid, n: player.name, e: player.emoji, txt, replyTo, ts: now, caught: false };
      room.msgs.push(msg);
      if (room.msgs.length > 1000) room.msgs.shift();
      this.broadcastRoom(room, { t: "m", m: msg });
      this.scheduleNextAlarm();
      return;
    }

    if (data.t === "claim" && room.phase === "playing" && !room.pause) {
      const player = room.players.find((p) => p.id === pid);
      if (!player) return;
      const card = player.cards.find((c) => c.id === data.cid && c.st === "active");
      if (!card) return;
      const myMsgs = room.msgs.filter((m) => m.pid === pid);
      const otherNames = room.players.filter((p) => p.id !== pid).map((p) => p.name);
      const check = validateCardMission(card, myMsgs, otherNames);
      if (!check.ok) {
        return this.send(ws, { t: "err", msg: check.reason });
      }
      const mult = player.doubleActive ? 2 : 1;
      if (player.doubleActive) player.doubleActive = false;
      const earned = card.pts * mult;
      card.st = "done";
      player.score += earned;
      this.send(ws, { t: "cards", c: player.cards, perk: { id: player.perk, used: player.perkUsed, shield: player.shieldActive, dbl: player.doubleActive } });
      this.broadcastRoom(room, {
        t: "clm",
        pid,
        n: player.name,
        pts: earned,
        s: player.score,
        left: player.cards.filter((c) => c.st === "active").length
      });
      this.checkGameEnd(room);
      return;
    }

    if (data.t === "caught" && room.phase === "playing" && !room.pause) {
      const presser = room.players.find((p) => p.id === pid);
      const targetMsg = room.msgs.find((m) => m.id === data.mid);
      if (!presser || !targetMsg || targetMsg.pid === pid || targetMsg.caught || targetMsg.catchUsed) return;
      if (presser.frozenUntil && Date.now() < presser.frozenUntil) {
        return this.send(ws, { t: "err", msg: `🧊 Frozen for ${Math.ceil((presser.frozenUntil - Date.now()) / 1000)}s (false Caught You penalty)!` });
      }
      const catchWin = room.modifier === "blitz" ? 10000 : 20000;
      if (Date.now() - targetMsg.ts > catchWin) {
        return this.send(ws, { t: "err", msg: `Too late! Caught You is only valid for ${catchWin / 1000} seconds.` });
      }
      const author = room.players.find((p) => p.id === targetMsg.pid);
      targetMsg.catchUsed = true;
      this.broadcastRoom(room, { t: "m_used", mid: targetMsg.id });
      if (author && author.shieldActive) {
        author.shieldActive = false;
        this.broadcastRoom(room, { t: "sys", msg: `🛡️ SHIELD BLOCKED! ${author.name}'s Shield deflected ${presser.name}'s Caught You!` });
        const aws = this.getSocketByPid(author.id);
        if (aws) this.send(aws, { t: "cards", c: author.cards, perk: { id: author.perk, used: author.perkUsed, shield: false, dbl: author.doubleActive } });
        return;
      }
      room.pause = {
        by: pid,
        byName: presser.name,
        mid: targetMsg.id,
        targetPid: targetMsg.pid,
        targetName: targetMsg.n,
        txt: targetMsg.txt,
        endsAt: Date.now() + (room.modifier === "blitz" ? 10000 : 20000)
      };
      this.broadcastRoom(room, { t: "pause", pause: room.pause });
      this.scheduleNextAlarm();
      return;
    }

    if (data.t === "pick" && room.phase === "playing" && room.pause && room.pause.by === pid) {
      this.resolvePauseCatch(room, data.w, false);
      return;
    }

    if (data.t === "perk" && room.phase === "playing" && !room.pause) {
      const player = room.players.find((p) => p.id === pid);
      if (!player || player.perkUsed) return;
      if (player.frozenUntil && Date.now() < player.frozenUntil) {
        return this.send(ws, { t: "err", msg: `🧊 Frozen for ${Math.ceil((player.frozenUntil - Date.now()) / 1000)}s (false Caught You penalty)!` });
      }
      if (player.perk === "shield") {
        player.perkUsed = true;
        player.shieldActive = true;
        this.send(ws, { t: "cards", c: player.cards, perk: { id: player.perk, used: true, shield: true, dbl: player.doubleActive } });
        this.send(ws, { t: "info", msg: "🛡️ Shield activated! Next Caught You against you will be blocked." });
      } else if (player.perk === "double") {
        player.perkUsed = true;
        player.doubleActive = true;
        this.send(ws, { t: "cards", c: player.cards, perk: { id: player.perk, used: true, shield: player.shieldActive, dbl: true } });
        this.send(ws, { t: "info", msg: "⚡ Double Stakes armed! Your next Check Mark scores 2x points." });
      } else if (player.perk === "swap") {
        const card = player.cards.find((c) => c.id === data.cid && c.st === "active");
        if (!card) return this.send(ws, { t: "err", msg: "Select an active card to swap." });
        const exclude = new Set();
        room.players.forEach((p) => p.cards.forEach((c) => exclude.add(c.w)));
        const [newWord] = this.drawUniqueWords(1, exclude);
        if (newWord) card.w = newWord;
        player.perkUsed = true;
        this.send(ws, { t: "cards", c: player.cards, perk: { id: player.perk, used: true, shield: player.shieldActive, dbl: player.doubleActive } });
        this.send(ws, { t: "info", msg: `🔄 Swapped card to "${card.w}"!` });
      } else if (player.perk === "hijack") {
        player.perkUsed = true;
        const nextTopics = CHAT_TOPICS.filter((t) => t !== room.topic);
        room.topic = nextTopics[Math.floor(Math.random() * nextTopics.length)] || CHAT_TOPICS[0];
        this.send(ws, { t: "cards", c: player.cards, perk: { id: player.perk, used: true, shield: player.shieldActive, dbl: player.doubleActive } });
        this.broadcastRoom(room, { t: "sys", msg: `🎭 TOPIC HIJACK by ${player.name}! New topic: "${room.topic}"` });
        this.broadcastRoom(room, { t: "sync", r: this.publicRoomView(room, room.hostId) });
      } else if (player.perk === "noq") {
        const opps = room.players.filter((p) => p.id !== pid && !p.bot);
        const tgt = opps.length ? opps[Math.floor(Math.random() * opps.length)] : room.players.find((p) => p.id !== pid);
        if (!tgt) return;
        player.perkUsed = true;
        tgt.noQCurse = true;
        this.send(ws, { t: "cards", c: player.cards, perk: { id: player.perk, used: true, shield: player.shieldActive, dbl: player.doubleActive } });
        this.broadcastRoom(room, { t: "sys", msg: `🚫 ${player.name} cursed ${tgt.name}! Their next message cannot use '?'!` });
      }
      return;
    }

    if (data.t === "rx" && room.phase === "playing") {
      const m = room.msgs.find((x) => x.id === data.mid);
      const emoji = ["👀", "🧢", "💀", "🔥"].includes(data.e) ? data.e : null;
      if (!m || !emoji) return;
      m.rx = m.rx || {};
      m.rx[emoji] = m.rx[emoji] || [];
      const idx = m.rx[emoji].indexOf(pid);
      if (idx >= 0) m.rx[emoji].splice(idx, 1);
      else m.rx[emoji].push(pid);
      this.broadcastRoom(room, { t: "rx", mid: m.id, rx: m.rx });
      return;
    }

    if (data.t === "end" && pid === room.hostId && room.phase === "playing") {
      this.endGame(room, "Host ended the game.");
      return;
    }

    if (data.t === "rematch" && pid === room.hostId && room.phase === "ended") {
      room.phase = "lobby";
      room.resetAt = 0;
      room.pause = null;
      room.msgs = [];
      for (const p of room.players) {
        p.score = 0;
        p.catches = 0;
        p.cards = [];
      }
      for (const p of room.players) {
        if (!p.bot && !p.botTakeover) {
          const pws = this.getSocketByPid(p.id);
          if (pws) this.send(pws, { t: "room", r: this.publicRoomView(room, p.id) });
        }
      }
      this.broadcastLobbies();
      return;
    }

    if (data.t === "leave") {
      this.removePlayer(ws, room, pid);
    }
  }

  syncBots(room) {
    const humans = room.players.filter((p) => !p.bot);
    const maxBots = Math.max(0, Math.min(room.botCount, room.maxPlayers - humans.length, BOTS_24.length));
    const pool = [...BOTS_24].sort(() => Math.random() - 0.5).slice(0, maxBots);
    const bots = pool.map((b) => ({
      id: b.id, name: b.name, emoji: b.emoji, bot: true, botTakeover: false, takeoverBot: null, score: 0, catches: 0, cards: []
    }));
    room.players = [...humans, ...bots];
  }

  removePlayer(ws, room, pid) {
    const att = ws.deserializeAttachment() || {};
    att.roomId = null;
    ws.serializeAttachment(att);

    const player = room.players.find((p) => p.id === pid);
    if (!player) return;

    if (room.phase === "playing" || room.phase === "countdown") {
      // Bot takes over until the player joins back!
      const usedNames = new Set(room.players.map((p) => p.name));
      const candidates = BOTS_24.filter((b) => !usedNames.has(b.name));
      const chosen = (candidates.length ? candidates : BOTS_24)[Math.floor(Math.random() * (candidates.length || BOTS_24.length))];
      player.botTakeover = true;
      player.takeoverBot = { name: chosen.name, emoji: chosen.emoji };

      const activeHumans = room.players.filter((p) => !p.bot && !p.botTakeover);
      if (!activeHumans.length) {
        this.rooms.delete(room.id);
      } else {
        if (room.hostId === pid) {
          room.hostId = activeHumans[0].id;
          room.hostName = activeHumans[0].name;
          this.broadcastRoom(room, { t: "sys", msg: `${room.hostName} is now the Host.` });
        }
        this.broadcastRoom(room, { t: "sys", msg: `🤖 ${player.name} stepped away — ${chosen.name} took over until they rejoin!` });
        this.broadcastRoom(room, { t: "sync", r: this.publicRoomView(room, room.hostId) });
      }
    } else {
      room.players = room.players.filter((p) => p.id !== pid);
      const humansLeft = room.players.filter((p) => !p.bot);
      if (!humansLeft.length) {
        this.rooms.delete(room.id);
      } else if (room.hostId === pid) {
        room.hostId = humansLeft[0].id;
        room.hostName = humansLeft[0].name;
        this.broadcastRoom(room, { t: "sys", msg: `${room.hostName} is now the Host.` });
        this.broadcastRoom(room, { t: "sync", r: this.publicRoomView(room, room.hostId) });
      }
    }
    this.broadcastLobbies();
  }

  webSocketClose(ws) {
    try {
      this._handleWsClose(ws);
    } finally {
      this.saveRooms();
    }
  }

  _handleWsClose(ws) {
    const att = ws.deserializeAttachment();
    if (att && att.roomId) {
      const room = this.rooms.get(att.roomId);
      if (room) this.removePlayer(ws, room, att.pid);
    }
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }
}
