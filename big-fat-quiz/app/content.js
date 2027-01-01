/* All the built-in questions, tunes and drawings. Edit the lists to change the quiz. */

/* Food on screen: [answer, picture, crop]. A picture starting with / is a still on TMDB; anything else is a Wikimedia Commons
   photo, credited in CREDITS. The crop is [centre across, centre down, zoom], used to hide faces that give the answer away */
const FILMS = [
  ['Ratatouille', '/pFIQZaWSyn4YAdE9jGriCTnTDZB.jpg'],
  ['Lady and the Tramp', '/xJbWJK3NAMCzknfCFdMUYekNezS.jpg', [.42, .84, 2.5]],
  ['A Minecraft Movie', '/jJxNs0RxjqqQrcEMtwCBUkFAmQ1.jpg'],
  ['Snow White and the Seven Dwarfs', '/mj49CIBG80FY5KS2hF16g4v7wqr.jpg'],
  ['Elf', '/16y6iJFzGckzuMpUsJDwHeh1XL4.jpg', [.6, .84, 3]],
  ['Kung Fu Panda', '/yKoaoJohMaYRgK5tCDzeSgucCVM.jpg', [.5, .78, 2.2]],
  ['Charlie and the Chocolate Factory', '/xYcGJWYPatkuJaakOntdqlamilp.jpg', [.25, .75, 2.6]],
  ['Paddington 2', '/aX97WTVDRwhJVEjTUxuPh0N7rlc.jpg'],
  ['Cloudy with a Chance of Meatballs', '/oM2aH8ra0zrbZ7n5CuJOo8NZC0U.jpg'],
  ['Matilda', '/qq4pNwa1aImdKzKO2OwppqCGoBq.jpg', [.74, .72, 2]],
  ['Jurassic Park', '/scBMhIzC7BeREiPcALscxnoTxOA.jpg'],
  ['Wallace & Gromit', '/i8OZnWvO8nvHIbuot6bJw0MiF3I.jpg', [.56, .78, 2.3]],
  ['Home Alone', '/gqi0faVa8GvgcG991QL2ZrL3ECw.jpg'],
  ['The Grand Budapest Hotel', '/fkkVFPgZsDTRtlvhJMIxVUaxO02.jpg'],
  ['Turning Red', '/zvZwmIvuiiI7fuA6KzS9fjGcrN.jpg'],
];
const TELLY = [
  ['SpongeBob SquarePants', '/AcXp8S8j37JFBMGdohfryJu1PsG.jpg', [.79, .56, 1.7]],
  ['The Simpsons', '/7G1KjBt1yvhUzwHFZNsKET3exea.jpg', [.45, .32, 2.3]],
  ['Friends', '/49W5shiaO1VYhHErOt2tJXCqfz0.jpg', [.64, .5, 1.6]],
  ['Stranger Things', 'Eggo toaster waffle.jpg'],
  ['The Great British Bake Off', '/5RBMKe1NVkFt1F6qc5WBsoJnz0j.jpg', [.5, .8, 2.4]],
  ['Squid Game', '/2BgUqkgbVLO9e94379cMK0oJmca.jpg', [.67, .2, 3]],
  ['Mr. Bean', '/3ILUdTEetxZZ8RkPxf5e0H9pCcP.jpg'],
  ['Breaking Bad', '/eQYTr6cH834QyF3cE1VQymwolE1.jpg'],
  ['iCarly', 'Spaghetti Tacos.jpg'],
  ['Brooklyn Nine-Nine', '/kv3hQDVh07iEH1SnYRmHaW3gB72.jpg'],
  ['Fawlty Towers', '/k024glDgcdmTiGLaRG191y3zrdr.jpg'],
  ['The Bear', '/tozmBQ8uVVmt8ATpoMPJmx0l8FG.jpg'],
];

