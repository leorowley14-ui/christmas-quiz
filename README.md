# Christmas quiz night

A family quiz for one TV and everyone's phones. No accounts and no app.

- **TV:** open `tv.html` on the laptop plugged into the TV.
- **Phones:** scan the QR code, or open the main page and type the room code.

There are six games, a leaderboard after each round and a final one at the end. Questions are in
`app/content.js`, and `answers.html` lists the answers for the host. Pictures and music you add stay in
your own browser and are never uploaded.

The laptop runs the game. Phones and laptop pass encrypted messages through free public relays
(broker.emqx.io and broker.hivemq.com), so everyone needs internet but not the same Wi-Fi.
Room codes keep strangers out by obscurity, not strong security: do not send anything private.

Everything is plain HTML, CSS and JavaScript with no build step. `vendor/` holds MQTT.js and
qrcode-generator, both MIT licensed.

Film pictures can come from TMDB with your own key, which is kept in your browser and is not in this
repository. This product uses the TMDB API but is not endorsed or certified by TMDB.

`tiffany/` is a separate birthday quiz built on the same buzzers: sweets, film songs and British telly.

`big-fat-quiz/` is Big Fat Quiz, a family team quiz: food from films and telly, made-up foods, a grown-ups and captains swap round,
and Answer Smash. Its film and TV stills come from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
