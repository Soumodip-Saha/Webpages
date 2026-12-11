import { DurableObject } from 'cloudflare:workers';

const MIN_PLAYERS = 4;
const DEFAULT_MAX_PLAYERS = 16;
const MAX_PLAYERS_CAP = 50;

const AVATAR_COLORS = [
  'bg-indigo-500', 'bg-pink-500', 'bg-emerald-500', 'bg-amber-500',
  'bg-cyan-500', 'bg-violet-500', 'bg-rose-500', 'bg-teal-500',
  'bg-fuchsia-500', 'bg-sky-500', 'bg-orange-500', 'bg-lime-500'
];

const BOT_ROSTER = ["Riya", "Kabir", "Ananya", "Dev", "Meera", "Zoya", "Rohan", "Tara", "Arjun", "Neha", "Vikram", "Ishaan", "Kavya", "Samir", "Nisha", "Aryan"];

const BOT_STYLE_TAGS = [
  ['Honestly, ', 'Definitely ', '100% ', 'Probably ', 'Gotta be ', 'Easily ', 'No doubt ', 'I’d say ', 'Always ', 'For sure '],
  ['Lowkey ', 'Tbh ', 'Unironically ', 'Hands down ', 'Pretty sure ', 'Legit ', 'Clearly ', 'Realistically ', 'Always ', 'Pick: '],
  ['', 'Wait—', 'Oh, ', 'Mmm ', 'Probably ', 'Think it’s ', 'Definitely ', 'Usually ', 'Easy: ', 'Go-to: '],
  ['Straight up ', 'Zero doubt: ', 'Obviously ', 'Likely ', 'Hard pick, ', 'Classic ', 'Definitely ', 'Maybe ', 'Always ', 'Peak '],
  ['Oh easy—', 'Honestly ', 'Feels like ', 'I’d pick ', 'Total ', 'Always ', 'Probably ', 'True answer: ', '10/10 ', 'Simple: '],
  ['Ngl ', 'Seriously, ', 'Fr ', 'Guessing ', 'Wait: ', 'Must be ', 'Always ', 'Definitely ', 'Gotta say ', 'Probably '],
  ['My pick: ', 'Classic ', 'Honestly ', 'Safe bet: ', '100% ', 'Obviously ', 'Maybe ', 'Easily ', 'Right away: ', 'Definitely '],
  ['Ooh, ', 'For me, ', 'Always ', 'Probably ', 'I think ', 'Definitely ', 'Total ', 'Clearly ', 'Wait—', 'Yes: '],
  ['Fact: ', 'Real talk, ', 'Definitely ', 'Easy choice: ', 'Probably ', 'No question ', 'Always ', 'Gotta go ', 'Honestly ', 'Sure thing: '],
  ['Totally ', 'Hands down ', 'Maybe ', 'Actually ', 'Definitely ', 'Classic ', 'My answer: ', 'Probably ', 'Always ', 'Honestly '],
  ['Big ', 'Pure ', 'Definitely ', 'Honestly ', 'Lowkey ', '100% ', 'Usually ', 'Probably ', 'Clear pick: ', 'Easy: '],
  ['Yo, ', 'Honestly ', 'Pretty much ', 'Definitely ', 'Probably ', 'Always ', 'True: ', 'No cap, ', 'Easily ', 'Go with '],
  ['Hmm, ', 'Definitely ', 'Wait, ', 'Always ', 'For sure ', 'Likely ', 'Honestly ', 'I’d say ', 'Classic ', 'Clearly '],
  ['Solid ', 'Honestly ', 'Probably ', 'Definitely ', 'Always ', 'Zero doubt ', 'Quick pick: ', 'Easily ', 'Maybe ', '100% '],
  ['Ooh ', 'Definitely ', 'Mostly ', 'Probably ', 'Honestly ', 'Always ', 'I’d choose ', 'Clearly ', 'Fun pick: ', 'Total '],
  ['Boom: ', 'Definitely ', 'Obviously ', 'Probably ', 'Honestly ', 'Always ', 'Classic ', '100% ', 'Easy ', 'Direct: ']
];