/* made-up foods: [name, what it is, 'Real' if it is in a film or show or 'Made up' if we invented it, a line for the TV] */
const FOODS = [
  ['The Sloppy Jessica', 'A messy, cheesy sandwich that wrecks any diet', 'Real', 'Gina’s lunch in Brooklyn Nine-Nine.'],
  ['The Angry Brenda', 'A jacket potato stuffed with chilli, then deep-fried', 'Made up', 'But we’d eat it.'],
  ['The Naco', 'Nachos wrapped up in a burrito', 'Real', 'Ron Stoppable’s invention in Kim Possible.'],
  ['Goblin Toast', 'Bread fried in bright green garlic butter', 'Made up', 'No goblins were harmed.'],
  ['Milk Steak', 'A steak boiled in milk', 'Real', 'Charlie’s favourite in It’s Always Sunny in Philadelphia.'],
  ['The Good Morning Burger', 'Over a pound of beef soaked in butter, with bacon, ham and a fried egg', 'Real', 'Homer drools over it in The Simpsons.'],
  ['The Floppy Kevin', 'A hot dog served in a folded waffle', 'Made up', 'Poor Kevin.'],
  ['Popplers', 'Moreish little snacks found on an alien planet', 'Real', 'From Futurama. They turn out to be alien babies.'],
  ['Moon Gravy', 'Silver gravy that glows in the dark', 'Made up', 'Yorkshire would never allow it.'],
  ['The Everything Burrito', 'A burrito with absolutely everything in it', 'Real', 'Jake makes it in Adventure Time.'],
  ['Thunder Trifle', 'Trifle with popping candy and chilli jelly', 'Made up', 'Somebody call Bake Off.'],
  ['Tubby Custard', 'Pink, gloopy and served by a machine', 'Real', 'Straight from the Teletubbies.'],
  ['Uncle Barry’s Beef Yoghurt', 'The only yoghurt with a gravy corner', 'Made up', 'Thank goodness.'],
  ['The Moist Maker', 'A turkey sandwich with a gravy-soaked slice in the middle', 'Real', 'Ross loses his temper over it in Friends.'],
  ['The Pickle Nigel', 'A giant gherkin stuffed with cheese and crisps', 'Made up', 'Sorry, Nigel.'],
  ['Captain’s Fish Doughnut', 'Battered cod in a ring, dusted with sugar', 'Made up', 'Whitby can relax.'],
];

/* who has to answer: 'old' is the grown-ups, 'young' is the captains. [who, question, answer] */
const SWAP = [
  ['old', 'Grand Theft Auto 6 has two main characters. One is Jason. Who’s the other?', 'Lucia'],
  ['young', 'Before Spotify, which plastic thing full of songs did people rewind with a pencil?', 'Cassette'],
  ['old', 'Which two numbers, said together, drove teachers up the wall?', '67'],
  ['young', 'Which shop did families go to on a Friday night to rent a film?', 'Blockbuster'],
  ['old', 'What do you jump out of at the start of a Fortnite match?', 'The Battle Bus'],
  ['young', 'Which game did everyone play on their old Nokia, eating dots and getting longer?', 'Snake'],
  ['old', 'A baby monkey went viral in 2026 for cuddling an IKEA orangutan. What’s his name?', 'Punch'],
  ['young', 'Hannibal, Face, B.A. and Murdock were in which 80s TV team?', 'The A-Team'],
  ['old', 'Collins Dictionary’s word of 2026 means outshining someone, usually on looks. What is it?', 'Mogging'],
  ['young', 'Scary, Sporty, Baby, Ginger and Posh were in which band?', 'Spice Girls'],
  ['old', 'Which British YouTuber launched Prime with Logan Paul?', 'KSI'],
  ['young', 'Which Sony gadget let you listen to tapes while you walked about?', 'Walkman'],
  ['old', 'If someone has “rizz”, what have they got?', 'Charm'],
  ['young', 'Which furry 1998 toy had big ears, talked gibberish and wouldn’t shut up?', 'Furby'],
  ['old', 'GTA 6 is set in Vice City. Which real American city is it based on?', 'Miami'],
  ['young', 'Which colourful puzzle cube was named after its Hungarian inventor?', 'Rubik’s Cube'],
];

