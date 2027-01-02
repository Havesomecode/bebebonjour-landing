import "./styles.css";
import "./neutre.css";
import { lightByLine, player } from "./shared.js";

// Second at which each line of the transcript in neutre/index.html starts in /exemple/camille/recit-fr.mp3.
const phraseStarts = [0, 4.896, 11.496, 13.008, 14.808];

const chapters = [];
document.querySelectorAll("[data-transcript] li").forEach((line, i) => {
  if (chapters.at(-1)?.[0] !== line.dataset.chapter) chapters.push([line.dataset.chapter, []]);
  chapters.at(-1)[1].push([phraseStarts[i], line.textContent]);
});
player(chapters);

// The name is the fourth line.
lightByLine(phraseStarts, 4);