const Q_BASE_ANSWERS = [["Garlic pasta","Messy ribs","Raw onions","Spinach salad","Sloppy tacos","Extra spicy wings","Soup that splashes","Blue cheese","Fish curry","Sticky caramel"],["Cold pizza","Instant noodles","Chocolate cookies","Peanut butter toast","Cheese fries","Ice cream","Leftover biryani","Potato chips","Grilled cheese","Warm brownie"],["Swiss army knife","Water filter","Sunscreen","A hammock","Fire starter","First aid kit","Compass","Fishing net","Solar charger","Warm blanket"],["House keys","TV remote","Left sock","Phone charger","Lip balm","Reading glasses","Hair ties","Earbuds","Nail clippers","Pen"],["7 hours","8 hours","6 hours","9 hours","7.5 hours","10 hours on weekends","5 hours","6.5 hours","8.5 hours","At least 7"],["4 cups","5 cups","6 cups","3 strong cups","7 cups","8 cups","2 espresso shots","More than 4","5 mugs","Half a pot"],["Traffic was jammed","Alarm didn't ring","Missed the bus","Flat tire","Train got delayed","Lost my keys","Phone died overnight","Rain slowed everything","Wrong calendar alert","Stuck behind a truck"],["I brushed my teeth","The dog ate it","I didn't break it","I finished my homework","I'm already asleep","I washed my hands","It was already broken","I wasn't even there","My sibling did it","I ate all my veggies"],["Reading everyone's minds","Never sleeping","Glowing in the dark","Hearing every whisper","Super loud sneezing","Turning everything to gold","Stopping time by accident","Talking to mosquitoes","Magnetic hands","X-ray vision everywhere"],["Washing dishes","Folding laundry","Scrubbing the bathroom","Taking out trash","Mopping the floor","Ironing shirts","Cleaning the fridge","Dusting shelves","Vacuuming stairs","Changing bedsheets"],["Airport water bottles","Movie theater popcorn","Designer t-shirts","Printer ink","Hotel minibar snacks","Concert fees","Fancy bottled air","Tiny cafe pastries","Phone cases","Wedding cakes"],["Noise-canceling headphones","A handwritten letter","Concert tickets","A cozy hoodie","A vintage watch","A surprise trip","A mechanical keyboard","My first bicycle","A Polaroid camera","A warm blanket"],["During a job interview","On a crowded bus","In a dentist chair","At a loud concert","During an exam","In a cold bathtub","On a rollercoaster","At a wedding","Standing in line","On a hard floor"],["My couch","A hammock","The beach","A quiet cafe","A mountain cabin","My bed with rain outside","A sunny balcony","A cozy library","By the lake","A beanbag chair"],["How soon is lunch?","I hate waking up early","What does this company do?","I'm only here for money","My last boss was awful","Do you check attendance?","Can I leave early Fridays?","I guessed my resume","Is there free Wi-Fi?","I need a nap"],["Bohemian Rhapsody","Don't Stop Believing","Let's go!","No worries at all","Sweet Caroline","Living on a Prayer","It is what it is","Shake It Off","Classic rock","Say less"],["A sleepy turtle","A garden snail","A sloth","A goldfish","A starfish","A koala","A caterpillar","A pug after dinner","A crab","A hedgehog"],["A screaming parrot","A messy raccoon","A nocturnal owl","A hungry bear","A skunk","A hyper monkey","A loud rooster","A giant octopus","A stubborn goat","A chaotic cat"],["A beachfront house","Pay off all loans","A world trip","A dream car","Invest in index funds","A private chef","Help my family","A mountain cabin","A home cinema","A yacht"],["An ab roller","Cheap earbuds","A blender I never use","Uncomfortable shoes","A subscription I forgot","Impulse hoodies","A selfie stick","A cheap smartwatch","Extra phone cases","Fancy gym gear"],["45 minutes","30 minutes","60 minutes","40 minutes","50 minutes","Over an hour","35 minutes","90 minutes","25 minutes","75 minutes"],["30 minutes","45 minutes","20 minutes","60 minutes","15 minutes","90 minutes","2 hours","40 minutes","25 minutes","Way past midnight"],["Inception","Spider-Verse","3 Idiots","The Dark Knight","Toy Story","Interstellar","Home Alone","Shrek","Harry Potter","Spirited Away"],["A 3-hour documentary","A slow silent film","A boring sci-fi sequel","A sleepy drama","A late-night romcom","An old history lecture","A slow art film","A dull mystery","A 4-hour epic","A quiet indie movie"],["Freshly baked bread","Rain on dry earth","Roasted coffee","Vanilla candles","Freshly cut grass","Warm cinnamon rolls","Jasmine flowers","Campfire smoke","New books","Freshly washed sheets"],["A Lego brick","Broken glass","A wet hairball","A rusty nail","A slug","Cold cat vomit","A wasp","Hot asphalt","A thorny burr","Wet mud"],["Reading wine labels","Folding fitted sheets","Understanding taxes","Parallel parking","Keeping plants alive","Small talk","Listening patiently","Cooking without recipes","Fixing Wi-Fi","Time management"],["Swimming","Playing guitar","Touch typing","Cooking properly","Speaking Spanish","Public speaking","Personal finance","Video editing","First aid","Chess"],["Pineapple","Anchovies","Raw broccoli","Gummy bears","Sardines","Boiled eggs","Tuna mayo","Raisins","Pickles","Canned corn"],["Tacos","Biryani","Pasta","Sushi","Grilled cheese","Dal rice","Ramen","Burgers","Dosa","Fried rice"],["Sneak into a cinema","Eavesdrop on secrets","Prank my friends","Walk into VIP lounges","Explore restricted areas","Haunt a noisy neighbor","Read classified files","Skip airport lines","Float a coffee cup","People-watch quietly"],["Dance terribly","Sing out loud","Eat straight from the pot","Talk to myself","Practice movie speeches","Scroll endlessly","Try weird outfits","Make funny faces","Snack in the dark","Nap on the floor"],["Chewing loudly","Nails on a chalkboard","A mosquito buzzing","Car alarms at 3 AM","Fork scraping a plate","Someone whistling off-key","Dripping faucet","Loud snoring","Notification spam","Leaf blowers"],["Heavy rain","Ocean waves","A ceiling fan","Crackling fireplace","Distant thunder","Soft piano","Brown noise","Crickets at night","Gentle wind","Train rumbling"],["Waiting for an Uber","During a navigation turn","At a concert","Showing a QR ticket","Mid-emergency call","Lost in a new city","At the checkout counter","Waiting for a delivery","On a first date","During an exam"],["Before sleeping","While studying","At the movie theater","During a meeting","On vacation","At the gym","During family dinner","When reading a book","While gaming","All weekend"],["Sailing","Golf","Collecting watches","Horseback riding","Polo","Skiing","Scuba diving","Flying drones","Astrophotography","Motorsport"],["Origami","Journaling","Learning violin","Crocheting","Sourdough baking","Calligraphy","Skateboarding","Juggling","Speed cubing","Watercolor painting"],["An extra pair of shoes","A thick book","Formal clothes","A travel iron","Spare sunglasses","Three extra jackets","A sewing kit","Fancy skincare","An umbrella","Extra chargers"],["My phone charger","Dirty laundry","Toothbrush","Souvenirs","My laptop","Skincare bag","Snacks","Camera","Keys","Passport"],["Over 1,000","Around 250","Zero, I clear them","About 45","Nearly 5,000","12 unread","More than 500","Just 3","Too many to check","Around 80"],["5 alarms","3 alarms","7 alarms","Just 1","4 alarms 5 mins apart","10 alarms","2 alarms","6 alarms","8 alarms","At least 4"],["Tax Audit","Steve","Wifi","Sir Barksalot","Homework","Monday","Potato","404 Error","Broccoli","Spreadsheet"],["Ace","Maverick","Shadow","Nova","Blaze","Echo","Ghost","Spark","Sunny","Vortex"],["10 items or less","Don't eat raw cookie dough","5-second rule","Read terms & conditions","Keep off the grass","Speed limits by 5 mph","No phones in bed","Don't use Q-tips inside","Wash hands 20 seconds","Floss every night"],["Wearing a seatbelt","Locking the front door","Saying thank you","Returning shopping carts","Not spoiling movies","Tipping servers","Using turn signals","Being on time","Muting on calls","Saving work often"],["Leaving a warm blanket","Cold floor on bare feet","The loud alarm","Opening my eyes","No coffee yet","Still feeling tired","Dark winter mornings","Checking messages","Rushing to get ready","Traffic ahead"],["Sleeping in late","Slow morning coffee","No alarms","Binge-watching shows","Pajamas all day","Big brunch","Zero deadlines","Afternoon nap","Reading in bed","Ordering comfort food"],["A toothache","Unread laundry","Soggy cereal","An awkward apology","Expired milk","Traffic at rush hour","A cracked phone screen","Cold french fries","Procrastinated homework","A flat tire"],["Good cheese","Cast iron pans","Old friendships","Classic denim","Vintage guitars","Wisdom","Leather boots","Favorite songs","Family recipes","Patience"],["Fries dipped in milkshake","Apple slices with cheddar","Watermelon and feta","Peanut butter on burgers","Mango with chili salt","Chocolate and sea salt","Pineapple on tacos","Popcorn with hot sauce","Honey on pizza","Banana and peanut butter"],["Flipping omelets","Caramelizing onions","Cooking rice","Making pancakes","Poaching eggs","Flipping dosas","Baking souffl\u00e9","Homemade pasta","Thickening gravy","Roasting garlic"],["TikTok","LinkedIn","X / Twitter","Facebook","Candy Crush","Snapchat","Dating apps","News alerts","Threads","Spam mail"],["Instagram","YouTube","TikTok","Google Maps","Spotify","Camera","WhatsApp","Chrome","Games","Zoom"],["Heavy thunderstorm","Strong gusty wind","Blazing 42\u00b0C heat","Hailstorm","Freezing sleet","Swarming humidity","Dust storm","Nonstop drizzle","Muddy flood","Snowstorm"],["Autumn","Winter","Spring","Monsoon","Cool October","Early summer","Crisp November","Cherry blossom spring","Cozy December","Mild March"],["School teacher","Waiter/server","Video editor","Flight attendant","Bartender","Photographer","Event planner","Customer support","Delivery driver","Chef"],["Astronaut","Pilot","Firefighter","Footballer","Detective","Marine biologist","Game developer","Doctor","Magician","Race car driver"],["My toothbrush","Bank PIN","Secret diary","My last fry","Phone passcode","Personal towel","Browser history","Earbuds with wax","Social media login","Grandma's recipe"],["Pens","Phone chargers","Umbrellas","Hoodies","Books","Hair ties","Lighters","Tupperware","Sunglasses","USB cables"],["30+ tabs","At least 15","50 tabs minimum","Only 3 tabs","Around 20","100+ tabs","8 tabs","Too many to read titles","12 tabs","Just 5"],["2 pillows","3 pillows","1 firm pillow","4 pillows","5 pillows","1 flat pillow","3 fluffy pillows","2 + a bolster","6 pillows","Just 2"],["Espresso","Quinoa","Worcestershire","GIF","Crochet","Colonel","Salmon","Meme","Cache","Epitome"],["Definitely","Separate","Necessary","Restaurant","Tomorrow","Receive","Accommodate","Embarrass","Calendar","Maintenance"],["Sing loudly","Listen to podcasts","Count red cars","Stare at license plates","Jam to a playlist","Daydream","Call a friend","Drum on the steering wheel","Plan dinner","Listen to audiobooks"],["Scroll on my phone","People-watch","Check the time","Read notifications","Listen to music","Play word games","Stretch my legs","Chat with a friend","Check emails","Daydream"],["Middle seat near toilets","No-recline back row","Broken tray table seat","Next to a crying baby","Windowless wall seat","Middle seat between strangers","Drafty exit door","Loud engine row","Tiny legroom row","Stuck upright seat"],["Middle center","Back row","Upper balcony","Slightly behind center","Aisle seat","Corner recliner","Row G center","Top middle","Front-middle","End of middle row"],["Keanu Reeves","Taylor Swift","The Rock","SRK","Zendaya","Ryan Reynolds","Emma Stone","Chris Hemsworth","Billie Eilish","Tom Hanks"],["Michael Scott","Darth Vader","Homelander","Mr. Krabs","Miranda Priestly","Thanos","Gollum","Squidward","Joker","J. Jonah Jameson"],["Wet socks","Slow Wi-Fi","Stubbing a toe","Dropped ice cream","Tangled earphones","Cold shower unexpectedly","Missing the green light","Dead mouse battery","Paper cut","Spilled coffee"],["A free extra fry","Green lights all the way","A friend texting first","Unexpected rain","A good hair day","Finding money in jeans","Warm sunlight","A cute dog walking by","Fresh coffee","Package arriving early"],["Maybe 2 hours","A whole weekend","Barely 30 minutes","3 days max","About 6 hours","One camping trip","15 minutes","12 hours","A full week","Till evening"],["10 minutes","15 minutes","20 minutes","5 minutes","25 minutes","12 minutes","30 minutes","8 minutes","18 minutes","45 minutes with music"],["Hide clutter in closets","Light scented candles","Wipe the kitchen counter","Put out fresh towels","Vacuum the living room","Buy fancy biscuits","Fluff the pillows","Check the bathroom","Hide dirty dishes","Clean the mirror"],["Set my alarms","Plug in my phone","Drink water","Turn off the lights","Check the door lock","Scroll for 10 mins","Put on lip balm","Read a few pages","Put phone on silent","Pull up the blanket"],["Ice skating","Gymnastics","Pole vault","Water polo","Golf","Fencing","Surfing","Ski jumping","Archery","Wrestling"],["UNO","Monopoly","Ludo","Mario Kart","Chess","Table tennis","Badminton","FIFA","Catan","Scrabble"],["Bubblegum","Mint toothpaste","Licorice","Garlic ice cream","Charcoal","Mustard","Raisin rum","Artificial banana","Wasabi","Sour pickle"],["Chocolate lava cake","Tiramisu","Gulab jamun","Cheesecake","Brownie sundae","Mango mousse","Apple pie","Churros","Waffles","Rasmalai"],["A mattress","Underwear","A toothbrush","Running shoes","Pillows","Swimwear","Earbuds","A helmet","Makeup","Kitchen sponges"],["A 70% off jacket","2-for-1 concert tickets","Cheap vintage lamp","Half-price sneakers","Free bookshelf","50% off headphones","Thrifted denim jacket","Discounted flight","Clearance mechanical keyboard","Used hardcover books"],["6 pairs","10 pairs","4 pairs","15 pairs","3 pairs","8 pairs","12 pairs","20+ pairs","5 pairs","7 pairs"],["Around 200","Over 500","About 120","350 contacts","Nearly 800","80 contacts","150 contacts","400+","Around 90","250 people"],["Bohemian Rhapsody","Happy Birthday","Mr. Brightside","Shape of You","Chaiyya Chaiyya","Believer","Dancing Queen","Blinding Lights","Sweet Caroline","Wonderwall"],["Baby Shark","APT.","Espresso","Levitating","Waka Waka","Call Me Maybe","Shake It Off","Despacito","We Will Rock You","Old Town Road"],["Crumpled worksheets","A leaking pen","Half-eaten snacks","Textbooks","A ruler","Pencil pouch","Water bottle","Old receipts","A calculator","Tangled earbuds"],["Empty coffee cups","Fast food wrappers","Spare sunglasses","Old parking tickets","A random hoodie","Loose coins","Water bottles","Umbrella","Charging cables","Napkins"],["Scrubbing burnt pans","Cleaning the grease trap","Emptying the sink strainer","Defrosting the freezer","Cleaning the oven","Washing greasy tupperware","Mopping sticky floors","Taking out wet trash","Descaling the kettle","Wiping the stove"],["Scrambled eggs","Instant ramen","Grilled cheese","Peanut butter toast","Oatmeal","Maggi noodles","Pasta with jarred sauce","Banana smoothie","Avocado toast","Quesadilla"],["After eating spicy food","With 12 sweaty people","When needing a bathroom","With a broken AC","With loud construction","At 1 AM alone","Right before a flight","With a barking dog","With a flickering light","Holding hot soup"],["My best friend","A stand-up comedian","A calm firefighter","An elevator technician","Keanu Reeves","A chef with snacks","My favorite singer","A funny coworker","My sibling","A dog"],["Ultra-low-rise jeans","Pre-ripped expensive jeans","Tiny unusable bags","Neon Crocs","See-through plastic shoes","Mullets","Oversized shoulder pads","Socks with wet sandals","Fake pockets","Skinny ties"],["Black hoodie and jeans","Oversized t-shirt and joggers","My favorite denim jacket","All-black casual","Comfy sweatpants","White tee and sneakers","Flannel over a tee","Gym shorts and hoodie","Kurta and jeans","Sweater and chinos"],["2 times","3 times","Once a week","4 times","5 times","Almost every day","Zero, I cook","1 or 2 times","6 times","3 nights"],["8 glasses","6 glasses","4 glasses","10 glasses","5 glasses","About 7","3 big bottles","12 glasses","Around 6","At least 8"],["Phone screen protectors","Cheap umbrellas","Headphone cables","Plastic sunglasses","Zippers","Cheap charging cords","Glass mugs","Plastic chairs","Shoelaces","Eggshells"],["Cast iron skillets","Honey","Nokia 3310","Plastic waste","Glass jars","Diamond rings","A good memory","Steel thermoses","Gold jewelry","Stone bridges"],["A weighing scale","Expired chocolates","Deodorant","Cleaning supplies","An empty gift card","Wrong-size socks","Self-help books","A broken mug","Leftover regifted candle","Homework"],["Gift cards","Scented candles","Chocolates","A nice mug","Books","A handwritten card","Bluetooth speaker","Coffee beans","A cozy hoodie","Board games"],["Footsteps upstairs","A door creaking open","Glass shattering","A whisper near the bed","Scratching inside the wall","Sudden laughter","The front door unlocking","A baby crying outside","Heavy breathing","Wind slamming a window"],["Freshly brewed coffee","Toasted bread","Bacon frying","Fresh rain","Warm pancakes","Hot chai","Cinnamon rolls","Clean morning air","Fresh waffles","Filter coffee"],["Organic chemistry","Algebra","History dates","Physics","Geography maps","Grammar","Calculus","Latin","Economics","Geometry"],["Space facts","Marvel lore","Football stats","Greek mythology","Coffee brewing","Keyboard switches","Dinosaur facts","90s cartoons","Chess openings","Movie trivia"],["Black coffee","Kale smoothies","Networking events","Sparkling water","Modern art","Oysters","6 AM runs","Small talk","Expensive wine","Brussel sprouts"],["Cheesy romcoms","Pineapple on pizza","Trashy reality TV","Popping bubble wrap","90s boybands","Rainy days indoors","Eating cereal at night","Singing in traffic","Organizing folders","Dad jokes"],["At least 10","Around 15","20 tries minimum","5 or 6","Just 2","30+ selfies","About 8","12 attempts","Never just 1","Roughly 10"],["Around 4,000","Over 10,000","About 1,500","8,000 photos","600 photos","Nearly 20,000","3,200","2,500","12,000+","About 900"],["A library","A movie theater","A hospital ward","A museum","A quiet temple","An exam hall","A sleeping baby's room","A courtroom","An art gallery","A recording studio"],["A rock concert","A wedding DJ floor","A crowded subway","A sports stadium","A busy food court","A nightclub","An arcade","Rush hour traffic","A school cafeteria","A construction site"],["House keys","My wallet","My phone","Prescription glasses","My passport","Laptop charger","Umbrella in monsoon","My ID card","Headphones","Lunchbox"],["My phone","Lip balm","House keys","Wallet","Earbuds","A pen","Hand sanitizer","Tissues","Mints","Power bank"],["Turning into a toaster","Growing nails super fast","Glowing slightly","Summoning one pigeon","Always knowing room temp","Shedding glitter","Blinking underwater","Talking to grass","Sweating lemonade","Floating 1 inch high"],["Wiggling my ears","Rolling my tongue","Raising one eyebrow","Balancing a spoon","Remembering random birthdays","Catching falling pens","Clicking loudly","Folding tiny paper cranes","Knowing song intros","Whistling two notes"],["Large popcorn","Bottled water","Nachos with cheese","Caramel popcorn","Soda cups","Candy boxes","VIP recliner tickets","3D glasses fee","Hot dogs","Combo meals"],["Butter popcorn","Caramel popcorn","Nachos","Cheese fries","M&Ms","Samosa","Chocolate","Pretzels","Cold drink","Ice cream"],["Monday","Tuesday","Sunday evening","Wednesday","Thursday","Monday morning","Early Tuesday","Midweek Wednesday","Sunday night","Monday 9 AM"],["Diwali","Christmas","New Year's Eve","Halloween","Eid","Holi","Thanksgiving","Summer break","Birthday","Long weekend"],["13 years old","15 years old","16 years old","12 years old","14 years old","17 years old","11 years old","18 years old","10 years old","15"],["5 hours","6 hours","4 hours","8 hours","3 hours","7 hours","9 hours","Way too many, 6+","4.5 hours","10 hours"],["Tokyo","Paris","New York","London","Kyoto","Barcelona","Reykjavik","Seoul","Rome","Singapore"],["A giant mall","Old Delhi streets","A huge IKEA","The subway station","An airport terminal","Venice alleys","A theme park","A parking garage","A corn maze","A university campus"],["Showing up to class in pajamas","Flying over my school","Teeth falling out","Chased by a giant duck","Talking to my dog","Forgetting an exam","Falling endlessly","Swimming in jelly","Living on Mars","Meeting a clone"],["Run a 5K","Learn a new skill","Read 12 books","Save more money","Cook healthier","Wake up earlier","Travel somewhere new","Build a side project","Get fit","Learn guitar"],["Garlic naan","Fries","Margherita pizza","Iced tea","Chicken tikka","Pasta Alfredo","Spring rolls","Chocolate brownie","Lemonade","Fried rice"],["Broccoli","Spinach","Bitter gourd","Mushrooms","Boiled peas","Brinjal","Olives","Tomatoes","Cabbage","Oatmeal"],["The Sixth Sense","Shutter Island","Fight Club","Se7en","Inception","Gone Girl","The Prestige","Parasite","Infinity War","Interstellar"],["Stranger Things","Breaking Bad","Money Heist","Squid Game","The Office","Brooklyn Nine-Nine","Dark","Wednesday","Sherlock","Friends"],["Over 50","Zero","Around 20","100+","12 notifications","Too many to count","About 35","Just 4","80+","At least 15"],["12 group chats","8 group chats","20+ chats","5 active ones","15 chats","Around 10","6 family & friend chats","30+ muted ones","7 chats","Way too many"],["Violin","French horn","Harp","Bagpipes","Cello","Oboe","Saxophone","Sitar","Drums","Accordion"],["Bohemian Rhapsody","Espresso","Shape of You","Rolling in the Deep","Counting Stars","Channa Mereya","Blinding Lights","Believer","Mr. Brightside","Uptown Funk"],["Tomato ketchup","Red wine","Turmeric curry","Soy sauce","Black coffee","Beetroot juice","Chocolate syrup","Ink","Grape juice","Berry smoothie"],["Iced lemon tea","Mango lassi","Cold brew","Fresh lime soda","Watermelon juice","Iced matcha","Cold coffee","Coconut water","Mint mojito","Strawberry milkshake"],["Sleep more","Read a book","Hit the gym","Learn a language","Cook a proper meal","Go for a walk","Practice a hobby","Call my family","Work on side projects","Meditate"],["Doomscrolling reels","Watching random shorts","Overthinking","Looking for my keys","Commuting in traffic","Endless group chats","Deciding what to watch","Checking notifications","Procrastinating","Refreshing feeds"],["Ducking instead of...","Sending 'love you' to a boss","Food turning into foot","Bye turning into bee","Meeting into melting","Sorry into soggy","Cool into fool","Sure into sore","Lunch into punch","Texting wrong contact"],["\ud83d\ude02","\ud83d\udc80","\ud83d\ude2d","\ud83d\udd25","\u2728","\ud83d\ude4f","\ud83d\ude05","\ud83d\udc40","\u2764\ufe0f","\ud83d\udc4d"],["Monopoly","UNO","Risk","Catan","Scrabble","Diplomacy","Sorry!","Mario Party","Ludo","Pictionary"],["Hide and seek","Tag","Freeze tag","Hopscotch","Red light green light","Musical chairs","Chain tag","Dodgeball","Four square","Marbles"],["Bowl cut","Crooked bangs","Accidental buzz cut","Too-short mullet","DIY lockdown trim","Spiky gel phase","Uneven layers","Mushroom cut","Tiny fringe","Shaved eyebrow slip"],["Stop hitting snooze","Drink water first","Skip scrolling","Wake up 20 mins earlier","Eat a real breakfast","Stretch for 5 mins","Prep clothes at night","Make coffee faster","Leave on time","Avoid checking emails"],["3 countries","Just 1","5 countries","2 countries","Zero so far","4 countries","7 countries","6 countries","8 countries","10+ countries"],["5 languages","4 languages","7 languages","3 languages","6 languages","8 languages","10 languages","2 languages","Around 6","At least 5"],["Live insects","Rotten cheese","Century egg","Raw liver","Spoiled milk","Fried tarantula","Moldy bread","Fish eyeballs","Mystery meat","Scorpion skewer"],["Pani puri","Tacos","Churros","Momos","Hot dogs","Pav bhaji","Falafel wrap","Chaat","Crepes","Kathi roll"],["36 hours","40 hours","28 hours","48 hours","24 hours","32 hours","30 hours","42 hours","26 hours","38 hours"],["14 hours","12 hours","16 hours","11 hours","13 hours","15 hours","10 hours","18 hours","13.5 hours","Almost 14 hours"],["Electricity","The internet","Clean plumbing","Antibiotics","Smartphones","Refrigerators","GPS navigation","Air conditioning","The printing press","Vaccines"],["Fidget spinners","Low-rise jeans","Planking","Pop-up ads","Dial-up noise","Tide Pod memes","Mustache finger tattoos","Skinny eyebrows","Flappy Bird rage","Chalky lip gloss"],["Crayons","Play-Doh","Rain on hot pavement","Freshly sharpened pencils","Sunscreen","Grandma's kitchen","Wet grass","New school books","Campfire","Bakery bread"],["Rotten eggs","Cigarette smoke","Wet dog","Stale trash","Fish market","Burnt plastic","Sweaty gym socks","Strong vinegar","Bleach","Sour milk"],["Folding laundry","Replying to emails","Cleaning my room","Tax paperwork","Starting assignments","Booking dentist visits","Organizing files","Canceling subscriptions","Washing my car","Packing bags"],["Eating snacks","Packing for vacations","Buying concert tickets","Watching new episodes","Ordering birthday cake","Opening deliveries","Finishing good books","Making playlists","Planning weekend trips","Coffee breaks"],["Right next to the speaker","Near the kitchen door","With strangers","Behind a pillar","Far back corner","Next to crying kids","Under a cold AC vent","Facing the sun","At the singles table","Near the exit"],["The food","Dancing with friends","Free dessert","Dressing up","Catching up with cousins","The music","Photo booth","Good vibes","Cake cutting","Late-night snacks"],["8 cups","10 cups","6 to 8 cups","12 cups","7 cups","At least 8","9 cups","2 to 3 liters","8 glasses","Around 10"],["3 snacks","2 snacks","4 snacks","1 snack","5 tiny snacks","Too many, like 4","2 or 3","At least 3","1 big snack","Around 4"],["Hogwarts","Middle-earth","Wakanda","Pok\u00e9mon world","Studio Ghibli world","Pandora","Star Wars galaxy","Narnia","Gotham","Coruscant"],["Iceland","Socotra Island","Salar de Uyuni","Cappadocia","Antarctica","Wadi Rum desert","Zhangjiajie","Grand Canyon","Atacama Desert","Dead Sea"],["Blink now!","Your hair looks weird","Wait, don't smile","Is that a bug on you?","Watch out!","Say something awkward","Did you zip up?","Move left, no wait","My eyes are closed","Wait hold on\u2014"],["Peace sign","Thumbs up","Hands in pockets","Candid laugh","Slight head tilt","Arms crossed","Casual smile","Side profile","Holding a coffee","Looking away"],["Today's newspaper","A smartphone","Family photos","A handwritten letter","Popular snacks","A playlist list","Coins","Movie ticket stubs","A journal","Local map"],["iPod Nano","Flip phones","DVD players","Vine","Flappy Bird","Fidget spinners","Wired earbuds","Facebook pokes","BlackBerry","USB flash drives"],["Drinking more water","Reading daily","Waking up early","Daily walks","Journaling","Stretching","Cooking at home","Saving money","Sleeping by 11 PM","Flossing"],["Late-night snacking","Snoozing alarms","Doomscrolling","Biting nails","Procrastinating","Drinking too much soda","Staying up till 2 AM","Impulse shopping","Skipping breakfast","Overthinking"],["Kettle chips","Tortilla chips","Popcorn","Crunchy carrots","Pretzels","Cracker sleeves","Hard taco shells","Celery sticks","Peanut brittle","Plastic-wrapped candy"],["French fries","Chicken wings","Mini samosas","Pizza slices","Nachos","Brownies","Garlic bread","Cheese balls","Cookies","Spring rolls"],["Dense fog","Freezing rain","Heavy hail","Blinding downpour","Black ice","Dust storm","Flooded streets","Strong crosswinds","Blizzard","Scorching heatwave"],["Cool sunny 22\u00b0C","Crisp autumn afternoon","Light breeze & sun","Clear spring morning","Golden hour","Mild cloudy sky","After-rain freshness","Cool coastal breeze","Sunny winter day","Pleasant 20\u00b0C"],["3 alarms","5 alarms","Just 1","4 alarms","6 alarms","2 alarms","7 alarms","8 alarms","At least 4","10 alarms"],["20 minutes","30 minutes","15 minutes","45 minutes","10 minutes","25 minutes","40 minutes","50 minutes","An hour","12 minutes"],["Atomic Habits","Harry Potter","The Hobbit","Percy Jackson","1984","Dune","The Alchemist","Sapiens","Calvin and Hobbes","Spider-Man"],["War and Peace","Moby-Dick","A 900-page textbook","Ulysses","Infinite Jest","Don Quixote","Les Mis\u00e9rables","A dense sci-fi novel","The Silmarillion","An old dictionary"],["Speaking while muted","Forgetting mic is on","Camera turns on in pajamas","Pet walks on keyboard","Frozen in a weird face","Family yelling in background","Sharing the wrong tab","Echoing audio","Accidental filter","Dog barking nonstop"],["No commute","Comfy pajamas","Home-cooked lunch","Flexible breaks","My own music","Zero traffic","Cozy workspace","Extra sleep","Snacks nearby","Quiet focus"],["Vintage vinyl records","Antique lamp","Retro jacket","Old postcards","Ceramic mugs","Film camera","Framed poster","Brass compass","Handmade tote","Old books"],["My laptop","Toothbrush","Credit card","Phone passcode","Car keys to a bad driver","My favorite hoodie","Earbuds","Secret journal","Gaming console","Backup drive"],["Start before you're ready","Save a little every month","Sleep on big decisions","Be kind to yourself","Ask questions early","Compare less, create more","Health comes first","Listen more than you speak","Write things down","Stay curious"],["Just ignore it","Sleep is for the weak","Buy it on credit","Never ask for help","You can wing it","Drink coffee at midnight","Skip reading the contract","Don't back up files","Spend it all today","Multitask everything"],["Panda","Koala","Polar bear","Hippo","Slow loris","Swan","Kangaroo","Dolphin","Raccoon","Sea otter"],["Golden retriever","Wolf","Owl","Panther","Raven","Falcon","Fox","Husky","Horse","Red panda"],["3 minutes","5 minutes","4 minutes","Under 2 minutes","6 minutes","7 minutes","90 seconds","8 minutes","10 minutes","Less than 5 mins"],["2 hours","3 hours","90 minutes","4 hours","45 minutes","5 hours","An hour and a half","2.5 hours","All morning","3.5 hours"],["Keys and wallet","Phone battery","Door is locked","Stove is off","Weather outside","Wallet ID","Shoes tied","Lights off","Bag zipped","Headphones packed"],["Bathroom light","Ceiling fan","AC","Kitchen light","Porch light","Hallway lamp","TV","Bedroom fan","Computer monitor","Water heater"],["Bacon","Onion","Garlic","Pickle","Ketchup","Sardine","Chili vinegar","Toothpaste","Black pepper","Mustard"],["Sour worms","Skittles","KitKat","Lollipops","Cotton candy","Gummy bears","M&Ms","Mango bite","Pop rocks","Caramel toffee"],["Tennis","Ice hockey","Figure skating","Golf","Basketball","Badminton","Surfing","Formula 1","Boxing","Baseball"],["Pottery","Surfing","Ice skating","Calligraphy","Juggling","Skateboarding","Playing drums","Archery","Skiing","Parallel parking"],["In a storm drain","In the toilet","On concrete stairs","Off a balcony","Into a lake","In hot soup","On a moving bus","Between car seats","In a puddle","On gravel"],["WhatsApp","Instagram","Clock / Alarms","YouTube","Gmail","Messages","Spotify","Weather","Calendar","News"],["Make hot chocolate","Watch movies in blankets","Play board games","Bake cookies","Read a novel","Take a long nap","Listen to rain","Order hot soup","Do a puzzle","Play video games"],["Hiking","Cycling","Playing cricket/football","Beach walks","Picnicking","Camping","Photography","Jogging","Stargazing","Swimming"],["Around 25","Over 40","About 15","30+ people","12 relatives","Nearly 50","20 people","18 cousins","60+ members","Around 35"],["4 friends","3 close friends","5 friends","2 best friends","6 friends","Around 4","3 or 4","7 friends","Just 2","5 or 6"],["Smoke alarm","Phone ringing loudly","Dog throwing up","Thunderclap","Doorbell at 6 AM","Loud horn","Glass breaking","Alarm clock","Cat knocking things over","Someone shouting my name"],["On a moving train","Backseat of a car","In a dark movie theater","On the couch","During a rainy afternoon","On an airplane","In a hammock","After a big lunch","In a warm blanket","On a bus"],["Cave diving","Bungee jumping","Eating live bugs","Skydiving without backup","Swimming with sharks","Walking on hot coals","Ghost hunting alone","Eating ghost peppers","Bull riding","Free solo climbing"],["See the Northern Lights","Skydiving","Visit Japan","Learn to scuba dive","Road trip across Europe","Watch a World Cup final","Go hot-air ballooning","Camp under stars","Write a book","Swim in bioluminescent water"]];

