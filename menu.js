"use strict";
const chapters = [
  {
    title: "Os Três Selos",
    region: "Vale de Eldora",
    boss: "Rei da Névoa",
    goal: "Recupere os selos",
    desc: "O Rei da Névoa trancou a estrada das caravanas. Derrote os guardiões nos três portais do vale para romper a barreira da fortaleza.",
    end: "Os sinos voltam a tocar no vale. A névoa já não guarda os portões de Eldora.",
  },
  {
    title: "Luzes do Norte",
    region: "Serra de Nival",
    boss: "Rainha da Geada",
    goal: "Acenda os faróis",
    desc: "Sem as caravanas, a serra ficou sem óleo para os faróis. Sua presença pode reacendê-los. Siga para oeste. Fique dentro de cada círculo azul por oito segundos e elimine as sentinelas para acender o farol.",
    end: "Três fachos de luz atravessam a nevasca. Os viajantes voltaram a encontrar o caminho da serra.",
  },
  {
    title: "Coração de Cinzas",
    region: "Terras de Brasa",
    boss: "Senhor das Cinzas",
    goal: "Destrua as forjas",
    desc: "A fumaça das forjas alimenta a névoa e apaga os faróis. A leste, use duas vezes o pulso arcano (Q) a menos de 6 m de cada forja. Evite os círculos de fogo e derrote a guarda.",
    end: "As forjas se calam. Pela primeira vez em cem anos, a montanha adormece.",
  },
  {
    title: "A cura de Mira",
    region: "Estradas do reino",
    goal: "Reúna as ervas",
    desc: "Recolha cinco ervas luminosas marcadas em verde no mapa. Leve-as a Mira, junto à fogueira do vale, para ganhar 25 de vida máxima.",
  },
  {
    title: "O canto dos sinos",
    region: "Estradas do reino",
    goal: "Toque os sinos",
    desc: "Toque um sino em cada região com T. O primeiro chama uma raposa que acompanha você. Com os três, a energia se regenera mais rápido.",
  },
];
chapters.push(...reaches,lastStar);
const saveName = "eldora-v1";
function readJourney() {
  try {
    const s = JSON.parse(localStorage.getItem(saveName));
    if (
      s &&
      Number.isFinite(s.seed) &&
      Array.isArray(s.kills) &&
      Array.isArray(s.loot)
    )
      return s;
  } catch {}
}
const controlsText =
  "WASD ou setas para andar • Arraste para olhar • R/E para girar • Roda para zoom • J ou clique para atacar • Q para magia • Espaço para esquivar • F para curar • M para mapa • I para mochila • L para diário • G para trilha • T para interagir • H para interface • Esc para pausar";
