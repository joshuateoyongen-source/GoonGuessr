const files = [
  "sounds/1.mp3","sounds/2.mp3","sounds/3.mp3","sounds/4.mp3",
  "sounds/5.mp3","sounds/6.mp3","sounds/7.mp3","sounds/8.mp3",
  "sounds/9.mp3","sounds/10.mp3","sounds/11.mp3","sounds/12.mp3"
];

const durations = [70,69,66,56,77,77,79,84,98,87,119,111];

let snippetLength = 0.7;
let audio = new Audio();

let correctFileIndex = null;
let correctTime = 0;
let hasPlayed = false;
let hasMovedSlider = false;
let roundInitialized = false;

let round = 1;
let totalScore = 0;

const slider = document.getElementById("timeSlider");
const sliderValue = document.getElementById("sliderValue");
const guessDropdown = document.getElementById("guessFile");
const result = document.getElementById("result");


// --- UI ANIMATIONS ---
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let perfectCelebration = null;

function playUIAnimation(element, frames, options) {
  if (motionPreference.matches || !element || !element.animate) return;
  // Repeated quick clicks restart the effect instead of stacking animations.
  element.getAnimations().forEach(animation => {
    if (animation.id === "ui-pop") animation.cancel();
  });
  const animation = element.animate(frames, options);
  animation.id = "ui-pop";
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  playUIAnimation(button, [
    { transform: "scale(.91)" },
    { transform: "translateY(-4px) scale(1.12,.95)", offset: .36 },
    { transform: "scale(.98,1.04)", offset: .67 },
    { transform: "scale(1)" }
  ], { duration: 390, easing: "ease-out" });
}, true);

function clearPerfectCelebration() {
  if (perfectCelebration) perfectCelebration.remove();
  perfectCelebration = null;
}

function celebratePerfectScore() {
  clearPerfectCelebration();
  const burst = document.createElement("div");
  burst.className = "perfect-score";
  // The normal result already communicates the score to assistive technology.
  burst.setAttribute("aria-hidden", "true");

  const glow = document.createElement("div");
  glow.className = "perfect-glow";
  burst.appendChild(glow);

  const word = document.createElement("div");
  word.className = "perfect-word";
  for (const [index, letter] of [..."5Gay"].entries()) {
    const character = document.createElement("span");
    character.className = "perfect-letter";
    character.textContent = letter;
    character.style.setProperty("--letter-delay", 220 + index * 85 + "ms");
    word.appendChild(character);
    if (index === 0) word.appendChild(document.createTextNode(" "));
  }
  burst.appendChild(word);

  if (!motionPreference.matches) {
    const colors = ["#ffd45b", "#ffb423", "#fff2b7", "#e5a01c"];
    for (let i = 0; i < 16; i++) {
      const spark = document.createElement("span");
      spark.className = "perfect-spark";
      const angle = i * Math.PI * 2 / 16;
      const distance = i % 2 ? 126 : 169;
      spark.style.setProperty("--x", Math.cos(angle) * distance + "px");
      spark.style.setProperty("--y", Math.sin(angle) * distance + "px");
      spark.style.setProperty("--size", (i % 3 === 0 ? 23 : 13) + "px");
      spark.style.setProperty("--rotation", (i % 2 ? 160 : -120) + "deg");
      spark.style.setProperty("--spark-color", colors[i % colors.length]);
      spark.style.setProperty("--spark-delay", (i % 4 * 45 + 100) + "ms");
      burst.appendChild(spark);
    }
  }

  // Remove the whole effect after its final fade, or when leaving the round.
  burst.addEventListener("animationend", event => {
    if (event.target === burst && event.animationName === "perfect-lifetime") {
      if (perfectCelebration === burst) clearPerfectCelebration();
    }
  });
  perfectCelebration = burst;
  document.getElementById("gameScreen").appendChild(burst);
}

// --- HOME SCREEN BUTTON HIGHLIGHT ---
function setSnippetLength(len, btn) {
  snippetLength = len;
  // Remove highlight from both
  document.getElementById("nmpzBtn").classList.remove("active");
  document.getElementById("noMoveBtn").classList.remove("active");
  // Highlight the clicked button
  btn.classList.add("active");
}

// --- START GAME ---
function startGame() {
  hideAllScreens();
  document.getElementById("gameScreen").style.display = "block";
  round = 1;
  totalScore = 0;
  document.getElementById("roundNum").textContent = round;
  startNewRound();
}

// --- RETURN HOME BUTTON ---
function returnHome() {
  audio.pause();
  hideAllScreens();
  document.getElementById("homeScreen").style.display = "block";
}

// --- HIDE ALL SCREENS ---
function hideAllScreens() {
  clearPerfectCelebration();
  document.getElementById("homeScreen").style.display = "none";
  document.getElementById("gameScreen").style.display = "none";
  document.getElementById("finalScreen").style.display = "none";
}

// --- SLIDER ---
slider.oninput = () => {
  sliderValue.textContent = parseFloat(slider.value).toFixed(1);

  // 🔥 ALWAYS show submit button when slider is touched
  document.getElementById("submitBtn").style.display = "inline";

  hasMovedSlider = true;
};