// 16 bots x 200 questions x 10 answers = 32,000 preset question-related answers
const BOT_PRESETS = (() => {
  const matrix = new Array(BOT_ROSTER.length);
  for (let b = 0; b < BOT_ROSTER.length; b++) {
    const styles = BOT_STYLE_TAGS[b];
    const perBot = new Array(Q_BASE_ANSWERS.length);
    for (let q = 0; q < Q_BASE_ANSWERS.length; q++) {
      const base = Q_BASE_ANSWERS[q];
      const ten = new Array(10);
      for (let k = 0; k < 10; k++) {
        const ans = base[(k + b) % base.length];
        const prefix = styles[k];
        ten[k] = prefix ? (prefix + ans.charAt(0).toLowerCase() + ans.slice(1)) : ans;
      }
      perBot[q] = ten;
    }
    matrix[b] = perBot;
  }
  return matrix;
})();

function pickBotAnswer(qFlatIndex, botName) {
  const bIdx = Math.max(0, BOT_ROSTER.indexOf(botName));
  const pool = (BOT_PRESETS[bIdx] && BOT_PRESETS[bIdx][qFlatIndex]) || Q_BASE_ANSWERS[qFlatIndex] || ['No idea!'];
  return pool[Math.floor(Math.random() * pool.length)];
}