/* Answer Smash, grouped by what the picture shows: [question, its answer, the picture, the letters they share, photo on Wikimedia Commons] */
const SMASH = {
  Food: ['Every picture is something to eat', [
    ['The blocky game with Creepers in it', 'Minecraft', 'Afternoon tea', 'aft', 'Scones and tea.jpg'],
    ['The YouTuber famous for giving away piles of cash', 'MrBeast', 'Easter egg', 'east', 'Easter egg with foil.jpg'],
    ['The Queen of Pop who sang Like a Prayer', 'Madonna', 'Nachos', 'na', 'Nachos-cheese (cropped).jpg'],
    ['The England forward who celebrates with a shiver', 'Cole Palmer', 'Meringue', 'mer', 'Homemade meringues (16961016019).jpg'],
  ]],
  Animals: ['Every picture is an animal', [
    ['The England midfielder who joined Real Madrid in 2023', 'Jude Bellingham', 'Hamster', 'ham', 'Lovely pet Hamster P (4985402030).jpg'],
    ['The 90s keyring pet that died if you forgot to feed it', 'Tamagotchi', 'Chihuahua', 'chi', 'Chihuahua lala café claro.jpg'],
    ['The shop where you rented films on a Friday night', 'Blockbuster', 'Terrier', 'ter', 'Jack Russell Terrier 1.jpg'],
    ['The yellow arcade hero who gets chased by ghosts', 'Pac-Man', 'Manatee', 'man', 'Florida Manatee FWS 23.jpg'],
  ]],
  Places: ['Every picture is somewhere famous', [
    ['The online games platform where kids beg their parents for Robux', 'Roblox', 'Oxford', 'ox', 'Oxford - Roof of Radcliffe Camera - geograph.org.uk - 1329254.jpg'],
    ['Nintendo’s plumber with a moustache', 'Mario', 'Rio de Janeiro', 'rio', 'Christ the Redeemer - Cristo Redentor.jpg'],
    ['Peter Parker’s secret identity', 'Spider-Man', 'Manhattan', 'man', 'View of Empire State Building from Rockefeller Center New York City dllu.jpg'],
    ['Mufasa’s son in The Lion King', 'Simba', 'Barcelona', 'ba', 'Barcelona - Exterior of the Apse of the Sagrada Família - Western exposure.jpg'],
  ]],
  'Odd objects': ['It could be absolutely anything', [
    ['The Geordie duo who host I’m a Celebrity', 'Ant and Dec', 'Deckchair', 'dec', 'Deckchair 600.jpg'],
    ['The Norwegian striker who joined Man City in 2022', 'Erling Haaland', 'Land Rover', 'land', 'Land Rover Defender 110 Station Wagon 2016 - front.jpg'],
    ['The time traveller with a police box', 'Doctor Who', 'Whoopee cushion', 'who', 'Whoopee cushion.jpg'],
    ['The contest in a tent with Paul Hollywood', 'The Great British Bake Off', 'Office chair', 'off', 'Buerostuhl (fcm).jpg'],
  ]],
};

