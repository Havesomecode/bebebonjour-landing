const interestForm = document.querySelector("[data-interest-form]");
const interestSuccess = document.querySelector("[data-interest-success]");
if (interestForm && interestSuccess) {
  const { email, consent, website } = interestForm.elements;
  const error = interestForm.querySelector("[data-interest-error]");
  const button = interestForm.querySelector('button[type="submit"]');
  const messages = {
    email: "Cette adresse ne semble pas complète.",
    consent: "Cochez la case pour que nous puissions vous écrire.",
    server: "Votre demande n'a pas pu être enregistrée. Réessayez dans un moment.",
    rate: "Trop de demandes. Réessayez dans une heure.",
  };
  interestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    error.textContent = "";
    email.removeAttribute("aria-invalid");
    consent.removeAttribute("aria-invalid");
    const showError = (kind) => {
      error.textContent = messages[kind];
      if (kind === "server") window.friction?.("step", "inscription");
      if (kind === "email" || kind === "consent") {
        const field = kind === "email" ? email : consent;
        field.setAttribute("aria-invalid", "true");
        field.focus();
      }
    };
    if (!email.value.trim() || !email.validity.valid) return showError("email");
    if (!consent.checked) return showError("consent");
    button.disabled = true;
    try {
      const response = await fetch('/interest/subscribe', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.value.trim(), consent: true, website: website.value, source: 'landing' }),
      });
      if (response.status === 429) return showError("rate");
      const result = await response.json().catch(() => ({}));
      if (response.status === 200 && result.ok === true) {
        interestForm.hidden = true;
        interestSuccess.hidden = false;
        interestSuccess.focus();
      } else if (response.status === 400 && (result.error === "email" || result.error === "consent")) {
        showError(result.error);
      } else showError("server");
    } catch {
      showError("server");
    } finally {
      button.disabled = false;
    }
  });
}

const header = document.querySelector("[data-header]");
const year = document.querySelector("[data-year]");

if (year) year.textContent = String(new Date().getFullYear());

function updateHeader() {
  header?.classList.toggle("is-scrolled", window.scrollY > 12);
}

updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

// The round feedback button (widget.js, bottom right) leaves the page while it would cover the player or a button.
// Once its form has opened it stays, so a message being written is never lost.
let feedback, formOpened = false;
function clearCorner() {
  feedback ??= document.querySelector("body > script ~ div");
  if (!feedback || formOpened || document.activeElement === feedback) return;
  const { innerWidth, innerHeight } = window;
  const covers = [...document.querySelectorAll(".player-card, main .button, .interest-button, #interest-email")].some((element) => {
    const { top, right, bottom, left } = element.getBoundingClientRect();
    return right > innerWidth - 64 && left < innerWidth - 16 && bottom > innerHeight - 64 && top < innerHeight - 16;
  });
  if (covers && feedback.isConnected) feedback.remove();
  else if (!covers && !feedback.isConnected) document.body.append(feedback);
}

for (const event of ["load", "scroll", "resize"]) window.addEventListener(event, clearCorner, { passive: true });
window.addEventListener("message", ({ origin, data }) => {
  if (origin !== "https://havesome-feedback.havesomecode.io" || data?.type !== "havesome-feedback:ready") return;
  formOpened = true;
  if (feedback && !feedback.isConnected) document.body.append(feedback);
});

// Each chapter is [label, [[second it starts in the recording, line], …]].
export function player(chapters) {
  const listen = document.querySelector("[data-listen]");
  const audio = document.querySelector("[data-example-audio]");
  if (!listen || !audio) return;

  const label = listen.querySelector("[data-listen-label]");
  const icon = listen.querySelector("[data-listen-icon]");
  const idleLabel = label.textContent;
  const chapterLabel = document.querySelector("[data-chapter-label]");
  const chapterNumber = document.querySelector("[data-chapter-number]");
  const chapterPhrase = document.querySelector("[data-chapter-phrase]");
  const bars = document.querySelectorAll("[data-chapter-bar]");
  const updateProgress = () => {
    const time = audio.currentTime;
    const end = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Infinity;
    const starts = chapters.map(([, lines]) => lines[0][0]);
    let index = 0;
    while (index + 1 < chapters.length && starts[index + 1] <= time) index++;
    const lines = chapters[index][1];
    chapterLabel.textContent = chapters[index][0];
    chapterNumber.textContent = `${index + 1} / ${chapters.length}`;
    chapterPhrase.textContent = lines.filter(([start]) => start <= time).at(-1)?.[1] ?? lines[0][1];
    bars.forEach((bar, i) => {
      const from = starts[i], to = starts[i + 1] ?? end;
      bar.style.width = `${Math.max(0, Math.min(1, (time - from) / (to - from))) * 100}%`;
    });
  };

  const render = (playing) => {
    listen.setAttribute("aria-pressed", String(playing));
    label.textContent = playing ? "Pause" : idleLabel;
    icon.textContent = playing ? "❚❚" : "▶";
  };

  listen.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch {
      render(false);
    }
  });
  audio.addEventListener("timeupdate", updateProgress);
  audio.addEventListener("loadedmetadata", updateProgress);
  audio.addEventListener("play", () => render(true));
  audio.addEventListener("pause", () => render(false));
  audio.addEventListener("ended", () => {
    audio.currentTime = 0;
    updateProgress();
    render(false);
  });
}

// Each line of the narration lights one more [data-pane] of the picture, outwards from its heart;
// `nameLine` is the line that says the name (the sixth by default). At rest the picture is whole.
export function lightByLine(phraseStarts, nameLine = 6) {
  const audio = document.querySelector("[data-example-audio]");
  if (!audio) return;
  const panes = document.querySelectorAll("[data-pane]");
  function light() {
    const resting = audio.paused && audio.currentTime === 0;
    const line = resting ? phraseStarts.length : phraseStarts.filter((start) => start <= audio.currentTime).length;
    // The name sentence lights two pieces: the one before the name and the name itself.
    const lit = line >= nameLine ? line + 1 : line;
    panes.forEach((pane) => pane.classList.toggle("unlit", Number(pane.dataset.pane) > lit));
    document.body.classList.toggle("revealed", !resting && line >= nameLine);
  }
  for (const event of ["play", "pause", "timeupdate", "ended"]) audio.addEventListener(event, light);
}