const QUESTION_BANK = [
  ["What's the worst food to eat on a first date?", "What's your favorite midnight snack?"],
  ["Name something you'd bring to a desert island.", "Name something you always lose in your house."],
  ["How many hours of sleep do you actually need?", "How many cups of coffee or tea is too many?"],
  ["What's a classic excuse for being late?", "What's a lie you told as a kid?"],
  ["Name a superpower that would actually be annoying.", "Name a household chore you hate doing."],
  ["What's the most overpriced thing people buy?", "What's the best gift you've ever received?"],
  ["Where is the worst place to fall asleep?", "Where is your favorite place to relax?"],
  ["What's something you shouldn't say at a job interview?", "What's your go-to karaoke song or catchphrase?"],
  ["Name an animal you could definitely beat in a race.", "Name an animal that would make a terrible roommate."],
  ["What's the first thing you'd buy if you won the lottery?", "What's something you regret buying?"],
  ["How many minutes is too long to wait for food?", "How many minutes do you spend scrolling in bed?"],
  ["What's a movie you can watch 10 times?", "What's a movie that made you fall asleep?"],
  ["Name something that smells amazing.", "Name something you never want to step on barefoot."],
  ["What's a skill everyone pretends to have?", "What's a skill you wish you learned earlier?"],
  ["What's the worst topping on a pizza?", "What's a food you could eat every day?"],
  ["If you were invisible for an hour, what would you do?", "What do you do when nobody is watching?"],
  ["Name a sound that instantly annoys you.", "Name a sound that helps you sleep."],
  ["What's the worst time for your phone battery to die?", "When do you put your phone on Do Not Disturb?"],
  ["Name a hobby that sounds expensive.", "Name a hobby you quit after one week."],
  ["What's something you always pack on a trip but never use?", "What's the first thing you unpack after a trip?"],
  ["How many unread emails or messages do you have right now?", "How many alarms do you set in the morning?"],
  ["What's a terrible name for a pet?", "What's a cool nickname you've heard?"],
  ["Name a rule that everyone breaks.", "Name a rule you always follow."],
  ["What's the hardest part about waking up early?", "What's the best part of a lazy Sunday?"],
  ["Name something that gets worse the longer you wait.", "Name something that gets better with age."],
  ["What's a weird food combination that actually works?", "What's a dish you always mess up cooking?"],
  ["If you could delete one app forever, which one?", "Which app drains your battery the most?"],
  ["What's the worst weather for a picnic?", "What's your favorite season of the year?"],
  ["Name a job that looks easier than it is.", "Name a job you wanted when you were 8 years old."],
  ["What's something you'd never share with a friend?", "What's something you always borrow and forget to return?"],
  ["How many tabs do you usually have open?", "How many pillows do you sleep with?"],
  ["What's a word people mispronounce all the time?", "What's a word you always spell wrong?"],
  ["Name something you do in traffic to pass time.", "Name something you do while waiting in a long line."],
  ["What's the worst seat on an airplane or train?", "Where do you prefer to sit in a movie theater?"],
  ["Name a celebrity you'd want as a neighbor.", "Name a fictional character who would be a bad boss."],
  ["What's a small inconvenience that ruins your mood?", "What's a tiny thing that makes your day?"],
  ["How long can you survive without Wi-Fi?", "How long does your average shower take?"],
  ["What's something you only do when guests are coming over?", "What's something you do right before going to sleep?"],
  ["Name a sport you'd be terrible at.", "Name a game you get way too competitive about."],
  ["What's the worst flavor of ice cream?", "What's your favorite dessert?"],
  ["What's an item you'd never buy secondhand?", "What's the best bargain you've ever found?"],
  ["How many pairs of shoes do you own?", "How many contacts are in your phone?"],
  ["What's a song everyone knows the lyrics to?", "What's a song that gets stuck in your head easily?"],
  ["Name something you'd find in a school backpack.", "Name something you'd find in a messy car."],
  ["What's the worst chore in the kitchen?", "What's the easiest meal you know how to make?"],
  ["Where would you never want to get stuck in an elevator?", "Who would you want to be stuck in an elevator with?"],
  ["What's a fashion trend that needs to disappear?", "What's an outfit you wear way too often?"],
  ["How many times a week do you order takeout?", "How many glasses of water do you drink a day?"],
  ["Name something that breaks way too easily.", "Name something that lasts forever."],
  ["What's a terrible gift to get on your birthday?", "What's a gift you always give to others?"],
  ["What's the scariest thing to hear at night?", "What's the best thing to smell in the morning?"],
  ["Name a subject you hated in school.", "Name a random topic you know way too much about."],
  ["What's something people pretend to like?", "What's something you secretly enjoy?"],
  ["How many selfies does it take to get a good one?", "How many photos are on your phone right now?"],
  ["Name a place where you always have to whisper.", "Name a place that's always too loud."],
  ["What's the worst thing to forget at home?", "What's always in your pocket or bag?"],
  ["What's a terrible superpower for a superhero?", "What's a useless talent you have?"],
  ["Name something that's way too expensive at the movies.", "Name your favorite movie snack."],
  ["What's the worst day of the week?", "What's your favorite holiday?"],
  ["How old were you when you got your first phone?", "How many hours a day do you spend on your phone?"],
  ["Name a city you'd love to visit.", "Name a place you got lost in."],
  ["What's the weirdest dream you remember?", "What's a goal you want to achieve this year?"],
  ["Name something you always order at a restaurant.", "Name a food you refused to eat as a child."],
  ["What's a movie ending that shocked you?", "What's a TV show you binge-watched in one weekend?"],
  ["How many unread notifications do you have?", "How many group chats are you in?"],
  ["Name a musical instrument that's hard to learn.", "Name a song you love singing in the shower."],
  ["What's the worst thing to spill on a white shirt?", "What's your favorite drink on a hot day?"],
  ["Name something you'd do if you had an extra hour every day.", "Name something that wastes most of your time."],
  ["What's the funniest autocorrect fail you've had?", "What's an emoji you use way too much?"],
  ["Name a board game that ruins friendships.", "Name a childhood game you miss playing."],
  ["What's the worst haircut you've ever had?", "What's something you'd change about your morning routine?"],
  ["How many countries have you visited?", "How many languages can you say hello in?"],
  ["Name something you'd never eat even for money.", "Name a street food you can't resist."],
  ["What's the longest you've stayed awake?", "What's the longest you've slept in one go?"],
  ["Name an invention we couldn't live without.", "Name an old trend you're glad is gone."],
  ["What's a smell that brings back childhood memories?", "What's a smell you can't stand?"],
  ["Name something you always procrastinate on.", "Name something you finish way ahead of time."],
  ["What's the worst seat at a wedding or party?", "What's the best part of attending a wedding?"],
  ["How many cups of water should you drink daily?", "How many snacks do you eat between meals?"],
  ["Name a fictional world you'd live in.", "Name a real place that feels like another planet."],
  ["What's the worst thing to say right before a photo?", "What's your go-to pose for photos?"],
  ["Name something you'd put in a time capsule.", "Name something from 10 years ago that feels ancient."],
  ["What's a habit you're trying to build?", "What's a habit you're trying to quit?"],
  ["Name a snack that makes way too much noise.", "Name a snack that always disappears first at parties."],
  ["What's the worst weather to drive or walk in?", "What's the best weather for a road trip?"],
  ["How many alarms does it take to wake you up?", "How many minutes does it take you to get ready?"],
  ["Name a book or comic you'd recommend.", "Name a story you never finished reading."],
  ["What's the most awkward thing to happen on a video call?", "What's the best part of working or studying from home?"],
  ["Name something you'd buy at a flea market.", "Name something you'd never lend to anyone."],
  ["What's the best advice you've ever been given?", "What's the worst advice you've ever heard?"],
  ["Name an animal that looks cute but is dangerous.", "Name an animal you'd want as a loyal sidekick."],
  ["What's the fastest you've ever finished a meal?", "What's the longest you've waited in a queue?"],
  ["Name something you check before leaving home.", "Name something you always forget to turn off."],
  ["What's a flavor that doesn't belong in candy?", "What's your favorite childhood candy?"],
  ["Name a sport that's fun to watch but hard to play.", "Name an activity that's way harder than it looks."],
  ["What's the worst place to drop your phone?", "What's the first app you open every morning?"],
  ["Name something you'd do on a snow day or rainy day.", "Name something you love doing outdoors."],
  ["How many cousins or relatives are in your family group?", "How many close friends do you text every day?"],
  ["Name a sound that wakes you up instantly.", "Name a place where you always fall asleep fast."],
  ["What's something you'd never try even once?", "What's something on your bucket list?"]
];


