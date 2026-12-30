/* All the built-in questions, tunes and drawings. Edit the lists to change the quiz. */
/* British telly with every word swapped: [clue, answer] */
const SETS = {
  'Telly 1': [['Just Jokers and Ponies', 'Only Fools and Horses'], ['Defective Tall Buildings', 'Fawlty Towers'], ['Maintaining Outward Looks', 'Keeping Up Appearances'], ["Father's Soldiers", "Dad's Army"], ['Final Drops of the July Vino', 'Last of the Summer Wine'], ['Is Anyone Attending to You?', 'Are You Being Served?'], ['Dark Snake', 'Blackadder'], ['A Lovely Existence', 'The Good Life'], ['Never, Ever Shut', 'Open All Hours'], ['Winged Creatures Sharing One Plume', 'Birds of a Feather']],
  'Telly 2': [['Crowning Road', 'Coronation Street'], ['Certain Mums Possess Them', "Some Mothers Do 'Ave 'Em"], ['Twelve Inches Inside the Tomb', 'One Foot in the Grave'], ['Totally Marvellous', 'Absolutely Fabulous'], ['Sightless Romantic Evening', 'Blind Date'], ['The Age Group Contest', 'The Generation Game'], ['Summit of the Fizzy Drinks', 'Top of the Pops'], ['Ascending Moisture', 'Rising Damp'], ['Sapphire Pete', 'Blue Peter'], ['Blokes Misbehaving', 'Men Behaving Badly']],
};
/* wine names: [name, 'Real' or 'Made up', a line for the TV] */
const WINES = [
  ['Fat Bastard', 'Real', 'A French wine, launched in 1998.'],
  ['Vicar’s Wobble', 'Made up', 'But someone should.'],
  ['Cat’s Pee on a Gooseberry Bush', 'Real', 'A Sauvignon Blanc from New Zealand.'],
  ['Llama on the Landing', 'Made up', 'No llamas, no landing.'],
  ['Goats do Roam', 'Real', 'South African. Say it fast: Côtes du Rhône.'],
  ['The Soggy Bishop', 'Made up', 'Sadly not on the shelves.'],
  ['Elephant on a Tightrope', 'Real', 'From the Languedoc in France.'],
  ['Marilyn Merlot', 'Real', 'From California’s Napa Valley.'],
  ['Two Nuns and a Tractor', 'Made up', 'It sounds like the start of a joke.'],
  ['Arrogant Frog', 'Real', 'French, and in on the joke.'],
  ['Badger’s Divorce', 'Made up', 'The badgers are still together.'],
  ['Regret by the Glass', 'Made up', 'That’s just tomorrow morning.'],
  ['Screw Kappa Napa', 'Real', 'A Californian wine with a screw cap.'],
  ['Auntie’s Other Handbag', 'Made up', 'The one with the gin in it.'],
];
/* British advert slogans with the end missing: [start, answer] */
const SLOGANS = {
  'Adverts 1': [['Have a break…', 'Have a Kit Kat'], ['It does exactly what it says…', 'On the tin'], ['Should’ve gone to…', 'Specsavers'], ['For mash, get…', 'Smash'], ['Never knowingly…', 'Undersold'], ['And all because the lady loves…', 'Milk Tray'], ['It’s good to…', 'Talk'], ['Happiness is a cigar called…', 'Hamlet'], ['Maybe she’s born with it. Maybe it’s…', 'Maybelline'], ['A Mars a day helps you…', 'Work, rest and play'], ['I bet he drinks…', 'Carling Black Label'], ['You know when you’ve been…', 'Tango’d']],
  'Adverts 2': [['Beanz Meanz…', 'Heinz'], ['Every little…', 'Helps'], ['It’s finger lickin’…', 'Good'], ['Go to work on…', 'An egg'], ['Hands that do dishes can feel soft as your face, with mild green…', 'Fairy Liquid'], ['The best a man…', 'Can get'], ['Refreshes the parts other beers…', 'Cannot reach'], ['Put a tiger…', 'In your tank'], ['Everyone’s a…', 'Fruit and Nut case'], ['The mint with…', 'The hole'], ['Vorsprung…', 'Durch Technik'], ['The sweet you can eat between meals…', 'Without ruining your appetite']],
};
/* sweets and chocolate as cryptic clues: [clue, answer] */
const SWEETS = [['The red planet', 'Mars'], ['King of the jungle', 'Lion'], ['A very posh road', 'Quality Street'], ['A tiny wave', 'Ripple'], ['Lunch on a blanket', 'Picnic'], ['Romantic organs', 'Love Hearts'], ['A healthy pudding', 'Fruit Salad'], ['A bird in a dinner jacket', 'Penguin'], ['A card game where you aim for 21', 'Black Jack'], ['A Valentine’s Day bouquet', 'Roses'], ['Somewhere to dance till 2am', 'Club'], ['Our whole starry neighbourhood', 'Milky Way'], ['Ringo Starr uses two of these', 'Drumstick'], ['A subject of conversation', 'Topic'], ['A wanderer with no fixed plans', 'Drifter']];
/* film songs, one per line: song – artist = every film that counts, separated by a slash */
const SONGS = `Moon River – Audrey Hepburn = Breakfast at Tiffany's
Stayin' Alive – Bee Gees = Saturday Night Fever / Airplane!
Mrs. Robinson – Simon & Garfunkel = The Graduate / Forrest Gump
Diamonds Are a Girl's Best Friend – Marilyn Monroe = Gentlemen Prefer Blondes / Moulin Rouge!
You're the One That I Want – John Travolta & Olivia Newton-John = Grease
Raindrops Keep Fallin' on My Head – B.J. Thomas = Butch Cassidy and the Sundance Kid / Forrest Gump / Spider-Man 2
My Favorite Things – Julie Andrews = The Sound of Music
Unchained Melody – The Righteous Brothers = Ghost / Unchained
Over the Rainbow – Judy Garland = The Wizard of Oz
Big Spender – Shirley Bassey = Sweet Charity
As Time Goes By – Dooley Wilson = Casablanca / Play It Again, Sam / Sleepless in Seattle
The Bare Necessities – Phil Harris = The Jungle Book
Take My Breath Away – Berlin = Top Gun
Cheek to Cheek – Fred Astaire = Top Hat / The English Patient / The Green Mile / The Purple Rose of Cairo
(I've Had) The Time of My Life – Bill Medley & Jennifer Warnes = Dirty Dancing`;
/* waiting-room tunes, all long out of copyright. Capital = octave 4, small = octave 5, number = beats */
const CAROLS = [
  ['Happy Birthday', 110, 'G.75 G.25 A1 G1 c1 B2 G.75 G.25 A1 G1 d1 c2 G.75 G.25 g1 e1 c1 B1 A1 f.75 f.25 e1 c1 d1 c2'],
  ['Can-can', 200, 'G2 A.5 c.5 B.5 A.5 d1 d1 d.5 e.5 B.5 c.5 A1 A1 A.5 c.5 B.5 A.5 G.5 g.5 f#.5 e.5 d.5 c.5 B.5 A.5 G2 A.5 c.5 B.5 A.5 d1 d1 d.5 e.5 B.5 c.5 A1 A1 A.5 c.5 B.5 A.5 G.5 d.5 A.5 B.5 G1'],
  ['Ode to Joy', 150, 'E1 E1 F1 G1 G1 F1 E1 D1 C1 C1 D1 E1 E1.5 D.5 D2 E1 E1 F1 G1 G1 F1 E1 D1 C1 C1 D1 E1 D1.5 C.5 C2'],
  ['The Blue Danube', 170, 'C1 C1 E1 G1 G2 g1 g2 e1 e2 C1 C1 E1 G1 G2 g1 g2 f1 f2 B,1 B,1 D1 A1 A2 a1 a2 f1 f2'],
];
/* photos from Wikimedia Commons, all free to reuse with credit: [answer, file name, photographer, licence] */
const PHOTOS = {
  'Sweet jar': [
    ['Jelly babies', 'Jelly babies.jpg', 'father_jack on Flickr', 'CC BY 2.0'],
    ['Pear drops', 'Pear drops.jpg', 'Kate Hopkins', 'CC BY 2.0'],
    ['Smarties', 'Smarties-UK-Candies.jpg', 'Evan-Amos', 'CC0'],
    ['Mint humbugs', 'Mint humbugs.jpg', 'Ka Faraq Gatri', 'CC BY-SA 3.0'],
    ['Liquorice allsorts', 'Liquorice allsorts 2010.jpg', 'Ali K', 'CC BY-SA 3.0'],
    ['Toffee apples', 'Red Toffee Apples - panoramio.jpg', 'Public Domain Photos', 'CC BY 3.0'],
    ['Sherbet lemons', 'Sherbet lemons 1.jpg', 'Mx. Granger', 'CC0'],
    ['Wine gums', 'Maynards-Wine-Gums.jpg', 'Evan-Amos', 'CC0'],
    ['Cinder toffee (or honeycomb)', 'Cinder Toffee.jpg', 'Londonsista', 'Public domain'],
    ['Barley sugar', 'Barley sugar travel sweets.jpg', 'Ajsimpkin', 'CC BY-SA 4.0'],
    ['Edinburgh rock', 'Edinburgh Rock.jpg', 'Mebanana', 'Public domain'],
  ],
  'Chocolate bars': [
    ['Maltesers', 'Maltesers-Pile-and-Split.jpg', 'Evan-Amos', 'Public domain'],
    ['Crunchie', 'Cadbury-Crunchie-Split.jpg', 'Evan-Amos', 'Public domain'],
    ['Walnut Whip', 'Walnut-Whip-Split.jpg', 'Evan-Amos', 'CC0'],
    ['Flake', 'Cadbury-Flake-Split.jpg', 'Evan-Amos', 'Public domain'],
    ['Bounty', 'Bounty-Split.jpg', 'Evan-Amos', 'Public domain'],
    ['Curly Wurly', 'Curly-Wurly-Split.jpg', 'Evan-Amos', 'Public domain'],
    ['Creme Egg', 'Cadbury-Creme-Egg-Whole-&-Split.jpg', 'Evan-Amos', 'CC0'],
    ['Double Decker', 'Cadbury-Double-Decker-Split.jpg', 'Evan-Amos', 'CC BY-SA 3.0'],
    ['Toblerone', 'Toblerone-Split.jpg', 'Evan-Amos', 'Public domain'],
    ['Kit Kat', 'Kit-Kat-Split.jpg', 'Evan-Amos', 'Public domain'],
    ["Fry's Turkish Delight", 'Frys-Turkish-Delight-Split.jpg', 'Evan-Amos', 'CC0'],
    ['Aero', 'Aero-Bar-Split.jpg', 'Evan-Amos', 'Public domain'],
    ["Tunnock's Caramel Wafer", 'Tunnocks-Caramel-Wafer-Split.jpg', 'Evan-Amos', 'CC0'],
    ['Wispa', 'Wispa-Split.jpg', 'Evan-Amos', 'Public domain'],
    ['Yorkie', 'Yorkie split (13405969595).jpg', 'Bodo', 'CC BY 2.0'],
  ],
};
const photoUrl = f => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=1280`;
/* pictures for the three games */
const art = (bg, b) => `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" style="background:${bg}" aria-hidden="true"><rect width="600" height="400" fill="${bg}"/>${b}</svg>`;
const PICS = {
  wine: art('#e9d3f2', '<ellipse cx="300" cy="372" rx="200" ry="12" fill="#c4a2d3"/><path d="M196 40h48v84q40 22 40 72v160q0 14-14 14H170q-14 0-14-14V196q0-50 40-72z" fill="#1f5b45" stroke="#24040f" stroke-width="8"/><path d="M192 34h56v44h-56z" fill="#c2256b" stroke="#24040f" stroke-width="8"/><path d="M156 210h128v96H156z" fill="#fffaf3" stroke="#24040f" stroke-width="7"/><text x="220" y="284" text-anchor="middle" font-family="Limelight,serif" font-size="76" fill="#c2256b">?</text><path d="M344 130h124q14 124-62 134-76-10-62-134z" fill="#fff" opacity=".7"/><path d="M341 176h130q-4 82-65 88-61-6-65-88z" fill="#a3123f"/><path d="M344 130h124q14 124-62 134-76-10-62-134zM406 264v92M362 362h88" fill="none" stroke="#24040f" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'),
  ads: art('#ffc9a3', '<ellipse cx="300" cy="372" rx="210" ry="12" fill="#e29a69"/><path d="M190 280l-34 90M410 280l34 90" stroke="#24040f" stroke-width="16" stroke-linecap="round"/><rect x="76" y="60" width="448" height="230" rx="18" fill="#fffaf3" stroke="#24040f" stroke-width="9"/><rect x="100" y="84" width="400" height="182" rx="8" fill="#d8431f"/><path d="M130 124h250M130 164h190" stroke="#fffaf3" stroke-width="20" stroke-linecap="round"/><path d="M130 220h340" stroke="#ffd166" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 30"/><g fill="#ffd166" stroke="#24040f" stroke-width="6"><circle cx="76" cy="60" r="17"/><circle cx="524" cy="60" r="17"/><circle cx="300" cy="50" r="17"/><circle cx="188" cy="54" r="13"/><circle cx="412" cy="54" r="13"/></g>'),
  pic: art('#ffd7e4', '<ellipse cx="300" cy="368" rx="150" ry="14" fill="#eba3bf"/><path d="M190 110h220q40 40 40 110v100q0 44-44 44H194q-44 0-44-44V220q0-70 40-110z" fill="#fff" opacity=".75"/><g><circle cx="206" cy="318" r="34" fill="#e5304f"/><circle cx="276" cy="326" r="34" fill="#ffc21f"/><circle cx="346" cy="318" r="34" fill="#2f9f83"/><circle cx="404" cy="300" r="32" fill="#8b3fb0"/><circle cx="240" cy="262" r="32" fill="#4aa8e0"/><circle cx="312" cy="262" r="34" fill="#ff5f9e"/><circle cx="376" cy="244" r="28" fill="#ffc21f"/><circle cx="196" cy="222" r="26" fill="#8b3fb0"/></g><path d="M190 110h220q40 40 40 110v100q0 44-44 44H194q-44 0-44-44V220q0-70 40-110z" fill="none" stroke="#24040f" stroke-width="8"/><path d="M178 130q-14 60-10 150" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round"/><rect x="176" y="56" width="248" height="56" rx="14" fill="#c2256b" stroke="#24040f" stroke-width="8"/><path d="M200 172h200v56H200z" fill="#fffaf3" stroke="#24040f" stroke-width="6"/><text x="300" y="213" text-anchor="middle" font-family="Limelight,serif" font-size="36" fill="#c2256b">Sweets</text>'),
  mus: art('#ffd166', '<ellipse cx="300" cy="366" rx="190" ry="14" fill="#d9a23a"/><circle cx="230" cy="210" r="142" fill="#24040f"/><circle cx="230" cy="210" r="142" fill="none" stroke="#6b4b58" stroke-width="5"/><g fill="#ffd166"><circle cx="230" cy="124" r="34"/><circle cx="312" cy="184" r="34"/><circle cx="281" cy="280" r="34"/><circle cx="179" cy="280" r="34"/><circle cx="148" cy="184" r="34"/><circle cx="230" cy="210" r="14"/></g><path d="M230 352h230v-40H330" fill="#24040f"/><g fill="#fffaf3"><path d="M352 324h16v16h-16zM384 324h16v16h-16zM416 324h16v16h-16z"/></g><path d="M430 250V96l92-22v140" fill="none" stroke="#6d0f3a" stroke-width="20" stroke-linejoin="round"/><ellipse cx="406" cy="252" rx="34" ry="26" fill="#6d0f3a"/><ellipse cx="498" cy="216" rx="34" ry="26" fill="#6d0f3a"/>'),
  titles: art('#8fdcd8', '<ellipse cx="300" cy="372" rx="190" ry="12" fill="#5fb3b0"/><path d="M300 92L220 14M300 92l74-84" stroke="#24040f" stroke-width="9" stroke-linecap="round"/><circle cx="220" cy="14" r="10" fill="#24040f"/><circle cx="374" cy="10" r="10" fill="#24040f"/><path d="M190 340l-20 32M410 340l20 32" stroke="#24040f" stroke-width="14" stroke-linecap="round"/><rect x="120" y="88" width="360" height="256" rx="28" fill="#a4602f" stroke="#24040f" stroke-width="8"/><rect x="146" y="114" width="240" height="204" rx="36" fill="#0b6470" stroke="#24040f" stroke-width="8"/><path d="M166 160q6-28 40-30" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".7"/><path d="M206 194h108m-20-18l20 18-20 18M326 246H218m20-18l-20 18 20 18" fill="none" stroke="#ffd166" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><circle cx="432" cy="156" r="22" fill="#ffd166" stroke="#24040f" stroke-width="6"/><circle cx="432" cy="216" r="22" fill="#ffd166" stroke="#24040f" stroke-width="6"/><path d="M412 262h40M412 280h40M412 298h40" stroke="#24040f" stroke-width="7"/>'),
};
const bell = i => `<svg viewBox="0 0 100 130" aria-hidden="true"><circle cx="50" cy="62" r="46" fill="#24040f"/><circle cx="50" cy="62" r="34" fill="none" stroke="#6b4b58" stroke-width="3"/><circle cx="50" cy="62" r="18" fill="${['#ffd166', '#ff8fb5', '#fffaf3', '#5fd0b8'][i % 4]}"/><circle cx="50" cy="62" r="4" fill="#24040f"/><path d="M24 40q8-14 22-18" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/></svg>`;
