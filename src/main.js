import "./styles.css";
import "./zellige.css";
import { lightByLine, player } from "./shared.js";

// The lines of /exemple/amal/ and the second each one starts in recit-fr.mp3 (generator phraseStarts).
const chapters = [
  ["La bonne nouvelle", [[0, "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux."], [4.944, "Par la grâce d'Allah, Sarah et Karim ont la joie de vous annoncer la naissance de leur fille, le 12 décembre 2026."]]],
  ["Le sens de son prénom", [[13.08, "Son prénom veut dire l'espérance et l'élan du cœur."], [17.088, "Aucun espoir n'est plus sûr que celui que l'on place en Allah."]]],
  ["Dans le Coran", [[20.928, "« Ne désespérez pas de la miséricorde d’Allah. » Sourate Az-Zumar, 39:53, récitée par Aaqib Azeez."]]],
  ["Son prénom", [[62.832, "Nous l'avons appelée Amal."]]],
  ["L’invocation", [[65.328, "Comme le Prophète ﷺ le disait pour ses petits-fils al-Hasan et al-Husayn :"], [72.288, "Je vous place sous la protection des paroles parfaites d'Allah, contre tout démon, toute bête nuisible et tout mauvais œil."], [79.632, "Rapporté par at-Tirmidhî (2060) et Abû Dâwûd (4737), authentique"], [84.048, "Nous prions pour qu'elle garde toute sa vie cette espérance, et qu'elle la donne à ceux qu'elle aimera."], [90.12, "Qu'Allah la bénisse et la garde."]]],
];
player(chapters);
// The zellige is laid ring by ring as the lines are said; the sixth line is the name.
lightByLine(chapters.flatMap(([, lines]) => lines.map(([start]) => start)));