/* photographers for every Wikimedia Commons photo used above: file name → [name, licence] */
const CREDITS = {
  'Eggo toaster waffle.jpg': ['PenguinSnail', 'CC BY-SA 4.0'], 'Spaghetti Tacos.jpg': ['Pacamah', 'CC BY-SA 4.0'],
  'Scones and tea.jpg': ['AlphaLemur', 'CC BY-SA 4.0'], 'Deckchair 600.jpg': ['Sannse', 'CC BY-SA 3.0'], 'Easter egg with foil.jpg': ['Tiia Monto', 'CC BY-SA 4.0'], 'Nachos-cheese (cropped).jpg': ['chee.hong', 'CC BY 2.0'],
  'Lovely pet Hamster P (4985402030).jpg': ['kitty.green66', 'CC BY-SA 2.0'], 'Chihuahua lala café claro.jpg': ['Banne27', 'CC BY-SA 4.0'], 'Oxford - Roof of Radcliffe Camera - geograph.org.uk - 1329254.jpg': ['Peter Trimming', 'CC BY-SA 2.0'], 'Jack Russell Terrier 1.jpg': ['Plank', 'CC BY 3.0'],
  'Land Rover Defender 110 Station Wagon 2016 - front.jpg': ['DeFacto', 'CC BY-SA 4.0'], 'Whoopee cushion.jpg': ['Grombo', 'CC BY-SA 3.0'], 'Christ the Redeemer - Cristo Redentor.jpg': ['Arne Müseler', 'CC BY-SA 3.0 DE'], 'Buerostuhl (fcm).jpg': ['Frank C. Müller, Baden-Baden', 'CC BY-SA 4.0'],
  'Homemade meringues (16961016019).jpg': ['Ruth Hartnup', 'CC BY 2.0'], 'Florida Manatee FWS 23.jpg': ['Keith Ramos / USFWS', 'Public domain'], 'View of Empire State Building from Rockefeller Center New York City dllu.jpg': ['Dllu', 'CC BY-SA 4.0'], 'Barcelona - Exterior of the Apse of the Sagrada Família - Western exposure.jpg': ['Didier Descouens', 'CC BY-SA 4.0'],
};
const photoUrl = (f, w = 1280) => f[0] === '/' ? `https://image.tmdb.org/t/p/w${w}${f}` : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`;
const smashed = ([, a, b, both]) => a + b.slice(both.length);

/* waiting-room tunes, all long out of copyright. Capital = octave 4, small = octave 5, number = beats */
const TUNES = [
  ['Can-can', 200, 'G2 A.5 c.5 B.5 A.5 d1 d1 d.5 e.5 B.5 c.5 A1 A1 A.5 c.5 B.5 A.5 G.5 g.5 f#.5 e.5 d.5 c.5 B.5 A.5 G2 A.5 c.5 B.5 A.5 d1 d1 d.5 e.5 B.5 c.5 A1 A1 A.5 c.5 B.5 A.5 G.5 d.5 A.5 B.5 G1'],
  ['In the Hall of the Mountain King', 150, 'A,.5 B,.5 C.5 D.5 E.5 C.5 E1 D#.5 B,.5 D#1 D.5 B-,.5 D1 A,.5 B,.5 C.5 D.5 E.5 C.5 E.5 A.5 G.5 E.5 C.5 E.5 G2'],
  ['Ode to Joy', 150, 'E1 E1 F1 G1 G1 F1 E1 D1 C1 C1 D1 E1 E1.5 D.5 D2 E1 E1 F1 G1 G1 F1 E1 D1 C1 C1 D1 E1 D1.5 C.5 C2'],
];

/* pictures for the five games */
const art = (bg, body) => `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h600v400H0z" fill="${bg}"/>${body}</svg>`;
const _k = 'stroke="#120826" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"';
const PICS = {
  film: art('#ffb3a0', `<ellipse cx="300" cy="374" rx="230" ry="13" fill="#d9775f"/><path d="M84 176h250v186H84z" fill="#2a2140" ${_k}/><path d="M78 128l246-56 12 50-246 56z" fill="#fffdf5" ${_k}/><path d="M118 119l34 42M180 105l34 42M242 91l34 42" stroke="#120826" stroke-width="22"/><path d="M112 222h190M112 262h120" stroke="#fffdf5" stroke-width="10" stroke-linecap="round"/><path d="M366 190h164l-22 172H388z" fill="#fffdf5" ${_k}/><path d="M392 194l14 164M448 194v164M504 194l-14 164" stroke="#e0352b" stroke-width="24"/><g fill="#ffe08a" ${_k}><circle cx="386" cy="176" r="27"/><circle cx="430" cy="152" r="31"/><circle cx="480" cy="156" r="30"/><circle cx="516" cy="182" r="25"/><circle cx="454" cy="184" r="26"/></g>`),
  telly: art('#9fe3e6', `<ellipse cx="300" cy="374" rx="230" ry="13" fill="#61b6ba"/><path d="M236 20l64 62 74-66M180 346l-22 28M420 346l22 28" fill="none" ${_k}/><rect x="104" y="80" width="392" height="270" rx="30" fill="#e88b2e" ${_k}/><rect x="134" y="110" width="270" height="210" rx="22" fill="#fffdf5" ${_k}/><g fill="#120826"><circle cx="450" cy="146" r="17"/><circle cx="450" cy="196" r="17"/></g><path d="M432 246h36M432 270h36M432 294h36" ${_k}/><path d="M176 206q8-66 92-66t92 66z" fill="#f2a33a" ${_k}/><path d="M168 222q16-16 34 0t34 0 34 0 34 0 34 0 30 0" fill="none" stroke="#58a633" stroke-width="18" stroke-linecap="round"/><path d="M174 240h190v20H174z" fill="#7a3b18" ${_k}/><path d="M176 274h186q0 26-24 26H200q-24 0-24-26z" fill="#f2a33a" ${_k}/>`),
  fake: art('#c9ec9a', `<ellipse cx="300" cy="366" rx="240" ry="14" fill="#8dbb55"/><path d="M90 320h420q0 30-34 30H124q-34 0-34-30z" fill="#c8cfe0" ${_k}/><path d="M118 312q0-190 182-190t182 190z" fill="#eef2fb" ${_k}/><path d="M420 200q34 40 36 104" fill="none" stroke="#c8cfe0" stroke-width="18" stroke-linecap="round"/><circle cx="300" cy="100" r="24" fill="#ffd23f" ${_k}/><text x="300" y="292" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="150" fill="#3d7a1f">?</text>`),
  swap: art('#ffd08a', `<ellipse cx="300" cy="374" rx="240" ry="13" fill="#dd9a45"/><rect x="48" y="140" width="226" height="146" rx="16" fill="#3d3560" ${_k}/><path d="M76 166h170v62H76z" fill="#fffdf5"/><g fill="#fffdf5" ${_k}><circle cx="118" cy="240" r="19"/><circle cx="204" cy="240" r="19"/></g><path d="M96 286l14-26h102l14 26" fill="#6b5fa0" ${_k}/><path d="M366 150h148q48 0 56 92 4 58-30 62-26 2-48-44H388q-22 46-48 44-34-4-30-62 8-92 56-92z" fill="#2ba6de" ${_k}/><path d="M374 184v46M351 207h46" stroke="#120826" stroke-width="18" stroke-linecap="round"/><g ${_k}><circle cx="492" cy="188" r="13" fill="#ffd23f"/><circle cx="520" cy="212" r="13" fill="#e0352b"/></g><path d="M210 96q90-68 176-6M390 48l2 46-46-2M390 336q-90 50-176 0M212 378l-2-44 44 4" fill="none" ${_k}/>`),
  smash: art('#f7a8dd', `<path d="M300 16l34 84 78-58-20 92 104-4-80 62 92 46-104 10 36 88-82-50-20 100-50-90-72 68 10-96-104 20 74-70-98-40 104-14-44-86 86 48z" fill="#ffd23f" ${_k}/><g ${_k}><rect x="44" y="150" width="226" height="104" rx="18" fill="#fffdf5" transform="rotate(-7 157 202)"/><rect x="326" y="150" width="226" height="104" rx="18" fill="#7be0c0" transform="rotate(7 439 202)"/></g><g font-family="Lilita One,sans-serif" font-size="66" text-anchor="middle" fill="#120826"><text x="157" y="224" transform="rotate(-7 157 202)">SMA</text><text x="439" y="224" transform="rotate(7 439 202)">ASH</text></g>`),
};
