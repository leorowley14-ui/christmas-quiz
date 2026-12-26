// ---------- things you can change ----------

let levels = {
  // seconds: 0 means no timer. tricks = how many trick questions out of the 20
  easy:   { hearts: 5, seconds: 0,  tricks: 0 },
  normal: { hearts: 3, seconds: 0,  tricks: 6 },
  deadly: { hearts: 2, seconds: 10, tricks: 12 }
};
let questionsToWin = 20;
let streakForHeart = 3;

let happyLines = ["Lucky guess.", "Hmph.", "Fine.", "I knew that.", "Don't get cocky.", "Correct. Annoyingly."];
let angryLines = ["WRONG!", "I'M NOT EVEN ANGRY", "WHO RAISED YOU", "UNBELIEVABLE", "THIS GAME IS RIGGED", "GET OUT OF MY CASTLE"];

// ---------- the game remembers these ----------

let level, hearts, streak, score, questionNumber, deck, fact, clock, secondsLeft;

// shortcut to save typing document.getElementById every time
function get(id) { return document.getElementById(id); }

function pickRandom(list) { return list[Math.floor(Math.random() * list.length)]; }

// ---------- screens ----------

function showScreen(name) {
  get("menu").style.display = "none";
  get("game").style.display = "none";
  get("end").style.display = "none";
  get(name).style.display = "block";
}

function showMenu() {
  get("you").src = "you.png";
  get("speech").innerText = "Kneel.";
  showScreen("menu");
}

// ---------- playing ----------

function startGame(difficulty) {
  level = levels[difficulty];
  hearts = level.hearts;
  streak = 0;
  score = 0;
  questionNumber = 0;
  deck = makeDeck();
  get("speech").innerText = "Begin.";
  showScreen("game");
  next();
}

// take some trick questions, fill up with ordinary ones, then mix them together
function makeDeck() {
  let tricks = shuffle(facts.filter(f => f.trick));
  let ordinary = shuffle(facts.filter(f => !f.trick));
  let chosen = tricks.slice(0, level.tricks);
  chosen = chosen.concat(ordinary.slice(0, questionsToWin - level.tricks));
  return shuffle(chosen);
}

// copy the facts, then swap each one with a random one
function shuffle(list) {
  let copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    let temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

function next() {
  if (hearts <= 0) { return endGame(false); }
  if (questionNumber >= questionsToWin) { return endGame(true); }

  fact = deck[questionNumber];
  questionNumber++;
  get("question").innerText = fact.topic + ": " + fact.text;
  get("answers").style.display = "block";
  get("result").style.display = "none";
  updateInfo();
  startTimer();
}

function answer(guess) {
  clearInterval(clock);
  get("answers").style.display = "none";
  get("result").style.display = "block";

  let truth = "It's false. ";
  if (fact.answer) { truth = "It's true. "; }

  if (guess === fact.answer) {
    score++;
    streak++;
    get("speech").innerText = pickRandom(happyLines);
    get("explain").innerText = "RIGHT! " + truth + fact.why;
    if (streak === streakForHeart) {
      streak = 0;
      if (hearts < level.hearts) {
        hearts++;
        get("explain").innerText += " (+1 heart)";
      }
    }
  } else {
    hearts--;
    streak = 0;
    get("speech").innerText = pickRandom(angryLines);
    get("explain").innerText = "WRONG! " + truth + fact.why;
    fireLaser();
  }
  updateInfo();
}

function updateInfo() {
  get("hearts").innerText = "♥".repeat(hearts) + "♡".repeat(level.hearts - hearts);
  get("count").innerText = "Question " + questionNumber + " of " + questionsToWin + ". Streak: " + streak;
}

// ---------- timer (deadly only) ----------

function startTimer() {
  clearInterval(clock);
  get("timer").innerText = "";
  if (level.seconds === 0) { return; }

  secondsLeft = level.seconds;
  get("timer").innerText = secondsLeft;
  clock = setInterval(function () {
    secondsLeft--;
    get("timer").innerText = secondsLeft;
    if (secondsLeft <= 0) { answer("too slow"); }   // never matches so it counts as wrong
  }, 1000);
}

// ---------- laser ----------

function fireLaser() {
  zapSound();
  get("laser").style.display = "block";
  get("charles").className = "shake";
  if (hearts <= 0) { get("you").src = "ash.png"; }

  // turn it all off again after 0.7 seconds
  setTimeout(function () {
    get("laser").style.display = "none";
    get("charles").className = "";
  }, 700);
}

// a beep that slides from high to low sounds like a laser
let audio;
function zapSound() {
  if (!audio) { audio = new AudioContext(); }
  let beep = audio.createOscillator();
  let volume = audio.createGain();
  volume.gain.value = 0.1;
  beep.type = "sawtooth";
  beep.frequency.setValueAtTime(1200, audio.currentTime);
  beep.frequency.linearRampToValueAtTime(80, audio.currentTime + 0.5);
  beep.connect(volume);
  volume.connect(audio.destination);
  beep.start();
  beep.stop(audio.currentTime + 0.5);
}

// ---------- the end ----------

function endGame(won) {
  if (won) {
    get("endTitle").innerText = "YOU SURVIVED";
    get("speech").innerText = "You may live. For now.";
  } else {
    get("endTitle").innerText = "CHARLES KILLED YOU";
    get("speech").innerText = "Sweep that up.";
  }
  get("endText").innerText = "You got " + score + " right out of " + questionNumber + ".";
  showScreen("end");
}