const profile = { muted: false, low: matchMedia("(pointer: coarse)").matches };
try {
  Object.assign(profile, JSON.parse(localStorage.getItem("eldora-settings")));
} catch {}
function storeSettings() {
  try {
    localStorage.setItem("eldora-settings", JSON.stringify(profile));
  } catch {}
}
const fresh = () => ({
  seed: 245442,
  x: 0,
  z: 29,
  hp: 100,
  mp: 100,
  pots: 3,
  kills: [],
  loot: [],
  power: 0,
  vigor: 0,
  magic: 0,
  muted: profile.muted,
});
let journey = readJourney();
if (journey?.muted != null) profile.muted = journey.muted;
const startScreen = document.querySelector("#home");
const front = document.querySelector("#front");
const buttons = {
  play: "M6 3L21 12L6 21Z",
  book: "M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21",
  sword: "M8 13L18 3L22 2L21 6L11 16M4 11L13 20M3 21L9 15M2 19L5 22",
  settings:
    "M3 6H9M13 6H21M3 12H15M19 12H21M3 18H6M10 18H21M9 4H13V8H9ZM15 10H19V14H15ZM6 16H10V20H6Z",
  sound: "M3 9H7L13 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19",
  mute: "M3 9H7L13 4V20L7 15H3ZM16 9L22 15M16 15L22 9",
  expand: "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
  back: "M19 12H4M11 5L4 12L11 19",
};
function glyph(name) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55"><path d="' +
    buttons[name] +
    '"/></svg>'
  );
}
function option(parent, label, icon, click, style = "") {
  const btn = document.createElement("button");
  btn.className = style;
  btn.innerHTML = glyph(icon) + "<span>" + label + "</span>";
  btn.onclick = click;
  parent.append(btn);
  return btn;
}
function utilities() {
  const el = document.querySelector("#utilities");
  el.innerHTML = "";
  option(
    el,
    profile.muted ? "Ativar som" : "Silenciar",
    profile.muted ? "mute" : "sound",
    toggleMusic,
  );
  if (document.fullscreenEnabled)
    option(el, "Tela cheia", "expand", () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen(),
    );
}
function toggleMusic() {
  profile.muted = !profile.muted;
  storeSettings();
  if (journey) {
    journey.muted = profile.muted;
    try {
      localStorage.setItem(saveName, JSON.stringify(journey));
    } catch {}
  }
  utilities();
  if (front.dataset.page === "config") configuration();
}
function pageView(page, title, body) {
  front.dataset.page = page;
  front.innerHTML = "<h2>" + title + "</h2>" + body;
  startScreen.scrollTop = 0;
}
function configuration() {
  pageView(
    "config",
    "Opções",
    "<p>" +
      controlsText +
      "</p><p>No celular, use o controle esquerdo para andar e toque nos ícones para lutar. Arraste o cenário para olhar ao redor.</p>",
  );
  option(
    front,
    profile.muted ? "Som desligado" : "Som ligado",
    profile.muted ? "mute" : "sound",
    toggleMusic,
  );
  option(
    front,
    "Gráficos • " + (profile.low ? "Leves" : "Detalhados"),
    "settings",
    () => {
      profile.low = !profile.low;
      storeSettings();
      configuration();
    },
  );
  option(front, "Voltar", "back", homePage);
}
function chronicle() {
  pageView(
    "story",
    "Crônicas do reino",
    '<div class="tales">' +
      chapters
        .map(
          (c, i) =>
            "<details " +
            (!i ? "open" : "") +
            "><summary>" +
            c.title +
            "</summary><p>" +
            c.region +
            " • " +
            c.desc +
            "</p></details>",
        )
        .join("") +
      "</div>",
  );
  option(front, "Voltar", "back", homePage);
}
function newQuest() {
  if (!journey) return launch(fresh());
  pageView(
    "reset",
    "Nova aventura",
    "<p>Começar de novo apaga o progresso atual em todo o reino. Deseja continuar?</p>",
  );
  option(front, "Cancelar", "back", homePage, "principal");
  option(front, "Recomeçar", "sword", () => launch(fresh()));
}
function homePage() {
  front.dataset.page = "title";
  front.innerHTML = `<div class="sigil"><svg viewBox="0 0 220 66" aria-hidden="true" stroke="currentColor" stroke-width="1.5" fill="none"><path d="M110 1L117 32L110 62L103 32Z M110 15L113 32L110 46L107 32Z M86 23L110 53L134 23L123 29L110 46L97 29Z"/><path d="M1 16L84 24L102 43L75 36ZM219 16L136 24L118 43L145 36ZM37 31L78 42L101 49L69 45ZM183 31L142 42L119 49L151 45Z" fill="currentColor" stroke="none"/><circle cx="110" cy="32" r="17"/></svg></div>
 <h1>ELDORA</h1><div class="sub">Crônicas do Reino</div>`;
  const nav = document.createElement("nav");
  front.append(nav);
  if (journey)
    option(nav, "Continuar", "play", () => launch(journey), "principal");
  option(
    nav,
    "Nova aventura",
    journey ? "sword" : "play",
    newQuest,
    journey ? "" : "principal",
  );
  option(nav, "Aventuras", "book", chronicle);
  option(nav, "Opções", "settings", configuration);
  if (journey) {
    const saved = document.createElement("p");
    saved.textContent =
      chapters[journey.track || 0]?.region +
      "   •   Nível " +
      (1 + journey.power + journey.magic + journey.vigor);
    front.append(saved);
  }
}
function launch(data) {
  if (front.dataset.page === "loading") return;
  if (window.AudioContext) {
    try {
      window.eldoraContext ||= new AudioContext();
      window.eldoraContext.resume();
    } catch {}
  }
  journey = data;
  pageView("loading", "Eldora", "<p>Preparando o reino…</p>");
  const script = document.createElement("script");
  const embedded = document.querySelector("#bundle");
  if (embedded) script.textContent = embedded.textContent;
  else script.src = "game.js";
  script.onerror = () => {
    pageView(
      "error",
      "Erro ao abrir",
      "<p>Confira se os arquivos do jogo estão na mesma pasta.</p>",
    );
    option(front, "Voltar", "back", homePage);
  };
  setTimeout(() => document.body.append(script), 45);
}
window.addEventListener("keydown", (e) => {
  if (startScreen.hidden || front.dataset.page === "loading") return;
  if (e.key === "Escape") homePage();
  if (
    e.key === "Enter" &&
    front.dataset.page === "title" &&
    document.activeElement === document.body
  )
    front.querySelector("button").click();
});
utilities();
homePage();
