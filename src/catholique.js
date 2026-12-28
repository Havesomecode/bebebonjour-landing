import "./styles.css";
import "./catholique.css";
import { player } from "./shared.js";

// Second at which each line of the transcript in catholique/index.html starts in
// /exemple/gabriel/recit-fr.mp3 (the generator's phraseStarts, same order).
const phraseStarts = [0, 8.592, 13.656, 18.048, 25.032, 26.712, 28.896, 35.232, 39, 47.4, 56.616];

const chapters = [];
document.querySelectorAll("[data-transcript] li").forEach((line, i) => {
  if (chapters.at(-1)?.[0] !== line.dataset.chapter) chapters.push([line.dataset.chapter, []]);
  chapters.at(-1)[1].push([phraseStarts[i], line.textContent]);
});
player(chapters);

// Each line lights one more part of the window, outwards from the star; the sixth line is the name.
const audio = document.querySelector("[data-example-audio]");
const panes = document.querySelectorAll("[data-pane]");
function light() {
  const resting = audio.paused && audio.currentTime === 0;
  const line = resting ? phraseStarts.length : phraseStarts.filter((start) => start <= audio.currentTime).length;
  panes.forEach((pane) => pane.classList.toggle("unlit", Number(pane.dataset.pane) > line));
  document.body.classList.toggle("revealed", !resting && line >= 6);
}
for (const event of ["play", "pause", "timeupdate", "ended"]) audio.addEventListener(event, light);
