import "./styles.css";
import "./zellige.css";
import { lightByLine, player } from "./shared.js";

// The lines of /exemple/amal/ and the second each one starts in recit-fr.mp3 (generator phraseStarts).
const chapters = [
  ["La bonne nouvelle", [[0, "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux."], [4.728, "Par la grâce d'Allah, Sarah et Karim ont la joie de vous annoncer la naissance de leur fille, le 12 décembre 2026."]]],
  ["Le sens de son prénom", [[13.152, "Son prénom veut dire l'espérance et l'élan du cœur."], [17.088, "Aucun espoir n'est plus sûr que celui que l'on place en Allah."]]],
  ["Dans le Coran", [[20.688, "« Ne désespérez pas de la miséricorde d’Allah. » Sourate Az-Zumar, 39:53, récitée par Aaqib Azeez."]]],
  ["Son prénom", [[65.664, "Amal"]]],
  ["L’invocation", [[67.848, "Comme le Prophète ﷺ le disait pour ses petits-fils al-Hasan et al-Husayn :"], [74.496, "Je vous place sous la protection des paroles parfaites d'Allah, contre tout démon, toute bête nuisible et tout mauvais œil."], [82.416, "Rapporté par at-Tirmidhî (2060) et Abû Dâwûd (4737), authentique"], [86.664, "Nous prions pour qu'elle garde toute sa vie cette espérance, et qu'elle la donne à ceux qu'elle aimera."], [91.896, "Qu'Allah la bénisse et la garde."]]],
];
player(chapters);
// The zellige is laid ring by ring as the lines are said; the sixth line is the name.
lightByLine(chapters.flatMap(([, lines]) => lines.map(([start]) => start)));
