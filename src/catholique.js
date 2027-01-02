import "./styles.css";
import "./catholique.css";
import { lightByLine, player } from "./shared.js";

// Second at which each line of the transcript in catholique/index.html starts in
// /exemple/gabriel/recit-fr.mp3 (the generator's phraseStarts, same order).
const phraseStarts = [0, 8.688, 12.312, 15.912, 22.488, 24.936, 31.512, 34.776, 42.984, 51.096];

const chapters = [];
document.querySelectorAll("[data-transcript] li").forEach((line, i) => {
  if (chapters.at(-1)?.[0] !== line.dataset.chapter) chapters.push([line.dataset.chapter, []]);
  chapters.at(-1)[1].push([phraseStarts[i], line.textContent]);
});
player(chapters);

// The name is the fifth line.
lightByLine(phraseStarts, 5);