// --- NEW ROUND ---
function startNewRound() {
  clearPerfectCelebration();
  playUIAnimation(document.getElementById("roundNum"), [
    { transform: "scale(.72)" },
    { transform: "scale(1.26)", offset: .55 },
    { transform: "scale(1)" }
  ], { duration: 330, easing: "ease-out" });
  hasPlayed = false;
  hasMovedSlider = false;
  roundInitialized = true;

  result.innerHTML = "";
  document.getElementById("submitBtn").style.display = "none";
  document.getElementById("nextBtn").style.display = "none";

  if (round === 5) document.getElementById("nextBtn").textContent = "End Game";
  else document.getElementById("nextBtn").textContent = "Next Round";

  correctFileIndex = Math.floor(Math.random() * files.length);
  audio.src = files[correctFileIndex];

  const selectedIndex = parseInt(guessDropdown.value);
  slider.max = durations[selectedIndex];
  slider.value = 0;
  sliderValue.textContent = "0";

  correctTime = Math.random() * (durations[correctFileIndex] - snippetLength);
  audio.load();
}

// --- PLAY SNIPPET ---
function playSnippet() {
  if (!roundInitialized) startNewRound();

  hasPlayed = true; // ✅ ALWAYS here

  audio.pause();
  audio.src = files[correctFileIndex];
  audio.load();

  audio.onloadedmetadata = () => {
    audio.currentTime = correctTime;

    audio.play().then(() => {
      setTimeout(() => audio.pause(), snippetLength * 1000);
    });
  };
}

// --- SLIDER --- //
guessDropdown.addEventListener("change", () => {
  const selectedIndex = parseInt(guessDropdown.value);
  slider.max = durations[selectedIndex];

  // Reset slider
  slider.value = 0;
  sliderValue.textContent = "0";

  // 🔥 IMPORTANT FIX
  hasMovedSlider = false;
  document.getElementById("submitBtn").style.display = "none";
});

// --- CHECK GUESS ---
function checkAnswer() {
  if (!roundInitialized) return;

  const guessedFile = parseInt(guessDropdown.value);
  const guessedTime = parseFloat(slider.value);

  let score = 0;
  let message = "";

  if (guessedFile === correctFileIndex) {
    const timeError = Math.abs(guessedTime - correctTime);

    if (timeError <= 2.2) score = 5;
    else if (timeError <= 2.7) score = 4.9;
    else if (timeError <= 3.1) score = 4.8;
    else if (timeError <= 3.7) score = 4.7;
    else if (timeError <= 4.2) score = 4.6;
    else if (timeError <= 4.7) score = 4.5;
    else if (timeError <= 5.2) score = 4.4;
    else if (timeError <= 5.6) score = 4.3;
    else if (timeError <= 6.1) score = 4.2;
    else if (timeError <= 6.5) score = 4.1;
    else if (timeError <= 7.5) score = 4.0;
    else if (timeError <= 8.0) score = 3.9;
    else if (timeError <= 8.4) score = 3.8;
    else if (timeError <= 8.8) score = 3.7;
    else score = Math.max(0, 3.7 - Math.floor((timeError - 8.8)/3)*0.1);

    totalScore += score;

    message += `✅ Correct Video!<br>`;
    message += `⏱️ You were ${timeError.toFixed(2)}s off<br>`;
    message += `Actual time: ${Math.round(correctTime)}s<br>`;
    message += `🎯 Points: ${score.toFixed(1)} Gay`;

  } else {
    message += `❌ Wrong Gooner Video! It was ${correctFileIndex + 1}.mp3<br>`;
    message += `Actual time: ${Math.round(correctTime)}s<br>`;
    message += `🎯 Points: 0 Gay`;
  }

  result.innerHTML = message;
  playUIAnimation(result, [
    { opacity: 0, transform: "translateY(9px)" },
    { opacity: 1, transform: "translateY(-3px)", offset: .7 },
    { opacity: 1, transform: "translateY(0)" }
  ], { duration: 350, easing: "ease-out" });

  if (score === 5) celebratePerfectScore();
  else clearPerfectCelebration();

  document.getElementById("submitBtn").style.display = "none";
  document.getElementById("nextBtn").style.display = "inline";
}

// --- NEXT ROUND ---
function nextRound() {
  if (round >= 5) {
    hideAllScreens();
    document.getElementById("finalScreen").style.display = "block";
    document.getElementById("totalScoreDisplay").textContent = totalScore.toFixed(1);
    roundInitialized = false;
    return;
  }
  round++;
  document.getElementById("roundNum").textContent = round;
  startNewRound();
}

// --- RESTART ---
function restartGame() {
  totalScore = 0;
  round = 1;
  hideAllScreens();
  document.getElementById("gameScreen").style.display = "block";
  document.getElementById("roundNum").textContent = round;
  startNewRound();
}

// --- SHORTCUTS ---
document.addEventListener("keydown", (e) => {
  if (document.getElementById("gameScreen").style.display === "block") {
    if (e.code === "Space") {
      if (document.getElementById("submitBtn").style.display === "inline") checkAnswer();
      e.preventDefault();
    } else if (e.key === "5") {
      if (document.getElementById("nextBtn").style.display === "inline") nextRound();
    }
  }
})