export default {
  async fetch(request, env) {
    const upgrade = (request.headers.get('Upgrade') || '').toLowerCase();
    if (upgrade === 'websocket') {
      const id = env.GAME_HUB.idFromName('global');
      const stub = env.GAME_HUB.get(id);
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
};

export class GameHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.lobbies = new Map();
    this.ctx.blockConcurrencyWhile(async () => {
      const saved = await this.ctx.storage.get('lobbies');
      if (Array.isArray(saved)) {
        for (const item of saved) {
          this.lobbies.set(item.code, { ...item, sockets: new Map(), pendingReqSockets: new Map(), queuedPlayers: item.queuedPlayers || [], joinRequests: item.joinRequests || [] });
        }
      }
      for (const ws of this.ctx.getWebSockets()) {
        const meta = this.getMeta(ws);
        if (meta && meta.roomCode && meta.playerId) {
          const lobby = this.lobbies.get(meta.roomCode);
          if (lobby) lobby.sockets.set(meta.playerId, ws);
        }
      }
    });
  }

  async saveLobbies() {
    const arr = [];
    this.lobbies.forEach((l) => {
      const { sockets, pendingReqSockets, ...rest } = l;
      arr.push(rest);
    });
    await this.ctx.storage.put('lobbies', arr);
  }

  async fetch(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ roomCode: null, playerId: null });
    this.send(server, this.getLobbyListPayload());
    return new Response(null, { status: 101, webSocket: client });
  }

  send(ws, obj) {
    try {
      if (ws) ws.send(JSON.stringify(obj));
    } catch (_) {}
  }

  getMeta(ws) {
    return ws.deserializeAttachment() || { roomCode: null, playerId: null };
  }

  setMeta(ws, meta) {
    ws.serializeAttachment(meta);
  }

  getHomeSockets() {
    return this.ctx.getWebSockets().filter((ws) => !this.getMeta(ws).roomCode);
  }

  getLobbyListPayload() {
    const list = [];
    this.lobbies.forEach((l) => {
      const host = l.players.find((p) => p.isHost);
      list.push({
        code: l.code,
        host: host ? host.name : 'Host',
        count: l.players.length + (l.queuedPlayers ? l.queuedPlayers.length : 0),
        max: l.maxPlayers || DEFAULT_MAX_PLAYERS,
        phase: l.phase,
        round: l.round,
        maxRounds: l.maxRounds || 0,
        mode: 'ws',
        players: l.players.map((p) => ({ id: p.id, name: p.name, isHost: p.isHost, isBot: p.isBot, color: p.color }))
      });
    });
    return { t: 'LOBBIES', list };
  }

  broadcastLobbyDirectory() {
    const raw = JSON.stringify(this.getLobbyListPayload());
    this.getHomeSockets().forEach((ws) => {
      try { ws.send(raw); } catch (_) {}
    });
  }

  broadcastRoom(lobby, obj) {
    const raw = JSON.stringify(obj);
    lobby.sockets.forEach((ws) => {
      try { ws.send(raw); } catch (_) {}
    });
  }

  syncRoom(lobby) {
    this.broadcastRoom(lobby, {
      t: 'S',
      ph: lobby.phase,
      pl: lobby.players,
      lc: lobby.leftCount,
      rd: lobby.round,
      mr: lobby.maxRounds || 0,
      mp: lobby.maxPlayers || DEFAULT_MAX_PLAYERS,
      oc: 1,
      to: lobby.turnOrder,
      ti: lobby.turnIndex,
      an: lobby.answers,
      vo: lobby.votes,
      lv: lobby.lockedVoters,
      tl: lobby.timeLeft,
      rs: lobby.results,
      qp: (lobby.queuedPlayers || []).map((p) => ({ id: p.id, name: p.name, color: p.color })),
      jr: (lobby.joinRequests || []).map((r) => ({ reqId: r.reqId, name: r.name }))
    });
    this.broadcastLobbyDirectory();
    this.saveLobbies();
  }

  async scheduleNextTick() {
    let needsTick = false;
    this.lobbies.forEach((l) => {
      if (l.phase === 'starting' || l.phase === 'poll' || l.botActionAt) needsTick = true;
    });
    if (needsTick) {
      await this.ctx.storage.setAlarm(Date.now() + 1000);
    }
  }

  async alarm() {
    const now = Date.now();
    this.lobbies.forEach((lobby) => {
      if (lobby.phase === 'starting') {
        lobby.timeLeft -= 1;
        if (lobby.timeLeft <= 0) {
          this.startNewRound(lobby);
        } else {
          this.broadcastRoom(lobby, { t: 'T', tl: lobby.timeLeft });
        }
      } else if (lobby.phase === 'question' && lobby.botActionAt && now >= lobby.botActionAt) {
        lobby.botActionAt = 0;
        const [normalQ, oddQ] = QUESTION_BANK[lobby.currentQIndex];
        const oddId = lobby.currentOddIds[0];
        lobby.players.filter((p) => p.isBot).forEach((bot) => {
          const qFlatIdx = lobby.currentQIndex * 2 + (bot.id === oddId ? 1 : 0);
          lobby.answers[bot.id] = pickBotAnswer(qFlatIdx, bot.name);
        });
        if (Object.keys(lobby.answers).length >= lobby.players.length) {
          this.startPollPhase(lobby);
        } else {
          this.syncRoom(lobby);
        }
      } else if (lobby.phase === 'poll') {
        if (lobby.botActionAt && now >= lobby.botActionAt) {
          lobby.botActionAt = 0;
          lobby.players.filter((p) => p.isBot).forEach((bot) => {
            const pick = lobby.players[Math.floor(Math.random() * lobby.players.length)];
            lobby.votes[bot.id] = pick ? [pick.id] : [];
            if (!lobby.lockedVoters.includes(bot.id)) lobby.lockedVoters.push(bot.id);
          });
          if (lobby.lockedVoters.length >= lobby.players.length) {
            this.endPollAndScore(lobby);
            return;
          }
          this.syncRoom(lobby);
        }
        lobby.timeLeft -= 1;
        if (lobby.timeLeft <= 0) {
          this.endPollAndScore(lobby);
        } else {
          this.broadcastRoom(lobby, { t: 'T', tl: lobby.timeLeft });
        }
      }
    });
    await this.scheduleNextTick();
  }

  startNewRound(lobby) {
    if (lobby.queuedPlayers && lobby.queuedPlayers.length > 0) {
      lobby.players.push(...lobby.queuedPlayers);
      lobby.queuedPlayers = [];
    }
    let available = QUESTION_BANK.map((_, i) => i).filter((i) => !lobby.usedQIndices.includes(i));
    if (available.length === 0) {
      lobby.usedQIndices = [];
      available = QUESTION_BANK.map((_, i) => i);
    }
    const qIdx = available[Math.floor(Math.random() * available.length)];
    lobby.usedQIndices.push(qIdx);
    lobby.currentQIndex = qIdx;

    const [normalQ, oddQ] = QUESTION_BANK[qIdx];
    lobby.round += 1;

    const ids = lobby.players.map((p) => p.id);
    const oddId = ids[Math.floor(Math.random() * ids.length)];
    lobby.currentOddIds = [oddId];
    lobby.turnOrder = [...ids].sort(() => Math.random() - 0.5);
    lobby.turnIndex = 0;
    lobby.answers = {};
    lobby.votes = {};
    lobby.lockedVoters = [];
    lobby.results = null;
    lobby.phase = 'question';
    lobby.timeLeft = 90;
    lobby.botActionAt = lobby.players.some((p) => p.isBot) ? Date.now() + 2500 : 0;

    lobby.players.forEach((p) => {
      const ws = lobby.sockets.get(p.id);
      this.send(ws, { t: 'Q', q: p.id === oddId ? oddQ : normalQ });
    });
    this.syncRoom(lobby);
  }

  startPollPhase(lobby) {
    lobby.phase = 'poll';
    lobby.timeLeft = lobby.players.length > 16 ? 75 : 45;
    lobby.votes = {};
    lobby.lockedVoters = [];
    lobby.botActionAt = lobby.players.some((p) => p.isBot) ? Date.now() + 1500 : 0;
    this.syncRoom(lobby);
  }

  endPollAndScore(lobby) {
    lobby.botActionAt = 0;
    const tally = {};
    lobby.players.forEach((p) => { tally[p.id] = 0; });
    Object.values(lobby.votes).forEach((arr) => {
      (arr || []).forEach((tid) => {
        if (tally[tid] !== undefined) tally[tid] += 1;
      });
    });

    const maxVotes = Math.max(0, ...Object.values(tally));
    const votedOddIds = maxVotes > 0
      ? Object.keys(tally).filter((id) => tally[id] === maxVotes)
      : [];

    const realOddSet = new Set(lobby.currentOddIds);
    const votedSet = new Set(votedOddIds);

    const deltas = {};
    lobby.players.forEach((p) => {
      let d = 0;
      if (realOddSet.has(p.id)) {
        d += votedSet.has(p.id) ? -24 : 20;
      }
      const theirVotes = lobby.votes[p.id] || [];
      if (theirVotes.length === 0) {
        d -= 30;
      } else {
        theirVotes.forEach((tid) => {
          if (realOddSet.has(tid)) d += 12;
          else d -= 10;
        });
      }
      deltas[p.id] = d;
      p.score += d;
    });

    const [normalQ, oddQ] = QUESTION_BANK[lobby.currentQIndex];
    lobby.results = {
      votedOddIds,
      realOddIds: lobby.currentOddIds,
      normalQ,
      oddQ,
      deltas,
      tally
    };
    lobby.phase = 'results';
    this.syncRoom(lobby);
  }

  removePlayerFromLobby(ws) {
    const { roomCode, playerId } = this.getMeta(ws);
    if (!roomCode || !playerId) return;
    const lobby = this.lobbies.get(roomCode);
    if (!lobby) return;

    lobby.sockets.delete(playerId);
    const qIdx = (lobby.queuedPlayers || []).findIndex((p) => p.id === playerId);
    if (qIdx !== -1) {
      const [qRemoved] = lobby.queuedPlayers.splice(qIdx, 1);
      this.broadcastRoom(lobby, { t: 'N', k: 'leave', m: `${qRemoved.name} left the queue.` });
      this.syncRoom(lobby);
      return;
    }
    const idx = lobby.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
    const [removed] = lobby.players.splice(idx, 1);
    lobby.leftCount += 1;

    if (lobby.players.filter((p) => !p.isBot).length === 0) {
      this.lobbies.delete(roomCode);
      this.broadcastLobbyDirectory();
      this.saveLobbies();
      return;
    }

    if (removed.isHost && lobby.players.length > 0) {
      const nextHost = lobby.players.find((p) => !p.isBot) || lobby.players[0];
      nextHost.isHost = true;
      this.send(lobby.sockets.get(nextHost.id), { t: 'ROLE', role: 'host' });
      this.broadcastRoom(lobby, { t: 'N', k: 'info', m: `${nextHost.name} is now the Host.` });
    }

    this.broadcastRoom(lobby, { t: 'N', k: 'leave', m: `${removed.name} left the lobby.` });

    if (lobby.phase === 'starting' && lobby.players.length < MIN_PLAYERS) {
      lobby.phase = 'waiting';
      this.broadcastRoom(lobby, { t: 'N', k: 'warn', m: 'Countdown cancelled (need 4+ players).' });
    }
    this.syncRoom(lobby);
  }

  async webSocketMessage(ws, raw) {
    let msg;
    try { msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch { return; }

    if (msg.t === 'LIST') {
      this.send(ws, this.getLobbyListPayload());
      return;
    }

    if (msg.t === 'CREATE') {
      const code = String(msg.c || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 14);
      const name = String(msg.n || 'Host').trim().slice(0, 16) || 'Host';
      if (code.length < 3) {
        this.send(ws, { t: 'E', m: 'Room code must be at least 3 characters.' });
        return;
      }
      if (this.lobbies.has(code)) {
        this.send(ws, { t: 'E', m: `Room "${code}" already exists.` });
        return;
      }
      const rawMr = parseInt(msg.mr, 10);
      const maxRounds = (!isNaN(rawMr) && rawMr > 0) ? Math.min(50, rawMr) : 0;
      const rawMp = parseInt(msg.mp, 10);
      const maxPlayers = (!isNaN(rawMp) && rawMp >= MIN_PLAYERS) ? Math.min(MAX_PLAYERS_CAP, rawMp) : DEFAULT_MAX_PLAYERS;
      const pid = 'p_' + Math.random().toString(36).slice(2, 8);
      const lobby = {
        code,
        phase: 'waiting',
        players: [{ id: pid, name, score: 0, isHost: true, isBot: false, color: AVATAR_COLORS[0] }],
        sockets: new Map([[pid, ws]]),
        leftCount: 0,
        round: 0,
        maxRounds,
        maxPlayers,
        turnOrder: [],
        turnIndex: 0,
        answers: {},
        votes: {},
        lockedVoters: [],
        timeLeft: 0,
        results: null,
        usedQIndices: [],
        currentQIndex: -1,
        currentOddIds: [],
        botActionAt: 0,
        queuedPlayers: [],
        joinRequests: [],
        pendingReqSockets: new Map()
      };
      this.lobbies.set(code, lobby);
      this.setMeta(ws, { roomCode: code, playerId: pid });
      this.send(ws, { t: 'W', id: pid, rc: code, role: 'host' });
      this.syncRoom(lobby);
      return;
    }

    if (msg.t === 'REQ_JOIN') {
      const code = String(msg.c || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      const name = String(msg.n || 'Player').trim().slice(0, 16) || 'Player';
      const lobby = this.lobbies.get(code);
      if (!lobby) {
        this.send(ws, { t: 'JOIN_DENIED', m: `Lobby "${code}" not found.` });
        return;
      }
      const maxP = lobby.maxPlayers || DEFAULT_MAX_PLAYERS;
      if (lobby.players.length + (lobby.queuedPlayers ? lobby.queuedPlayers.length : 0) >= maxP) {
        this.send(ws, { t: 'JOIN_DENIED', m: `Lobby is full (${maxP}/${maxP} players).` });
        return;
      }
      const reqId = 'req_' + Math.random().toString(36).slice(2, 8);
      if (!lobby.joinRequests) lobby.joinRequests = [];
      if (!lobby.pendingReqSockets) lobby.pendingReqSockets = new Map();
      lobby.joinRequests.push({ reqId, name });
      lobby.pendingReqSockets.set(reqId, ws);
      this.syncRoom(lobby);
      return;
    }

    if (msg.t === 'J') {
      const code = String(msg.c || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      const name = String(msg.n || 'Player').trim().slice(0, 16) || 'Player';
      const lobby = this.lobbies.get(code);
      if (!lobby) {
        this.send(ws, { t: 'E', m: `Lobby "${code}" not found.` });
        return;
      }
      const maxP = lobby.maxPlayers || DEFAULT_MAX_PLAYERS;
      if (lobby.players.length >= maxP) {
        this.send(ws, { t: 'E', m: `Lobby is full (${maxP}/${maxP} players).` });
        return;
      }
      if (lobby.phase !== 'waiting') {
        this.send(ws, { t: 'E', m: 'Game already in progress.' });
        return;
      }
      const pid = 'p_' + Math.random().toString(36).slice(2, 8);
      const player = {
        id: pid,
        name,
        score: 0,
        isHost: false,
        isBot: false,
        color: AVATAR_COLORS[lobby.players.length % AVATAR_COLORS.length]
      };
      lobby.players.push(player);
      lobby.sockets.set(pid, ws);
      this.setMeta(ws, { roomCode: code, playerId: pid });
      this.send(ws, { t: 'W', id: pid, rc: code, role: 'guest' });
      this.broadcastRoom(lobby, { t: 'N', k: 'join', m: `${player.name} joined the lobby!` });
      this.syncRoom(lobby);
      return;
    }

    const { roomCode, playerId } = this.getMeta(ws);
    const lobby = this.lobbies.get(roomCode);
    if (!lobby) return;
    const sender = lobby.players.find((p) => p.id === playerId);
    if (!sender) return;

    if (msg.t === 'SET_MAX' && sender.isHost && lobby.phase === 'waiting') {
      const rawMp = parseInt(msg.mp, 10);
      const minAllowed = Math.max(MIN_PLAYERS, lobby.players.length);
      const nextMax = Math.max(minAllowed, Math.min(MAX_PLAYERS_CAP, isNaN(rawMp) ? DEFAULT_MAX_PLAYERS : rawMp));
      lobby.maxPlayers = nextMax;
      this.broadcastRoom(lobby, { t: 'N', k: 'info', m: `Host set max players to ${nextMax}.` });
      this.syncRoom(lobby);
    } else if (msg.t === 'ADD_BOT' && sender.isHost && lobby.phase === 'waiting') {
      if (lobby.players.length >= (lobby.maxPlayers || DEFAULT_MAX_PLAYERS)) return;
      const used = new Set(lobby.players.map((p) => p.name));
      const available = BOT_ROSTER.filter((n) => !used.has(n));
      const name = available.length
        ? available[Math.floor(Math.random() * available.length)]
        : `Bot${lobby.players.length}`;
      const bot = {
        id: 'bot_' + Math.random().toString(36).slice(2, 7),
        name,
        score: 0,
        isHost: false,
        isBot: true,
        color: AVATAR_COLORS[lobby.players.length % AVATAR_COLORS.length]
      };
      lobby.players.push(bot);
      this.broadcastRoom(lobby, { t: 'N', k: 'join', m: `${bot.name} joined the lobby!` });
      this.syncRoom(lobby);
    } else if (msg.t === 'START' && sender.isHost && lobby.phase === 'waiting') {
      if (lobby.players.length < MIN_PLAYERS) {
        this.send(ws, { t: 'N', k: 'warn', m: `Need at least ${MIN_PLAYERS} players to start.` });
        return;
      }
      lobby.phase = 'starting';
      lobby.timeLeft = 6;
      this.syncRoom(lobby);
      await this.scheduleNextTick();
    } else if (msg.t === 'A' && lobby.phase === 'question') {
      if (lobby.answers[sender.id] !== undefined) return;
      lobby.answers[sender.id] = String(msg.v || '').trim().slice(0, 120) || '⏱️ (Skipped)';
      if (Object.keys(lobby.answers).length >= lobby.players.length) {
        this.startPollPhase(lobby);
        await this.scheduleNextTick();
      } else {
        this.syncRoom(lobby);
      }
    } else if (msg.t === 'V' && lobby.phase === 'poll') {
      if (lobby.lockedVoters.includes(sender.id)) return;
      const targetId = typeof msg.v === 'string' ? msg.v : (Array.isArray(msg.v) ? msg.v[0] : '');
      if (!targetId || !lobby.players.some((p) => p.id === targetId)) return;
      lobby.votes[sender.id] = [targetId];
      lobby.lockedVoters.push(sender.id);
      if (lobby.lockedVoters.length >= lobby.players.length) {
        this.endPollAndScore(lobby);
      } else {
        this.syncRoom(lobby);
      }
    } else if (msg.t === 'END_POLL' && sender.isHost && lobby.phase === 'poll') {
      this.endPollAndScore(lobby);
    } else if (msg.t === 'NEXT' && sender.isHost && lobby.phase === 'results') {
      if (lobby.maxRounds > 0 && lobby.round >= lobby.maxRounds) {
        lobby.botActionAt = 0;
        lobby.phase = 'gameover';
        this.syncRoom(lobby);
      } else {
        this.startNewRound(lobby);
        await this.scheduleNextTick();
      }
    } else if (msg.t === 'END_GAME' && sender.isHost && lobby.phase !== 'home' && lobby.phase !== 'gameover') {
      lobby.botActionAt = 0;
      lobby.phase = 'gameover';
      this.syncRoom(lobby);
    } else if (msg.t === 'RESP_JOIN' && sender.isHost) {
      const reqId = msg.reqId;
      const rIdx = (lobby.joinRequests || []).findIndex((r) => r.reqId === reqId);
      if (rIdx === -1) return;
      const [req] = lobby.joinRequests.splice(rIdx, 1);
      const reqWs = lobby.pendingReqSockets ? lobby.pendingReqSockets.get(reqId) : null;
      if (lobby.pendingReqSockets) lobby.pendingReqSockets.delete(reqId);

      const maxP = lobby.maxPlayers || DEFAULT_MAX_PLAYERS;
      if (!msg.allow || lobby.players.length + lobby.queuedPlayers.length >= maxP) {
        if (reqWs) this.send(reqWs, { t: 'JOIN_DENIED', m: msg.allow ? `Lobby is full (${maxP}/${maxP}).` : 'Host declined your join request.' });
        this.syncRoom(lobby);
        return;
      }

      const pid = 'p_' + Math.random().toString(36).slice(2, 8);
      const total = lobby.players.length + lobby.queuedPlayers.length;
      const newPlayer = {
        id: pid,
        name: req.name,
        score: 0,
        isHost: false,
        isBot: false,
        color: AVATAR_COLORS[total % AVATAR_COLORS.length]
      };
      if (lobby.phase === 'waiting') {
        lobby.players.push(newPlayer);
        if (reqWs) {
          lobby.sockets.set(pid, reqWs);
          this.setMeta(reqWs, { roomCode: lobby.code, playerId: pid });
          this.send(reqWs, { t: 'W', id: pid, rc: lobby.code, role: 'guest' });
        }
        this.broadcastRoom(lobby, { t: 'N', k: 'join', m: `${newPlayer.name} joined the lobby!` });
      } else {
        lobby.queuedPlayers.push(newPlayer);
        if (reqWs) {
          lobby.sockets.set(pid, reqWs);
          this.setMeta(reqWs, { roomCode: lobby.code, playerId: pid });
          this.send(reqWs, { t: 'W_QUEUED', id: pid, rc: lobby.code, role: 'guest' });
        }
        this.broadcastRoom(lobby, { t: 'N', k: 'join', m: `${newPlayer.name} joined! Joining from next round.` });
      }
      this.syncRoom(lobby);
    } else if (msg.t === 'LEAVE') {
      this.removePlayerFromLobby(ws);
      this.setMeta(ws, { roomCode: null, playerId: null });
      this.send(ws, this.getLobbyListPayload());
    }
  }

  async webSocketClose(ws) {
    this.removePlayerFromLobby(ws);
  }

  async webSocketError(ws) {
    this.removePlayerFromLobby(ws);
  }
}
