try {
  if (navigator.serviceWorker && navigator.serviceWorker.controller && navigator.onLine === false) navigator.serviceWorker.controller.postMessage("bh-offline");
} catch (e) {}
const huntStorageAtOpen = (() => {
  const dump = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      dump[key] = localStorage.getItem(key);
    }
  } catch (e) {}
  return { getItem(key){ return Object.prototype.hasOwnProperty.call(dump, key) ? dump[key] : null; } };
})();
const AFFILIATE = { tcgplayer:{ params:{} }, ebay:{ params:{} }, cardmarket:{ params:{} } };
const CHASE = ["Special illustration rare","Illustration rare","Hyper rare","Mega Hyper Rare","Secret Rare","Shiny Ultra Rare","Shiny rare VMAX","Holo Rare VMAX","Holo Rare VSTAR","Radiant Rare","Amazing Rare"];
const VINTAGE_RARITIES = ["Rare Holo","Holo Rare","Rare Holo LV.X","Rare PRIME","LEGEND","Classic Collection","Shiny rare","Ultra Rare"];
const HUNT_RARITIES = CHASE.concat(VINTAGE_RARITIES);
const VINTAGE_SET = /^(?:base|gym|neo|ecard|lc|ex|pop|si|np)/;
const OPENING = [
  ["sv08","sv04.5","sv07","sv06","sv01","me02","sv02"],
  ["swsh7","swsh12.5","swsh11","swsh12","swsh8"],
  ["sv03.5","base1","base4","neo1","sv03"]
];
const MUST_SETS = [
  { id:"me02", name:"Phantasmal Flames", cardCount:{ official:94, total:130 }, logo:"https://assets.tcgdex.net/en/me/me02/logo" },
  { id:"base4", name:"Base Set 2", cardCount:{ official:130, total:130 }, logo:"https://assets.tcgdex.net/en/base/base4/logo" }
];
const CARD_TYPES = ["Colorless","Darkness","Dragon","Fairy","Fighting","Fire","Grass","Lightning","Metal","Psychic","Water"];
const ERA_ORDER = ["Mega Evolution","Scarlet & Violet","Sword & Shield","Sun & Moon","XY","Black & White","HeartGold & SoulSilver","Diamond & Pearl","EX","WOTC","Other"];
const ERA_GROUPS = [
  { id:"vintage", label:"WotC / Vintage", eras:["WOTC"] },
  { id:"exds", label:"EX / DS", eras:["EX","Diamond & Pearl","HeartGold & SoulSilver"] },
  { id:"bwxy", label:"BW / XY", eras:["Black & White","XY"] },
  { id:"sm", label:"Sun & Moon", eras:["Sun & Moon"] },
  { id:"swsh", label:"Sword & Shield", eras:["Sword & Shield"] },
  { id:"svmega", label:"SV / Mega", eras:["Scarlet & Violet","Mega Evolution"] }
];
const HUNT_PICKS = [
  { id:"pikachu", label:"Pikachu", names:["Pikachu"] },
  { id:"charizard", label:"Charizard", names:["Charizard"] },
  { id:"eevee", label:"Eevee & friends", names:["Eevee","Vaporeon","Jolteon","Flareon","Espeon","Umbreon","Leafeon","Glaceon","Sylveon"] },
  { id:"gengar", label:"Gengar", names:["Gengar"] },
  { id:"umbreon", label:"Umbreon", names:["Umbreon"] },
  { id:"scyther", label:"Scyther", names:["Scyther"] }
];
const MON_LIST = ["Bulbasaur","Ivysaur","Venusaur","Charmander","Charmeleon","Charizard","Squirtle","Wartortle","Blastoise","Pikachu","Raichu","Clefairy","Jigglypuff","Meowth","Psyduck","Growlithe","Arcanine","Abra","Alakazam","Machamp","Gengar","Onix","Scyther","Magikarp","Gyarados","Lapras","Ditto","Eevee","Vaporeon","Jolteon","Flareon","Snorlax","Articuno","Zapdos","Moltres","Dragonite","Mewtwo","Mew","Typhlosion","Espeon","Umbreon","Scizor","Heracross","Tyranitar","Lugia","Ho-Oh","Celebi","Blaziken","Gardevoir","Aggron","Absol","Salamence","Metagross","Rayquaza","Jirachi","Torterra","Infernape","Empoleon","Lucario","Garchomp","Glaceon","Leafeon","Dialga","Palkia","Giratina","Darkrai","Arceus","Zoroark","Zekrom","Reshiram","Greninja","Sylveon","Mimikyu","Solgaleo","Lunala","Rillaboom","Cinderace","Inteleon","Dragapult","Zacian","Zamazenta","Eternatus","Meowscarada","Skeledirge","Quaquaval","Tinkaton","Annihilape","Kingambit","Koraidon","Miraidon","Pecharunt","Ogerpon","Ceruledge","Armarouge","Gholdengo"];
const COLORS = ["#86DEFF","#ABB28D","#E9D5C0","#F3EDC8","#F6C9C9","#E4E7DA"];
const GRADES = [["PSA","10"],["PSA","9"],["CGC","10"],["BGS","9.5"]];
const POCKET_SET = /^(?:P-A|[AB]\d+[a-z]*)$/;
// Sets whose TCGdex payload has no card art (trainer kits, galleries, samples).
const IMAGELESS_SETS = new Set(["2011bw","2012bw","2014xy","2015xy","2016xy","2017sm","2018sm","2019sm","2021swsh","2022swsh","2023sv","2024sv","30th-c","bog","cel25cc","ex5.5","exu","jumbo","mee","mep","mfb","miscp","rc","sm3.5","sm7.5","sp","sve","swsh10tg","swsh11tg","swsh12.5gg","swsh12tg","swsh4.5sv","swsh9tg","tk-bw-e","tk-bw-z","tk-dp-l","tk-dp-m","tk-ex-latia","tk-ex-latio","tk-ex-m","tk-ex-p","tk-hs-g","tk-hs-r","tk-sm-l","tk-sm-r","tk-xy-b","tk-xy-latia","tk-xy-latio","tk-xy-n","tk-xy-p","tk-xy-su","tk-xy-sy","tk-xy-w","wp","xya"]);
const POCKET_RARITIES = new Set(["One Diamond","Two Diamond","Three Diamond","Four Diamond","One Star","Two Star","Three Star","One Shiny","Two Shiny","Crown"]);
const TCGDEX = "https://api.tcgdex.net/v2/en";
const TAP_SLOP = 6;

const deck = document.getElementById("deck");
const live = document.getElementById("live");
const profileEl = document.getElementById("profile");
const shell = document.getElementById("shell");
let tab = "hunt";
let browseIndex = null;
let browseReady = false;
let browseMode = null;
let restoreBrowseTab = false;
let browseBuildStarted = false;
let nameCacheDone = false;
/* A set or type string the catalog has not confirmed yet. It is kept in
   storage but not applied, so a bad value cannot empty the hunt. */
let rememberedSet = "";
let rememberedType = "";
let filters = loadFilters();
let wish = loadWish();
let binderState = loadBinders();
let settings = loadSettings();
const ownedIds = new Set();
const ownedSetById = new Map();
const celebrated = new Set();
let ownedNeedsSeed = false;
let ownedInlineMigrated = false;
/* A shared link is only a picture of someone else's cards. Boot still runs
   before that sheet opens, and it must not invent a collection or a filter
   record in a browser that did not have one. */
let receivedShareAtOpen = false;
let ownedMissingAtOpen = false;
let filtersMissingAtOpen = false;
const pendingCelebrate = [];
let logState = { v:1, days:[], events:[] };
let pile = [];
let moverQueue = [];
let moverHunt = false;
let briefs = [];
let seen = new Set();
let gemCatalog = null;
let gemCatalogPromise = null;
let gemFx = null;
let gemCycle = null;
let gemNote = "";
let gemNoteTimer = 0;
let undoStack = [];
let generation = 0;
let loading = false;
let streamDone = false;
let searchStarted = 0;
let lastFound = 0;
let paused = false;
let pumpError = "";
let catalogBusy = false;
let effort = 0;
let matched = 0;
let pageNo = 1;
let queryDone = false;
let openingOrder = [];
let openingCursor = 0;
let openingDone = false;
let chasePage = 1;
let chaseDone = false;
let spice = false;
let mixTurn = 0;
let mixCursor = 0;
let mixExhausted = false;
let mixOrder = [];
let nameOrder = 0;
const mixBags = new Map();
const namePages = new Map();
const favoritePages = new Map();
let favoriteTurn = 0;
let bulkCursor = 0;
let gradedCursor = 0;
let priceLane = 0;
let pricePage = 1;
let priceOrigin = 1;
let priceWrapped = false;
let laneOrder = null;
let laneStates = null;
let setWalk = null;
let feedExhausted = false;
let holdFeed = false;
let tailCursor = 0;
let tailDone = false;
let pullSerial = 0;
let busyStrike = 0;
let busyUntil = 0;
let busyRenderTimer = 0;
let pumpEpoch = 0;
let huntPumps = 0;
let huntWatch = 0;
let huntProgressAt = 0;
let huntFetchSeq = 0;
let huntBatch = [];
let busyHold = false;
let setListHoldUntil = 0;
let confettiTimer = 0;
let confettiUntil = 0;
let HUNT_SILENT_MS = 20000;
let HUNT_FETCH_MS = 12000;
const SET_LIST_WAIT_MS = 1500;
const SET_LIST_RETRY_MS = 4000;
const SET_LIST_RETRY_CAP = 3;
const huntInflight = new Map();
const setListFails = new Map();
const fetchFails = new Map();
let deferred = [];
const CARD_FETCH_RETRIES = 3;
const bulkBags = new Map();
const imageless = new Set(IMAGELESS_SETS);
const setPools = new Map();
const setLists = new Map();
const cardCache = new Map();
const meta = { sets:[], types:[], rarities:[], ready:false };
let metaPromise = null;
let scrydex = { ready:false, cards:{} };
let scrydexPromise = null;
let profileCard = null;
let profilePinned = false;
let pinnedTopId = "";
let summaryId = "";
let sideKey = "";
let deckTopId = "";
let deckTopSeen = false;
let variantChoice = new Map();
let chartRange = "90d";
let historyPicked = false;
let historyGate = null;
let priceHistoryFile = null;
let priceHistoryReady = false;
let compareGrade = "";
let reserved = new Set();
let pendingSwipes = [];
let swipeBusy = false;
let audioCtx = null;
let setView = null;
let binderView = null;
let wishWatch = false;
let wishWanted = false;
let watchRendering = false;
let dealsFrom = "shelf";
let dealsOpenedAt = 0;
let dealsToken = 0;
const visitLocked = new Set();
const visitPrior = Object.create(null);
let binderOpenAnim = false;
let flipPage = 0;
let pendingSparkle = -1;
let binderToastTimer = 0;
let fillBinderId = "";
let fillSelected = new Set();
let menuCard = null;
let restoreFocus = null;
let profileOpener = null;
let onboardOpener = null;
let pricePointer = 0;
window.addEventListener("pointerdown", () => { pricePointer++; }, true);
window.addEventListener("pointerup", () => { pricePointer = Math.max(0, pricePointer - 1); }, true);
window.addEventListener("pointercancel", () => { pricePointer = Math.max(0, pricePointer - 1); }, true);

const COUNT_NS = "binderhunt.kyrohmotz.github.io";
function doNotTrack(){
  try {
    const flag = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
    return flag === "1" || flag === "yes";
  } catch (e) { return true; }
}
function countEvent(name){
  try {
    if (doNotTrack()) return;
    if (!/^[a-z0-9-]{3,32}$/.test(name)) return;
    if (typeof fetch !== "function") return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    fetch("https://abacus.jasoncameron.dev/hit/" + COUNT_NS + "/" + name, { method:"GET", credentials:"omit", cache:"no-store", keepalive:true }).catch(() => {});
  } catch (e) {}
}
function localDay(){
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function countPage(){
  countEvent("pageview");
  let day = "";
  try { day = localDay(); logVisit(day); } catch (e) {}
  try {
    if (!day || localStorage.getItem("bh.visit.day") === day) return;
    localStorage.setItem("bh.visit.day", day);
  } catch (e) { return; }
  countEvent("visit");
}

function num(v){ return typeof v === "number" && Number.isFinite(v) ? v : null; }
function pos(v){ const n = typeof v === "number" ? v : (v == null || v === "" ? null : Number(v)); return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null; }
function esc(s){ return String(s ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch])); }
function safeImg(url){
  if (typeof url !== "string") return "";
  if (url.startsWith("https://assets.tcgdex.net/") || url.startsWith("https://images.pokemontcg.io/")) return url;
  return "";
}
function artRecord(card){
  try {
    if (!card || !card.id || typeof scrydex === "undefined" || !scrydex || !scrydex.cards) return null;
    return scrydex.cards[card.id] || null;
  } catch (e) { return null; }
}
function artList(card, large){
  if (!window.BinderArt || !BinderArt.chain) return null;
  return BinderArt.chain(card, { large: !!large, record: artRecord(card) });
}
function knownArt(card){
  const chained = artList(card, false);
  if (chained) return chained;
  const urls = [];
  const push = value => {
    const url = safeImg(value);
    if (url && !urls.includes(url)) urls.push(url);
  };
  if (!card) return urls;
  push(card.thumb);
  push(card.img);
  const base = safeImg(card.image);
  if (base) push(base + "/low.webp");
  push(card.backup);
  return urls;
}
function shuffle(list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function money(n, currency){
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0.01) return null;
  const text = new Intl.NumberFormat("en-US", { style:"currency", currency: currency || (settings.currency === "EUR" ? "EUR" : "USD") }).format(n);
  if (/^[^0-9]*0\.00$/.test(text)) return null;
  return text;
}
function priceText(n, currency){ return money(n, currency) || "—"; }
function groupNum(n){ return typeof n === "number" && Number.isFinite(n) ? new Intl.NumberFormat("en-US").format(n) : "—"; }
function compactMoney(n, currency){
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0.01) return "";
  const sym = currency === "EUR" ? "€" : "$";
  if (n >= 10000) return sym + Math.round(n / 1000) + "k";
  if (n >= 100) return sym + Math.round(n).toLocaleString("en-US");
  return sym + n.toFixed(2);
}
function variantLabel(key){ return String(key).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]/g, " ").replace(/\b\w/g, c => c.toUpperCase()); }
function wide(){ return matchMedia("(min-width: 1024px)").matches; }
function ensureLabelFont(){
  if (wide() || document.getElementById("latoFace")) return;
  const style = document.createElement("style");
  style.id = "latoFace";
  style.textContent = '@font-face{font-family:Lato;src:url("fonts/lato-700-italic.woff2") format("woff2");font-weight:700;font-style:italic;font-display:swap}';
  document.head.appendChild(style);
}
function isPocketId(id){ return POCKET_SET.test(id || ""); }
function isDigital(card){
  if (!card) return false;
  const setId = card.setId || String(card.id || "").split("-")[0];
  if (isPocketId(setId)) return true;
  if (card.serieId === "tcgp") return true;
  if (POCKET_RARITIES.has(card.rarity)) return true;
  return false;
}
function eraOf(id){
  const s = String(id || "");
  if (/^me/.test(s)) return "Mega Evolution";
  if (/^sv/.test(s)) return "Scarlet & Violet";
  if (/^swsh/.test(s)) return "Sword & Shield";
  if (/^sm/.test(s)) return "Sun & Moon";
  if (/^xy/.test(s)) return "XY";
  if (/^bw/.test(s)) return "Black & White";
  if (/^(hgss|col)/.test(s)) return "HeartGold & SoulSilver";
  if (/^(dp|pl)/.test(s)) return "Diamond & Pearl";
  if (/^ex/.test(s)) return "EX";
  if (/^(base|gym|neo|ecard|pop|np|si)/.test(s)) return "WOTC";
  return "Other";
}
function numId(v){ const n = parseInt(String(v || "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? n : 0; }
function announce(text){ live.textContent = ""; setTimeout(() => { live.textContent = text; }, 20); }
let milestonesReady = null;
function ensureMilestones(){
  if (window.BinderMilestonesUI) return Promise.resolve(window.BinderMilestonesUI);
  if (!milestonesReady) {
    milestonesReady = loadStyle("css/milestones.css").then(() => loadScript("js/milestones.js")).then(() => loadScript("js/milestones-ui.js")).then(() => window.BinderMilestonesUI);
  }
  return milestonesReady.catch(err => { milestonesReady = null; throw err; });
}
let goalsReady = null;
function ensureGoals(){
  if (window.BinderGoalsUI) return Promise.resolve(window.BinderGoalsUI);
  if (!goalsReady) {
    goalsReady = loadStyle("css/goals.css")
      .then(() => loadScript("js/budget.js"))
      .then(() => loadScript("js/chase.js"))
      .then(() => loadScript("js/goals.js"))
      .then(() => loadScript("js/goals-ui.js"))
      .then(() => window.BinderGoalsUI);
  }
  return goalsReady.catch(err => { goalsReady = null; throw err; });
}
function scheduleGoals(){
  const run = () => { ensureGoals().then(ui => { if (ui && typeof ui.paintPrompt === "function") ui.paintPrompt(); }).catch(() => {}); };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2800 });
  else setTimeout(run, 1200);
}
function noteMilestones(){
  const run = () => {
    const ui = window.BinderMilestonesUI;
    if (!ui || typeof ui.sync !== "function") return;
    try { ui.sync(); } catch (e) {}
  };
  if (window.BinderMilestonesUI) { run(); return; }
  ensureMilestones().then(run).catch(() => {});
}
function reduceMotion(){
  if (settings.reduce === "on") return true;
  if (settings.reduce === "off") return false;
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function applyMotion(){
  document.documentElement.classList.toggle("reduce", settings.reduce === "on" || (settings.reduce !== "off" && reduceMotion()));
  document.documentElement.classList.toggle("motion-on", settings.reduce === "off");
}
function toad(){ return `<svg class="toad" viewBox="0 0 64 40" aria-hidden="true"><ellipse cx="32" cy="28" rx="22" ry="10" fill="#E9D5C0" stroke="#1F1F1E" stroke-width="2.5"/><circle cx="20" cy="16" r="8" fill="#ABB28D" stroke="#1F1F1E" stroke-width="2.5"/><circle cx="44" cy="16" r="8" fill="#ABB28D" stroke="#1F1F1E" stroke-width="2.5"/><circle cx="20" cy="16" r="1.6" fill="#1F1F1E"/><circle cx="44" cy="16" r="1.6" fill="#1F1F1E"/></svg>`; }

function loadWish(){
  try { const raw = JSON.parse(localStorage.getItem("binderhuntWish") || "[]"); return Array.isArray(raw) ? raw.filter(c => c && c.id) : []; }
  catch (e) { return []; }
}
function binderStorageKey(){
  return (window.BinderThemes && BinderThemes.KEYS && BinderThemes.KEYS.binders) || "bh.binders.v1";
}
function loadBinders(){
  try {
    const raw = JSON.parse(localStorage.getItem(binderStorageKey()) || "null");
    if (window.BinderThemes) return BinderThemes.normalizeState(raw);
    if (raw && Array.isArray(raw.binders)) return { discoveryId: raw.discoveryId || "", binders: raw.binders.filter(b => b && b.id && b.name) };
  } catch (e) {}
  return { discoveryId:"", binders:[] };
}
function blankFilters(){
  return { set:"", rarities:[], era:"", type:"", names:[], artist:"", min:null, max:null, pricePreset:"", graded:false, gem:false };
}
function knownEra(value){
  if (typeof value !== "string") return "";
  const era = value.trim();
  if (!era) return "";
  if (ERA_GROUPS.some(g => g.id === era)) return era;
  if (ERA_ORDER.includes(era)) return era;
  return "";
}
function knownType(value){
  if (typeof value !== "string") return "";
  const type = value.trim();
  if (!type) return "";
  if (CARD_TYPES.includes(type)) return type;
  if (meta.types && meta.types.includes(type)) return type;
  return "";
}
function storedNames(value){
  if (!Array.isArray(value)) return [];
  const names = [];
  value.forEach(item => {
    if (typeof item !== "string" || names.length >= 24) return;
    const name = item.trim().slice(0, 24);
    if (name) names.push(name);
  });
  return names;
}
function storedArtist(value){
  if (typeof value !== "string") return "";
  const name = value.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!name || name === "[object Object]") return "";
  return name;
}
function storedRarities(value){
  if (!Array.isArray(value)) return [];
  const rarities = [];
  value.forEach(item => {
    if (typeof item !== "string") return;
    const rarity = item.trim();
    if (!rarity || rarity.length > 60 || rarity === "[object Object]" || rarities.includes(rarity)) return;
    rarities.push(rarity);
  });
  return rarities;
}
function catalogHasSet(id){
  if (!id) return false;
  if (MUST_SETS.some(s => s.id === id)) return true;
  return !!(meta.sets && meta.sets.some(s => s && s.id === id));
}
function loadFilters(){
  const blank = blankFilters();
  rememberedSet = "";
  rememberedType = "";
  try {
    const raw = JSON.parse(localStorage.getItem("bh.filters.v3") || "null");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return blank;
    const next = blank;
    if (typeof raw.set === "string") {
      const id = raw.set.trim();
      if (id && id.length <= 40) {
        if (MUST_SETS.some(s => s.id === id)) next.set = id;
        else rememberedSet = id;
      }
    }
    if (typeof raw.type === "string") {
      const type = raw.type.trim();
      if (CARD_TYPES.includes(type)) next.type = type;
      else if (type && type.length <= 32) rememberedType = type;
    }
    next.names = storedNames(raw.names);
    next.artist = storedArtist(raw.artist);
    next.rarities = storedRarities(raw.rarities);
    next.era = knownEra(raw.era);
    next.min = pos(raw.min);
    next.max = pos(raw.max);
    next.pricePreset = raw.pricePreset === "under10" || raw.pricePreset === "mid" || raw.pricePreset === "high" ? raw.pricePreset : "";
    next.graded = raw.graded === true;
    next.gem = raw.gem === true;
    return next;
  } catch (e) { return blank; }
}
function dropHeldFilters(){
  rememberedSet = "";
  rememberedType = "";
}
/* Once the catalog is in, keep a held set or type only if it is real.
   Anything else is dropped. The hunt never searched with it. */
function settleStoredFilters(){
  if (!meta.complete) return;
  const before = JSON.stringify(filters);
  if (rememberedSet) {
    const id = rememberedSet;
    rememberedSet = "";
    if (!filters.set && catalogHasSet(id)) filters.set = id;
  }
  if (filters.set && !catalogHasSet(filters.set)) filters.set = "";
  if (rememberedType) {
    const type = rememberedType;
    rememberedType = "";
    const known = knownType(type);
    if (!filters.type && known) filters.type = known;
  }
  if (filters.type && !knownType(filters.type)) filters.type = "";
  const changed = JSON.stringify(filters) !== before;
  /* The blank filter object is not a choice the person made. Leave the key
     unset when this visit arrived as a share and nothing was stored. */
  if (receivedShareAtOpen && filtersMissingAtOpen) {
    if (changed && tab === "hunt") restart({ skipFilterWrite:true });
    else paintChips();
    return;
  }
  saveFilters();
  if (changed && tab === "hunt") restart();
  else paintChips();
}
function loadSettings(){
  const blank = { sound:false, haptics:true, reduce:"auto", currency:"USD" };
  try {
    const raw = JSON.parse(localStorage.getItem("bh.settings.v1") || "null");
    if (!raw) {
      if (localStorage.getItem("binderhuntSound") === "1") blank.sound = true;
      return blank;
    }
    return { sound:!!raw.sound, haptics:raw.haptics !== false, reduce:raw.reduce === "on" || raw.reduce === "off" ? raw.reduce : "auto", currency:raw.currency === "EUR" ? "EUR" : "USD" };
  } catch (e) { return blank; }
}
function pruneMostWanted(){
  if (window.BinderMostWanted) {
    try { BinderMostWanted.prune(localStorage, wish); } catch (e) {}
    return;
  }
  try {
    const raw = JSON.parse(localStorage.getItem("bh.mostwanted.v1") || "null");
    if (!raw || !Array.isArray(raw.ids)) return;
    const keep = new Set(wish.map(card => card && card.id).filter(Boolean));
    const ids = raw.ids.filter(id => keep.has(id));
    if (ids.length !== raw.ids.length) localStorage.setItem("bh.mostwanted.v1", JSON.stringify({ v:1, ids }));
  } catch (e) {}
}
function mostWantedOn(id){
  if (window.BinderMostWantedUI) return BinderMostWantedUI.isOn(id);
  try {
    const raw = JSON.parse(localStorage.getItem("bh.mostwanted.v1") || "null");
    const ids = raw && Array.isArray(raw.ids) ? raw.ids : [];
    return ids.indexOf(id) !== -1 && wish.some(card => card && card.id === id);
  } catch (e) { return false; }
}
function saveWish(){ try { localStorage.setItem("binderhuntWish", JSON.stringify(wish)); } catch (e) {} pruneMostWanted(); paintContext(); paintCount(); if (tab === "binders") renderBinders(); if (tab === "sets") renderSets(); if (tab === "value" && window.BinderValueUI) window.BinderValueUI.refresh(); if (tab === "dex" && window.BinderDexUI) window.BinderDexUI.refresh(); if (tab === "rips" && window.BinderRipsUI) window.BinderRipsUI.refresh(); noteMilestones(); }
function saveBinders(){ try { localStorage.setItem(binderStorageKey(), JSON.stringify(binderState)); } catch (e) {} if (tab === "binders") renderBinders(); paintDiscovery(); paintRail(); noteMilestones(); }
function saveFilters(){
  if (filters.set) rememberedSet = "";
  if (filters.type) rememberedType = "";
  const payload = {
    set: filters.set || rememberedSet || "",
    rarities: filters.rarities || [],
    era: filters.era || "",
    type: filters.type || rememberedType || "",
    names: filters.names || [],
    min: filters.min,
    max: filters.max,
    pricePreset: filters.pricePreset || "",
    graded: filters.graded === true,
    gem: filters.gem === true
  };
  if (filters.artist) payload.artist = filters.artist;
  try { localStorage.setItem("bh.filters.v3", JSON.stringify(payload)); } catch (e) {}
  paintChips();
}
function saveSettings(){ try { localStorage.setItem("bh.settings.v1", JSON.stringify(settings)); } catch (e) {} applyMotion(); }

const OWNED_KEY = "bh.owned.v1";
const LOG_KEY = "bh.log.v1";
const LOG_MAX_EVENTS = 200;
const LOG_MAX_DAYS = 400;
function cleanId(id){
  const s = typeof id === "string" ? id.trim() : "";
  return s && s.length <= 80 ? s : "";
}
function asId(v){
  if (typeof v === "string") return cleanId(v);
  if (v && typeof v.id === "string") return cleanId(v.id);
  return "";
}
function loadCollectionState(){
  loadOwned();
  loadLog();
  quietSeedBinders();
}
function loadOwned(){
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(OWNED_KEY) || "null"); } catch (e) { raw = null; }
  const ids = extractOwnedIds(raw);
  if (ids) {
    ids.forEach(v => { const id = asId(v); if (id) ownedIds.add(id); });
    if (raw && raw.sets && typeof raw.sets === "object") {
      Object.keys(raw.sets).forEach(id => {
        if (!ownedIds.has(id)) return;
        const sid = cleanId(raw.sets[id]);
        if (sid) ownedSetById.set(id, sid);
      });
    }
    if (raw && Array.isArray(raw.celebrated)) raw.celebrated.forEach(k => { if (typeof k === "string" && k.length && k.length < 80) celebrated.add(k); });
    ownedNeedsSeed = !!(raw && raw.seeded === false);
    if (!raw || raw.v !== 1 || !Array.isArray(raw.ids)) saveOwned();
    return;
  }
  ownedNeedsSeed = true;
  if (receivedShareAtOpen && ownedMissingAtOpen) {
    ownedNeedsSeed = false;
    return;
  }
  ownedInlineMigrated = migrateInlineOwned();
  saveOwned();
}
function extractOwnedIds(raw){
  if (raw == null) return null;
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "object") {
    if (Array.isArray(raw.ids)) return raw.ids;
    if (Array.isArray(raw.cards)) return raw.cards;
    return [];
  }
  return [];
}
function migrateInlineOwned(){
  let found = false;
  const take = card => {
    if (!card || !card.id) return;
    if (card.owned !== true && card.status !== "owned") return;
    const id = cleanId(String(card.id));
    if (!id) return;
    ownedIds.add(id);
    if (card.setId) ownedSetById.set(id, cleanId(String(card.setId)) || String(card.setId));
    delete card.owned;
    if (card.status === "owned") delete card.status;
    found = true;
  };
  wish.forEach(take);
  binderState.binders.forEach(b => (b.cards || []).forEach(take));
  return found;
}
function saveOwned(){
  const sets = {};
  ownedIds.forEach(id => { const sid = ownedSetById.get(id); if (sid) sets[id] = sid; });
  const payload = { v:1, ids:[...ownedIds], sets, celebrated:[...celebrated].slice(-500), seeded:!ownedNeedsSeed };
  try { localStorage.setItem(OWNED_KEY, JSON.stringify(payload)); } catch (e) {}
  paintRail();
  if (tab === "value" && window.BinderValueUI) window.BinderValueUI.refresh();
  if (tab === "dex" && window.BinderDexUI) window.BinderDexUI.refresh();
  noteMilestones();
}
function blankLog(){ return { v:1, days:[], events:[] }; }
function loadLog(){
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(LOG_KEY) || "null"); } catch (e) { raw = null; }
  if (!raw || typeof raw !== "object") {
    logState = blankLog();
    try {
      const day = localStorage.getItem("bh.visit.day");
      if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) logState.days.push(day);
    } catch (e) {}
    if (logState.days.length) saveLog();
    return;
  }
  logState = trimLog({
    v:1,
    days:Array.isArray(raw.days) ? raw.days : [],
    events:Array.isArray(raw.events) ? raw.events : []
  });
}
function trimLog(log){
  const days = [];
  (log.days || []).forEach(d => {
    if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !days.includes(d)) days.push(d);
  });
  const events = (log.events || []).filter(e => e && (e.k === "save" || e.k === "own" || e.k === "daily") && typeof e.id === "string" && e.id.length <= 80 && /^\d{4}-\d{2}-\d{2}$/.test(e.t)).slice(-LOG_MAX_EVENTS);
  return { v:1, days:days.slice(-LOG_MAX_DAYS), events };
}
function saveLog(){
  logState = trimLog(logState);
  try {
    let payload = JSON.stringify(logState);
    while (payload.length > 48000 && logState.events.length) {
      logState.events.shift();
      payload = JSON.stringify(logState);
    }
    localStorage.setItem(LOG_KEY, payload);
  } catch (e) {}
}
function logVisit(day){
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || "")) return;
  if (logState.days.includes(day)) return;
  logState.days.push(day);
  saveLog();
}
function logEvent(kind, id, extra){
  const clean = cleanId(String(id || ""));
  if (!clean || (kind !== "save" && kind !== "own" && kind !== "daily")) return;
  const row = { t:localDay(), k:kind, id:clean };
  if (kind === "daily" && extra && /^\d{4}-\d{2}-\d{2}$/.test(extra.day || "")) row.t = extra.day;
  if (extra && typeof extra.on === "boolean") row.on = extra.on;
  if (kind === "daily" && extra) {
    if (Number.isFinite(extra.n)) row.n = extra.n;
    if (Number.isFinite(extra.g)) row.g = extra.g;
    if (typeof extra.ok === "boolean") row.ok = extra.ok;
  }
  logState.events.push(row);
  saveLog();
}
function setIdOf(card){
  if (!card) return "";
  const explicit = card.setId ? cleanId(String(card.setId)) : "";
  if (explicit) return explicit;
  const id = cleanId(String(card.id || ""));
  if (!id) return "";
  const remembered = ownedSetById.get(id);
  if (remembered) return remembered;
  if (meta.sets.length) {
    let best = "";
    meta.sets.forEach(s => {
      if ((id === s.id || id.startsWith(s.id + "-")) && s.id.length > best.length) best = s.id;
    });
    if (best) return best;
  }
  const cut = id.lastIndexOf("-");
  return cut > 0 ? id.slice(0, cut) : "";
}
function ownedCountsBySet(){
  const counts = new Map();
  ownedIds.forEach(id => {
    const sid = ownedSetById.get(id) || setIdOf({ id });
    if (!sid) return;
    counts.set(sid, (counts.get(sid) || 0) + 1);
  });
  return counts;
}
function setCardList(setId){
  if (setView && setView.id === setId && Array.isArray(setView.cards) && setView.cards.length) return setView.cards;
  const bag = setLists.get(setId);
  if (bag && Array.isArray(bag.cards) && bag.cards.length) return bag.cards;
  return null;
}
function countOwnedInSet(setId, cards){
  const list = (cards && cards.length) ? cards : setCardList(setId);
  if (list && list.length) {
    const seen = new Set();
    let n = 0;
    list.forEach(c => {
      const id = c && c.id;
      if (!id || seen.has(id)) return;
      seen.add(id);
      if (ownedIds.has(id)) n++;
    });
    return n;
  }
  let n = 0;
  ownedIds.forEach(id => { if (ownedSetById.get(id) === setId) n++; });
  return n;
}
function clampedOwned(matched, total){
  const n = Math.max(0, matched || 0);
  if (total > 0) return Math.min(n, total);
  return n;
}
function setTotal(set){
  const c = set && set.cardCount;
  if (!c || typeof c !== "object") return 0;
  const total = Number(c.total);
  const official = Number(c.official);
  if (Number.isFinite(total) && total > 0) return Math.round(total);
  if (Number.isFinite(official) && official > 0) return Math.round(official);
  return 0;
}
function setCompletion(set){
  const total = setTotal(set);
  const owned = clampedOwned(countOwnedInSet(set && set.id), total);
  if (!total) return { owned, total:0, pct:null };
  const pct = Math.round((owned / total) * 100);
  if (!Number.isFinite(pct)) return { owned, total, pct:null };
  return { owned, total, pct:Math.max(0, Math.min(100, pct)) };
}
function progressLabel(owned, total){
  const left = Math.max(0, total - owned);
  if (left === 0) return "Complete";
  if (left === 1) return "1 to go";
  return left + " to go";
}
function progressOf(list){
  const cards = list || [];
  const total = cards.length;
  const owned = cards.filter(c => c && ownedIds.has(c.id)).length;
  return { owned, total, label: total ? progressLabel(owned, total) : "Ready for cards" };
}
function ringShown(owned, total){
  const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((owned / total) * 100))) : 0;
  return total > 0 && Number.isFinite(pct) ? pct + "%" : "–";
}
function ringMarkup(owned, total){
  const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((owned / total) * 100))) : 0;
  const c = 2 * Math.PI * 15.5;
  const dash = total > 0 && Number.isFinite(pct) ? (pct / 100) * c : 0;
  const shown = ringShown(owned, total);
  const done = total > 0 && owned >= total;
  return `<svg class="ring${done ? " done" : ""}" viewBox="0 0 42 42" aria-hidden="true"><circle class="ring-track" cx="21" cy="21" r="15.5"></circle><circle class="ring-val" cx="21" cy="21" r="15.5" stroke-dasharray="${dash.toFixed(2)} ${c.toFixed(2)}"></circle><text x="21" y="21" text-anchor="middle" dominant-baseline="central">${esc(shown)}</text></svg>`;
}
function friendlySetName(id){
  const name = setName(id);
  if (!name || name === id) return "This set";
  return name;
}
function binderFull(binder){
  const cards = (binder && binder.cards) || [];
  return cards.length > 0 && cards.every(c => c && ownedIds.has(c.id));
}
function noteBinder(binder, beforeOwned){
  if (!binder || !binderFull(binder)) return "";
  const total = (binder.cards || []).length;
  const before = Number.isFinite(beforeOwned) ? beforeOwned : 0;
  if (!(before < total)) return "";
  const key = "binder:" + binder.id;
  if (celebrated.has(key)) return "";
  celebrated.add(key);
  return binder.name + " is complete.";
}
function noteSet(setId){
  if (!setId) return "";
  const list = setCardList(setId);
  if (!list || !list.length) return "";
  const set = meta.sets.find(s => s.id === setId);
  const total = setTotal(set) || list.length;
  if (!total) return "";
  const matched = countOwnedInSet(setId, list);
  const owned = clampedOwned(matched, total);
  if (owned < total) return "";
  const key = "set:" + setId;
  if (celebrated.has(key)) return "";
  celebrated.add(key);
  return friendlySetName(setId) + " is complete.";
}
const setListInflight = new Map();
const setListRetryAt = new Map();
const deferSetConfetti = new Map();
function publishSetCelebration(setId){
  if (!setId || ownedNeedsSeed) return "";
  const msg = noteSet(setId);
  if (!msg) return "";
  saveOwned();
  if (deferSetConfetti.has(setId)) {
    deferSetConfetti.set(setId, msg);
    return msg;
  }
  showConfetti(msg);
  return msg;
}
function holdConfetti(el, ms){
  if (!el) return;
  clearTimeout(confettiTimer);
  confettiUntil = Date.now() + ms;
  confettiTimer = setTimeout(() => { if (el.isConnected) el.remove(); }, ms);
}
function showSetFollowUp(binderMsgs, setMsg, startedAt){
  if (!setMsg) return;
  const live = document.querySelector(".confetti p");
  if (binderMsgs.length && live && Date.now() - startedAt <= SET_LIST_WAIT_MS) {
    live.textContent = binderMsgs.concat(setMsg).join(" ");
    live.append(document.createRange().createContextualFragment(toad()));
    announce(setMsg);
    holdConfetti(live.closest(".confetti"), 2500);
    return;
  }
  showConfetti(setMsg);
}
function rememberSetList(id, bag){
  setLists.set(id, bag);
  if (bag && bag.cards && bag.cards.length) publishSetCelebration(id);
  return bag;
}
function inflightSetList(id, hunt){
  const entry = setListInflight.get(hunt ? id + ":hunt" : id);
  if (entry) return entry;
  if (!hunt) return null;
  return setListInflight.get(id) || null;
}
async function ensureSetList(id, opts){
  const hunt = !!(opts && opts.hunt);
  const ready = setCardList(id);
  if (ready) return ready;
  if (setLists.has(id)) return (setLists.get(id) || {}).cards || [];
  const again = setListRetryAt.get(id) || 0;
  if (again > Date.now()) {
    const err = new Error("set list retry");
    err.setListRetry = true;
    err.retryAt = again;
    throw err;
  }
  const pending = inflightSetList(id, hunt);
  if (pending) return pending;
  const key = hunt ? id + ":hunt" : id;
  const job = (async () => {
    try {
      const set = await getJson(TCGDEX + "/sets/" + encodeURIComponent(id), hunt ? { hunt:true } : undefined);
      const raw = set && Array.isArray(set.cards) ? set.cards : null;
      if (!raw || !raw.length) throw new Error("bad set list");
      const cards = raw.slice().sort((a, b) => numId(a.localId) - numId(b.localId) || String(a.id).localeCompare(String(b.id)));
      setListRetryAt.delete(id);
      setListFails.delete(id);
      rememberSetList(id, { cards, release:set.releaseDate || "", name:set.name || id });
      return cards;
    } catch (e) {
      if (e && !isBusyError(e)) {
        const n = (setListFails.get(id) || 0) + 1;
        setListFails.set(id, n);
        if (n < SET_LIST_RETRY_CAP) {
          const at = Date.now() + SET_LIST_RETRY_MS;
          setListRetryAt.set(id, at);
          e.setListRetry = true;
          e.retryAt = at;
        } else {
          e.setListGaveUp = true;
        }
      }
      throw e;
    } finally {
      setListInflight.delete(key);
    }
  })();
  setListInflight.set(key, job);
  return job;
}
function ownedResult(card, on, msgs){
  if (msgs.length) showConfetti(msgs.join(" "));
  else {
    if (settings.sound && !reduceMotion()) playTone(on ? 540 : 300);
    announce(on ? (card.name || "Card") + " is marked got it." : (card.name || "Card") + " is wanted again.");
  }
}
function collectNewCompletions(card, prior){
  const msgs = [];
  if (!card) return msgs;
  binderState.binders.forEach(b => {
    if ((b.cards || []).some(c => c && c.id === card.id)) {
      const before = prior && typeof prior.get === "function" ? prior.get(b.id) : 0;
      const msg = noteBinder(b, before);
      if (msg && !msgs.includes(msg)) msgs.push(msg);
    }
  });
  const setMsg = noteSet(setIdOf(card));
  if (setMsg && !msgs.includes(setMsg)) msgs.push(setMsg);
  return msgs;
}
function quietSeedBinders(){
  if (!ownedNeedsSeed) return;
  binderState.binders.forEach(b => { if (binderFull(b)) celebrated.add("binder:" + b.id); });
  saveOwned();
}
function backfillOwnedSets(){
  let changed = false;
  ownedIds.forEach(id => {
    if (ownedSetById.get(id)) return;
    const sid = setIdOf({ id });
    if (!sid) return;
    ownedSetById.set(id, sid);
    changed = true;
  });
  if (changed) saveOwned();
}
function pendingCard(item){ return item && item.card ? item.card : item; }
function quietSeedSets(){
  if (!ownedNeedsSeed) return;
  backfillOwnedSets();
  const skip = new Set();
  pendingCelebrate.forEach(item => { const id = setIdOf(pendingCard(item)); if (id) skip.add(id); });
  meta.sets.forEach(s => {
    if (skip.has(s.id)) return;
    const list = setCardList(s.id);
    if (!list || !list.length) return;
    const total = setTotal(s) || list.length;
    if (total && countOwnedInSet(s.id, list) >= total) celebrated.add("set:" + s.id);
  });
  const queued = pendingCelebrate.splice(0);
  ownedNeedsSeed = false;
  const msgs = [];
  queued.forEach(item => collectNewCompletions(pendingCard(item), item && item.prior).forEach(m => { if (!msgs.includes(m)) msgs.push(m); }));
  saveOwned();
  if (msgs.length) showConfetti(msgs.join(" "));
}
function refreshOwnedViews(id){
  if (tab === "binders") renderBinders();
  if (tab === "sets") renderSets();
  if (profileCard && profileCard.id === id && !profileEl.hidden) renderProfile(cardCache.get(id) || profileCard);
  paintRail();
  if (wide() && !profilePinned && tab !== "hunt") { sideKey = ""; paintSide(); }
}
function focusOwnedControl(id, origin){
  if (origin === "profile") {
    const btn = document.getElementById("profileOwn");
    if (btn) btn.focus();
    return;
  }
  if (origin === "pocket" || origin === "menu") {
    const btn = document.querySelector('.gotbtn[data-for="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]');
    if (btn) btn.focus();
  }
}
function binderOwnedNow(binder){
  return ((binder && binder.cards) || []).filter(c => c && ownedIds.has(c.id)).length;
}
function priorsFor(cardId){
  const prior = new Map();
  binderState.binders.forEach(b => {
    if ((b.cards || []).some(c => c && c.id === cardId)) prior.set(b.id, binderOwnedNow(b));
  });
  return prior;
}
function setOwned(card, on, origin){
  if (!card || !card.id) return false;
  const id = cleanId(String(card.id));
  if (!id) return false;
  const has = ownedIds.has(id);
  if (!!on === has) return false;
  const prior = on ? priorsFor(id) : null;
  if (on) {
    ownedIds.add(id);
    const sid = setIdOf(card);
    if (sid) ownedSetById.set(id, sid);
  } else {
    ownedIds.delete(id);
    ownedSetById.delete(id);
  }
  logEvent("own", id, { on:!!on });
  if (on) noteWrapped("own");
  let msgs = [];
  if (on && ownedNeedsSeed) pendingCelebrate.push({ card, prior });
  else if (on) msgs = collectNewCompletions(card, prior);
  saveOwned();
  if (settings.haptics) haptic(on ? 12 : 6);
  refreshOwnedViews(id);
  focusOwnedControl(id, origin);
  const sid = on ? setIdOf(card) : "";
  const setTotalNow = sid ? setTotal(meta.sets.find(s => s.id === sid)) : 0;
  const pendingSet = sid && !ownedNeedsSeed && !setCardList(sid) && !celebrated.has("set:" + sid) && setTotalNow && countOwnedInSet(sid) >= setTotalNow ? sid : "";
  if (pendingSet) {
    const binderMsgs = msgs.slice();
    if (binderMsgs.length) ownedResult(card, on, binderMsgs);
    deferSetConfetti.set(pendingSet, "");
    const startedAt = Date.now();
    ensureSetList(pendingSet).then(() => {
      let setMsg = deferSetConfetti.get(pendingSet) || "";
      deferSetConfetti.delete(pendingSet);
      if (!setMsg) {
        const late = noteSet(pendingSet);
        if (late) { saveOwned(); setMsg = late; }
      }
      if (setMsg) showSetFollowUp(binderMsgs, setMsg, startedAt);
      else if (!binderMsgs.length) ownedResult(card, on, []);
      if (tab === "sets") renderSets();
    }).catch(() => {
      deferSetConfetti.delete(pendingSet);
      if (!binderMsgs.length) ownedResult(card, on, []);
    });
    return true;
  }
  ownedResult(card, on, msgs);
  return true;
}
function snapshot(card){
  return {
    id:card.id, name:card.name || "", set:card.set || "", setId:card.setId || "", number:card.number || "",
    rarity:card.rarity || "", img:card.img || "", thumb:card.thumb || "", types:card.types || [],
    variants:card.variants || [], price:pos(card.price), source:card.source || "", stampedFirst:!!card.stampedFirst, holo:card.holo === true,
    artist:card.artist || "", hp:card.hp, flavor:card.flavor || "", legal:card.legal || null, cm:card.cm || null, printings:card.printings || []
  };
}
function discoveryBinder(){ return binderState.binders.find(b => b.id === binderState.discoveryId) || null; }
function themeOf(b){ return window.BinderThemes ? BinderThemes.themeOf(b) : ((b && b.theme) || { kind:"none" }); }
function speciesHit(cardName, species){
  if (window.BinderThemes) return BinderThemes.speciesHit(cardName, species);
  const n = String(cardName || "").toLowerCase();
  const s = String(species || "").toLowerCase().trim();
  if (!s) return false;
  if (n === s) return true;
  const edges = [" ", "-"];
  for (let i = 0; i < edges.length; i++) {
    if (n.startsWith(s + edges[i]) || n.endsWith(edges[i] + s)) return true;
    for (let j = 0; j < edges.length; j++) {
      if (n.includes(edges[i] + s + edges[j])) return true;
    }
  }
  return false;
}
function nameHit(card){
  return (filters.names || []).some(species => speciesHit(card && card.name, species));
}
function eraMatches(setId, era){
  if (!era) return true;
  const group = ERA_GROUPS.find(g => g.id === era);
  const got = eraOf(setId);
  if (group) return group.eras.includes(got);
  return got === era;
}
function eraLabel(era){
  const group = ERA_GROUPS.find(g => g.id === era);
  return group ? group.label : (era || "Era");
}
function namesLabel(){
  const names = filters.names || [];
  if (!names.length) return "Pokémon";
  const covered = HUNT_PICKS.filter(p => p.names.every(n => names.some(x => x.toLowerCase() === n.toLowerCase())));
  const explicit = covered.filter(p => !covered.some(other => other.id !== p.id && other.names.length > p.names.length && p.names.every(n => other.names.some(x => x.toLowerCase() === n.toLowerCase()))));
  const onlyPresets = explicit.length && names.every(n => explicit.some(p => p.names.some(x => x.toLowerCase() === n.toLowerCase())));
  if (onlyPresets && explicit.length === 1) return explicit[0].label;
  if (onlyPresets && explicit.length === 2) return explicit[0].label + ", " + explicit[1].label;
  if (onlyPresets) return explicit[0].label + " +" + (explicit.length - 1);
  if (names.length === 1) return names[0];
  return names[0] + " +" + (names.length - 1);
}
function priceLabel(){
  if (filters.pricePreset === "under10") return "Under $10";
  if (filters.pricePreset === "mid") return "$10–50";
  if (filters.pricePreset === "high") return "$50+";
  const lo = filters.min != null ? money(filters.min) : null;
  const hi = filters.max != null ? money(filters.max) : null;
  if (!lo && !hi) return "Price";
  if (!lo) return "Under " + hi;
  if (!hi) return lo + "+";
  return lo + "–" + hi;
}
function priceOk(price){
  if (filters.pricePreset === "under10") return price != null && price < 10;
  if (filters.pricePreset === "mid") return price != null && price >= 10 && price <= 50;
  if (filters.pricePreset === "high") return price != null && price >= 50;
  if (filters.min != null && (price == null || price < filters.min)) return false;
  if (filters.max != null && (price == null || price > filters.max)) return false;
  return true;
}
function matchesTheme(card, theme){
  if (window.BinderThemes) return BinderThemes.matchesTheme(card, theme);
  if (!theme || !theme.kind || theme.kind === "none") return true;
  if (theme.kind === "set") return !!theme.setId && card && card.setId === theme.setId;
  if (theme.kind === "type") return !!theme.type && card && (card.types || []).includes(theme.type);
  if (theme.kind === "pokemon") return !!theme.name && speciesHit(card && card.name, theme.name);
  return true;
}
function themePatch(binder){
  const theme = themeOf(binder);
  if (window.BinderThemes) return BinderThemes.huntFilters(theme);
  if (theme.kind === "set" && theme.setId) return { set:theme.setId, type:"", names:[] };
  if (theme.kind === "type" && theme.type) return { set:"", type:theme.type, names:[] };
  if (theme.kind === "pokemon" && theme.name) return { set:"", type:"", names:[theme.name] };
  return { set:"", type:"", names:[] };
}
function themeLabel(theme){
  if (!theme || theme.kind === "none" || !theme.kind) return "Any card";
  if (theme.kind === "set") return "Set · " + (setName(theme.setId) || theme.setId);
  if (theme.kind === "type") return "Type · " + theme.type;
  if (theme.kind === "pokemon") return theme.name ? theme.name + " cards" : "Pokémon cards";
  return "Any card";
}
function setName(id){ const s = meta.sets.find(x => x.id === id); return s ? s.name : id; }
function pricedVariants(card){
  return ((card && card.variants) || []).filter(v => v && (pos(v.market) || pos(v.mid) || pos(v.low)));
}
function rawPriceLib(){
  return window.BinderRawPrice && BinderRawPrice.headline ? BinderRawPrice : null;
}
function cacheHeadline(card){
  const lib = rawPriceLib();
  if (!lib || !card) return null;
  const rec = scryRecord(card);
  if (!rec || rec.missing) return null;
  return lib.headline(rec);
}
function standardMarketVariant(list){
  const priced = (list || []).filter(v => v && pos(v.market));
  if (!priced.length) return null;
  const lib = rawPriceLib();
  let best = null;
  priced.forEach(variant => {
    const candidate = { variant: variant.key || "", latest: pos(variant.market), points: 0 };
    const prev = best && { variant: best.key || "", latest: pos(best.market), points: 0 };
    const better = lib && lib.headlineBeats
      ? lib.headlineBeats(candidate, prev)
      : (!prev || candidate.latest < prev.latest || (candidate.latest === prev.latest && candidate.variant < prev.variant));
    if (better) best = variant;
  });
  return best;
}
function variantKeyNorm(name){
  return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function headlineVariant(card){
  const list = pricedVariants(card);
  const quote = cacheHeadline(card);
  // The saved headline wins over a live catalog row. A catalog row must
  // not replace the common printing, and it must not hide an oddball row
  // when that row is the only saved price.
  if (quote && pos(quote.price)) {
    const want = variantKeyNorm(quote.variant);
    const match = list.find(v => variantKeyNorm(v.key) === want);
    const base = match
      ? Object.assign({}, match, { market:quote.price })
      : { key:quote.variant, label:quote.label || "", market:quote.price, productId:null };
    if (quote.oddball) return Object.assign({}, base, { oddball:true, tag:quote.tag || "" });
    return base;
  }
  const standard = standardMarketVariant(list);
  if (standard) return standard;
  return list.slice().sort((a, b) => (pos(a.market) || 1e12) - (pos(b.market) || 1e12))[0] || null;
}
function usdOf(card){
  if (!card) return null;
  const quote = cacheHeadline(card);
  if (quote && pos(quote.price)) return pos(quote.price);
  const variant = standardMarketVariant(pricedVariants(card));
  if (variant && pos(variant.market)) return pos(variant.market);
  return pos(card.price);
}
function shownMoney(card){
  if (settings.currency === "EUR") {
    const printing = (card.printings || []).find(p => pos(p.avg)) || null;
    const avg = printing ? pos(printing.avg) : pos(card.cm && card.cm.avg);
    return avg ? { amount:avg, currency:"EUR" } : null;
  }
  const amount = usdOf(card);
  return amount ? { amount, currency:"USD" } : null;
}
function printingMoney(card, variant){
  if (settings.currency === "EUR") return shownMoney(card);
  const v = variant === undefined ? selectedVariant(card) : variant;
  if (v && pos(v.market)) return { amount:v.market, currency:"USD" };
  return shownMoney(card);
}
function valueOf(list){
  const nums = list.map(usdOf).filter(Boolean);
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0);
}

function editionFlags(name){
  const s = String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return { raw:s, first:/firstedition|1stedition/.test(s), shadowless:s.includes("shadowless"), reverse:s.includes("reverse"), unlimited:s.includes("unlimited"), fourth:s.includes("fourth"), jumbo:s.includes("jumbo"), metal:s.includes("metal") };
}
function samePrinting(label, tcgKey){
  const a = editionFlags(label), b = editionFlags(tcgKey);
  if (a.jumbo || a.metal || a.fourth) return false;
  if (a.first || a.shadowless || a.reverse || b.first || b.shadowless || b.reverse) return a.first === b.first && a.shadowless === b.shadowless && a.reverse === b.reverse;
  if (a.unlimited || a.raw === "holofoil" || a.raw === "holo" || a.raw === "normal" || a.raw.includes("holo")) return true;
  return a.raw === b.raw;
}
function chosenVariant(names, tcgKey){
  const key = editionFlags(tcgKey).raw;
  const exact = names.find(name => editionFlags(name).raw === key);
  if (exact) return exact;
  const matches = names.filter(name => samePrinting(name, tcgKey));
  if (!matches.length) return "";
  const unlimited = matches.find(name => { const f = editionFlags(name); return f.unlimited && f.raw.includes("holo"); });
  return unlimited || matches[0];
}
function selectedVariant(card){
  const list = pricedVariants(card);
  const want = card && variantChoice.get(card.id);
  if (want) {
    const picked = list.find(v => v.key === want);
    if (picked) return picked;
  }
  return headlineVariant(card);
}
function shownVariantTag(variant){
  if (!variant || settings.currency === "EUR") return "";
  if (variant.tag) return variant.tag;
  const lib = rawPriceLib();
  if (!lib || lib.isStandardPrinting(variant.key)) return "";
  return lib.variantTag(variant.key);
}
function printingName(variant){
  if (!variant) return "";
  if (variant.key === "holofoil" || editionFlags(variant.key).raw.includes("holo")) return "Unlimited Holofoil";
  return variant.label || "Unlimited";
}
function scanBanner(card){
  const v = selectedVariant(card);
  if (!card || !card.stampedFirst || !v) return "";
  if (editionFlags(v.key + " " + v.label).first) return "";
  return "The catalog scan shows a 1st Edition stamp. Prices are " + printingName(v) + ".";
}
function marketCaption(card, variant){
  if (settings.currency === "EUR") return "Cardmarket average";
  if (card && card.stampedFirst && variant && !editionFlags(variant.key + " " + variant.label).first) return printingName(variant);
  return "Market (raw NM)";
}

function withAffiliate(url, vendor){
  const extra = (AFFILIATE[vendor] && AFFILIATE[vendor].params) || {};
  const u = new URL(url);
  Object.entries(extra).forEach(([k, v]) => { if (v != null && v !== "") u.searchParams.set(k, String(v)); });
  return u.toString();
}
function buyLinks(card){
  const q = [card.name, card.set, card.number].filter(Boolean).join(" ");
  const v = selectedVariant(card);
  const productId = (v && v.productId) || (card.variants || []).map(x => x.productId).find(Boolean);
  const tcg = productId ? "https://www.tcgplayer.com/product/" + productId : "https://www.tcgplayer.com/search/pokemon/product?productLineName=pokemon&view=grid&q=" + encodeURIComponent(q);
  const ebay = new URL("https://www.ebay.com/sch/i.html");
  ebay.searchParams.set("_nkw", q + " pokemon card");
  ebay.searchParams.set("LH_Sold", "1");
  ebay.searchParams.set("LH_Complete", "1");
  const links = [
    { label:"View on TCGplayer", href:withAffiliate(tcg, "tcgplayer") },
    { label:"eBay sold", href:withAffiliate(ebay.toString(), "ebay") }
  ];
  if (card.cm && card.cm.idProduct) links.push({ label:"Cardmarket", href:withAffiliate("https://www.cardmarket.com/en/Pokemon/Products?idProduct=" + card.cm.idProduct, "cardmarket") });
  return links;
}

function isBusyError(e){
  const name = e && e.name || "";
  const msg = String(e && e.message || e || "");
  if (/HTTP 429/.test(msg) || /^HTTP 5/.test(msg)) return true;
  if (name === "AbortError" || name === "TimeoutError") return true;
  return /Failed to fetch|NetworkError|Load failed|ECONN|timeout/i.test(msg);
}
function busyBlock(){ return catalogBusy || Date.now() < busyUntil; }
function touchBusy(){
  catalogBusy = true;
  busyUntil = Date.now() + 10000;
}
function noteBusy(){
  touchBusy();
  busyStrike = Math.min(6, busyStrike + 1);
}
function busyDelay(){ return Math.min(8000, 400 * (2 ** Math.min(busyStrike, 5))); }
function abortError(signal){
  if (signal && signal.reason) return signal.reason;
  return new DOMException("The operation was aborted.", "AbortError");
}
function whenAborted(signal){
  if (!signal) return new Promise(() => {});
  if (signal.aborted) return Promise.reject(abortError(signal));
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(abortError(signal)), { once:true });
  });
}
function combineSignals(timeoutMs, ctrl){
  const timeout = AbortSignal.timeout(timeoutMs);
  if (!ctrl) return timeout;
  if (typeof AbortSignal.any === "function") return AbortSignal.any([timeout, ctrl.signal]);
  const merged = new AbortController();
  const link = sig => {
    if (sig.aborted) { if (!merged.signal.aborted) merged.abort(sig.reason); return; }
    sig.addEventListener("abort", () => { if (!merged.signal.aborted) merged.abort(sig.reason); }, { once:true });
  };
  link(timeout);
  link(ctrl.signal);
  return merged.signal;
}
function noteHuntProgress(){
  huntProgressAt = Date.now();
  if (!streamDone) armHuntWatch(generation);
}
function abortStaleHuntFetches(){
  const now = Date.now();
  huntInflight.forEach(job => {
    if (now - job.started >= HUNT_FETCH_MS) job.ctrl.abort();
  });
}
async function readJson(res, signal){
  const body = res.json();
  if (!signal) return body;
  return Promise.race([body, whenAborted(signal)]);
}
async function getJson(url, opts){
  const hunt = !!(opts && opts.hunt);
  pullSerial++;
  const warmMap = window.__bhWarm;
  if (warmMap && Object.prototype.hasOwnProperty.call(warmMap, url)) {
    const warm = warmMap[url];
    delete warmMap[url];
    try {
      const body = await warm;
      catalogBusy = false;
      busyStrike = 0;
      if (Array.isArray(body)) {
        try { Object.defineProperty(body, "bhWarm", { value:true }); } catch (e) {}
      }
      return body;
    } catch (e) {}
  }
  let last;
  const startedGen = generation;
  for (let attempt = 0; attempt < 3; attempt++) {
    const ctrl = hunt ? new AbortController() : null;
    const huntId = ctrl ? ++huntFetchSeq : 0;
    if (ctrl) huntInflight.set(huntId, { started:Date.now(), ctrl });
    const signal = combineSignals(hunt ? HUNT_FETCH_MS : 12000, ctrl);
    let finished = false;
    const finish = () => {
      if (finished || !huntId) return;
      finished = true;
      huntInflight.delete(huntId);
      if (startedGen === generation) noteHuntProgress();
    };
    if (signal.aborted) { finish(); throw abortError(signal); }
    try {
      const init = { signal };
      if (opts && opts.priority) init.priority = opts.priority;
      const res = await fetch(url, init);
      if (res.status === 429 || res.status >= 500) {
        last = new Error("HTTP " + res.status);
        touchBusy();
        finish();
        await Promise.race([new Promise(r => setTimeout(r, 280 * (attempt + 1))), whenAborted(signal)]);
        continue;
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      catalogBusy = false;
      busyStrike = 0;
      const body = await readJson(res, signal);
      finish();
      return body;
    } catch (e) {
      last = e;
      finish();
      if (signal.aborted) throw e;
      const http = String(e && e.message || "");
      const retry = http.startsWith("HTTP ") ? /^HTTP (429|5)/.test(http) : true;
      if (isBusyError(e)) touchBusy();
      if (attempt === 2 || !retry) break;
      await new Promise(r => setTimeout(r, 280 * (attempt + 1)));
    }
  }
  if (isBusyError(last)) touchBusy();
  throw last;
}
function usdVariants(tp){
  if (!tp || typeof tp !== "object") return [];
  const out = [];
  for (const [key, val] of Object.entries(tp)) {
    if (!val || typeof val !== "object" || key === "unit" || key === "updated") continue;
    const market = pos(val.marketPrice), mid = pos(val.midPrice), low = pos(val.lowPrice), high = pos(val.highPrice);
    if (market == null && mid == null && low == null && high == null) continue;
    out.push({ key, label:variantLabel(key), low, mid, high, market, productId:val.productId || null });
  }
  return out;
}
/* TCGdex sometimes leaves pricing.tcgplayer empty and stores the same table
   on a printing. Hisuian Zoroark (swsh11-076) is that shape: the card record
   has no top-level market, and the holofoil market lives under
   variants_detailed. A card with no market on either level still has no USD price. */
function dexUsdVariants(card){
  const top = usdVariants(card && card.pricing && card.pricing.tcgplayer);
  if (top.length) return top;
  const out = [];
  const seen = new Set();
  const rows = card && Array.isArray(card.variants_detailed) ? card.variants_detailed : [];
  rows.forEach(row => {
    usdVariants(row && row.pricing && row.pricing.tcgplayer).forEach(variant => {
      if (!variant || seen.has(variant.key)) return;
      seen.add(variant.key);
      out.push(variant);
    });
  });
  return out;
}
function avgPoints(a, b, c){
  return [["30-day avg", pos(a)], ["7-day avg", pos(b)], ["1-day avg", pos(c)]].filter(([, v]) => v != null).map(([label, value]) => ({ label, value }));
}
function normalizeDex(c){
  const cm = (c.pricing && c.pricing.cardmarket) || {};
  const printings = [];
  const seenP = new Set();
  for (const v of c.variants_detailed || []) {
    const pcm = v.pricing && v.pricing.cardmarket;
    if (!pcm) continue;
    const label = [v.type, v.subtype].filter(Boolean).join(" ") || "printing";
    const sig = label + "|" + pcm.avg;
    if (seenP.has(sig)) continue;
    seenP.add(sig);
    const pts = avgPoints(pcm.avg30, pcm.avg7, pcm.avg1);
    if (!pts.length && pos(pcm.avg) == null && pos(pcm.trend) == null) continue;
    printings.push({ label, avg:pos(pcm.avg), low:pos(pcm.low), trend:pos(pcm.trend), points:pts, updated:pcm.updated || "" });
  }
  const dexPrint = c.variants && typeof c.variants === "object" ? c.variants : {};
  const holo = dexPrint.holo === true || (Array.isArray(c.variants_detailed) && c.variants_detailed.some(v => String(v && v.type || "").toLowerCase() === "holo"));
  return {
    source:"tcgdex", id:c.id, name:c.name, holo,
    img:c.image ? safeImg(c.image + "/high.webp") : "", thumb:c.image ? safeImg(c.image + "/low.webp") : "",
    set:(c.set && c.set.name) || "", setId:(c.set && c.set.id) || "", number:c.localId || "",
    rarity:c.rarity || "—", artist:c.illustrator || "", hp:pos(Number(c.hp)) || (Number(c.hp) > 0 ? Number(c.hp) : null),
    category:c.category || "", types:c.types || [], flavor:c.description || "", legal:c.legal || null,
    variants:dexUsdVariants(c),
    stampedFirst:(c.variants_detailed || []).some(v => Array.isArray(v.stamp) && v.stamp.some(s => String(s).toLowerCase().includes("1st"))),
    cm:{ avg:pos(cm.avg), low:pos(cm.low), trend:pos(cm.trend), idProduct:cm.idProduct || null, points:avgPoints(cm.avg30, cm.avg7, cm.avg1) },
    printings
  };
}
function normalizePtcg(c){
  const prices = (c.tcgplayer && c.tcgplayer.prices) || {};
  const cm = (c.cardmarket && c.cardmarket.prices) || {};
  const variants = [];
  for (const [key, val] of Object.entries(prices)) {
    if (!val || typeof val !== "object") continue;
    const market = pos(val.market), mid = pos(val.mid), low = pos(val.low), high = pos(val.high);
    if (market == null && mid == null && low == null && high == null) continue;
    variants.push({ key, label:variantLabel(key), low, mid, high, market, productId:null });
  }
  const holo = /holo|illustration|hyper|secret|shiny|radiant|amazing/i.test(c.rarity || "") || Object.keys(prices).some(k => /holo/i.test(k) && !/reverse/i.test(k));
  return {
    source:"pokemontcg.io", id:c.id, name:c.name, holo,
    img:safeImg(c.images && c.images.large), thumb:safeImg(c.images && c.images.small),
    set:(c.set && c.set.name) || "", setId:(c.set && c.set.id) || "", number:c.number || "",
    rarity:c.rarity || "—", artist:c.artist || "", category:c.supertype || "", types:c.types || [],
    hp:c.hp == null || c.hp === "" ? null : pos(Number(c.hp)),
    flavor:c.flavorText || "", legal:c.legalities ? { standard:c.legalities.standard === "Legal", expanded:c.legalities.expanded === "Legal" } : null,
    variants, stampedFirst:false,
    cm:{ avg:pos(cm.averageSellPrice), low:pos(cm.lowPrice), trend:pos(cm.trendPrice), idProduct:null, points:avgPoints(cm.avg30, cm.avg7, cm.avg1) },
    printings:[
      { label:"Holofoil", avg:pos(cm.averageSellPrice), low:pos(cm.lowPrice), trend:pos(cm.trendPrice), points:avgPoints(cm.avg30, cm.avg7, cm.avg1), updated:(c.cardmarket && c.cardmarket.updatedAt) || "" },
      { label:"Reverse Holofoil", avg:pos(cm.reverseHoloSell), low:pos(cm.reverseHoloLow), trend:pos(cm.reverseHoloTrend), points:avgPoints(cm.reverseHoloAvg30, cm.reverseHoloAvg7, cm.reverseHoloAvg1), updated:(c.cardmarket && c.cardmarket.updatedAt) || "" }
    ].filter(p => p.avg || p.points.length)
  };
}
async function hydrate(brief, opts){
  if (cardCache.has(brief.id)) return cardCache.get(brief.id);
  let card;
  try { card = normalizeDex(await getJson(TCGDEX + "/cards/" + encodeURIComponent(brief.id), opts)); }
  catch (e) {
    if (isBusyError(e)) throw e;
    const raw = await getJson("https://api.pokemontcg.io/v2/cards/" + encodeURIComponent(brief.id), opts);
    card = normalizePtcg(raw.data || raw);
  }
  if (!card.img && brief.image) {
    card.img = safeImg(brief.image + "/high.webp");
    card.thumb = safeImg(brief.image + "/low.webp");
  }
  if (!card.setId) card.setId = String(brief.id).split("-")[0];
  card.digital = isDigital(card);
  cardCache.set(brief.id, card);
  rememberIllustrator(card);
  return card;
}
function loadMeta(){
  if (meta.ready) return Promise.resolve();
  if (metaPromise) return metaPromise;
  metaPromise = (async () => {
    const [sets, types, rarities] = await Promise.all([
      getJson(TCGDEX + "/sets", { priority:"low" }), getJson(TCGDEX + "/types", { priority:"low" }), getJson(TCGDEX + "/rarities", { priority:"low" })
    ]);
    const byId = new Map();
    (sets || []).forEach(s => { if (s && s.id && !isPocketId(s.id)) byId.set(s.id, s); });
    MUST_SETS.forEach(s => { if (!byId.has(s.id)) byId.set(s.id, s); });
    meta.sets = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
    meta.types = (types || []).filter(t => typeof t === "string");
    meta.rarities = (rarities || []).filter(r => !POCKET_RARITIES.has(r)).sort((a, b) => a.localeCompare(b));
    meta.complete = true;
    meta.ready = true;
  })().catch(() => {
    meta.sets = MUST_SETS.slice();
    meta.types = CARD_TYPES.slice();
    meta.rarities = [];
    meta.ready = true;
  });
  return metaPromise;
}
function binderBusy(){
  const showcase = document.getElementById("showcase");
  const book = document.querySelector(".book");
  return pricePointer > 0 || !!document.querySelector(".leaf.hot") || !!(book && book.dataset.curling) || !!(showcase && !showcase.hidden);
}
function applyScrydex(){
  if (scrydex.ready && !browseBuildStarted && !window.__bhFreezeBrowse) {
    browseBuildStarted = true;
    buildBrowseFromCache();
  }
  const busy = binderBusy();
  paintDeckDrops();
  if (!busy && profilePinned && profileCard && !profileEl.hidden) {
    renderProfile(cardCache.get(profileCard.id) || profileCard);
    queuePrice(profileCard.id);
  } else if (!profilePinned) { summaryId = ""; paintDeckSummary(currentTop()); }
  if (busy) { setTimeout(applyScrydex, 160); return; }
  if (tab === "binders") renderBinders();
  else paintRail();
  paintSecondLookBadge();
  refreshSetProgress();
  if (tab === "value" && window.BinderValueUI) window.BinderValueUI.refresh();
  if (tab === "dex" && window.BinderDexUI) window.BinderDexUI.refresh();
  if (tab === "rips" && window.BinderRipsUI) window.BinderRipsUI.refresh();
  if (window.BinderWelcomeBackUI && typeof BinderWelcomeBackUI.run === "function") {
    try { BinderWelcomeBackUI.run(); } catch (e) {}
  }
  ensureTargets().then(() => { if (scrydex.ready) paintDealsBadge(); }).catch(() => {});
}
/* The price cache is about 26MB. Parsing it on the page thread freezes swipes,
   and downloading it with the first card blows the load. A worker parses it
   and hands cards over in small batches after the top card is on screen. */
function loadScrydex(){
  if (scrydexPromise) return scrydexPromise;
  const finishEmpty = () => { scrydex = { ready:true, cards:{} }; applyScrydex(); };
  scrydexPromise = new Promise(resolve => {
    const finish = () => { scrydex.ready = true; applyScrydex(); resolve(); };
    const fail = () => { finishEmpty(); resolve(); };
    const absorb = (cards) => {
      scrydex = { ready:false, cards:{} };
      const ids = Object.keys(cards || {});
      let i = 0;
      const step = () => {
        const end = Math.min(ids.length, i + 24);
        for (; i < end; i++) scrydex.cards[ids[i]] = cards[ids[i]];
        if (i < ids.length) { setTimeout(step, 0); return; }
        finish();
      };
      step();
    };
    let worker = null;
    try {
      const src = [
        "self.onmessage = async (event) => {",
        "  try {",
        "    const res = await fetch(event.data, { cache: 'no-cache' });",
        "    if (!res.ok) throw new Error('status');",
        "    const data = await res.json();",
        "    const cards = (data && data.cards) || {};",
        "    const ids = Object.keys(cards);",
        "    const size = 2;",
        "    for (let i = 0; i < ids.length; i += size) {",
        "      const batch = {};",
        "      const slice = ids.slice(i, i + size);",
        "      for (let j = 0; j < slice.length; j++) batch[slice[j]] = cards[slice[j]];",
        "      self.postMessage({ batch: batch, last: i + size >= ids.length });",
        "    }",
        "    if (!ids.length) self.postMessage({ batch: {}, last: true });",
        "  } catch (e) { self.postMessage({ error: true }); }",
        "};"
      ].join("\n");
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
    } catch (e) { worker = null; }
    if (!worker) {
      fetch("data/scrydex.json", { cache:"no-cache" }).then(r => r.ok ? r.json() : null).then(j => {
        absorb((j && j.cards) || {});
      }).catch(fail);
      return;
    }
    scrydex = { ready:false, cards:{} };
    const queue = [];
    let pumping = false;
    const pumpQueue = () => {
      pumping = false;
      if (pricePointer > 0) {
        pumping = true;
        setTimeout(pumpQueue, 40);
        return;
      }
      const start = performance.now();
      while (queue.length && performance.now() - start < 8) {
        const msg = queue.shift();
        if (!msg) continue;
        if (msg.error) { try { worker.terminate(); } catch (e) {} fail(); return; }
        const batch = msg.batch || {};
        const ids = Object.keys(batch);
        for (let i = 0; i < ids.length; i++) scrydex.cards[ids[i]] = batch[ids[i]];
        if (msg.last) { try { worker.terminate(); } catch (e) {} finish(); return; }
      }
      if (!queue.length) return;
      pumping = true;
      if (window.requestIdleCallback) requestIdleCallback(pumpQueue, { timeout: 60 });
      else setTimeout(pumpQueue, 16);
    };
    worker.onmessage = (event) => {
      queue.push(event.data || {});
      if (pumping) return;
      pumping = true;
      if (window.requestIdleCallback) requestIdleCallback(pumpQueue, { timeout: 60 });
      else setTimeout(pumpQueue, 16);
    };
    worker.onerror = () => { try { worker.terminate(); } catch (e) {} fail(); };
    worker.postMessage(new URL("data/scrydex.json", location.href).href);
  });
  return scrydexPromise;
}
function scheduleScrydex(){
  if (scrydexPromise) return scrydexPromise;
  if (filters.graded) return loadScrydex();
  let armed = false;
  let timer = 0;
  let waitId = 0;
  const notBefore = Date.now() + 4500;
  const start = () => {
    if (armed) return;
    if (Date.now() < notBefore) return;
    armed = true;
    clearInterval(timer);
    clearTimeout(waitId);
    loadScrydex();
  };
  const sharpReady = () => {
    const img = deck && deck.querySelector(".card:last-child img");
    if (!img) return false;
    const src = img.currentSrc || img.src || "";
    if (!/\/high\.(webp|png)(\?|$)/.test(src) && !/images\.pokemontcg\.io\//.test(src)) return false;
    return img.complete && img.naturalWidth > 40;
  };
  timer = setInterval(() => { if (sharpReady()) start(); }, 150);
  waitId = setTimeout(start, 7000);
  return null;
}
const DEMAND_KEY = "bh.priceDemand.v1";
const priceAsked = new Set();
function priceProxyUrl(){
  const meta = document.querySelector('meta[name="binderhunt-price-proxy"]');
  return meta && meta.content ? meta.content.trim() : "";
}
function readDemand(){
  try {
    const parsed = JSON.parse(localStorage.getItem(DEMAND_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (e) { return {}; }
}
function noteDemand(id){
  if (!id) return;
  const all = readDemand();
  const row = all[id] && typeof all[id] === "object" ? all[id] : { n:0 };
  row.n = (Number(row.n) || 0) + 1;
  row.t = Date.now();
  all[id] = row;
  const ids = Object.keys(all);
  if (ids.length > 400) {
    ids.sort((a, b) => (all[a].n - all[b].n) || ((all[a].t || 0) - (all[b].t || 0)));
    ids.slice(0, ids.length - 400).forEach(key => { delete all[key]; });
  }
  try { localStorage.setItem(DEMAND_KEY, JSON.stringify(all)); } catch (e) {}
}
function needsPriceFetch(id){
  if (!id || !scrydex.ready) return false;
  if (!Object.prototype.hasOwnProperty.call(scrydex.cards, id)) return true;
  const rec = scrydex.cards[id];
  if (!rec || rec.missing) return true;
  return !(Array.isArray(rec.graded) && rec.graded.length) && !(Array.isArray(rec.history) && rec.history.length);
}
function queuePrice(id){
  const url = priceProxyUrl();
  if (!url || !needsPriceFetch(id) || priceAsked.has(id)) return;
  priceAsked.add(id);
  fetch(url.replace(/\/$/, "") + "/demand?id=" + encodeURIComponent(id), {
    method:"POST",
    headers:{ "content-type":"application/json" },
    body:JSON.stringify({ id })
  }).catch(() => {});
}
function scryRecord(card){
  if (!card || !scrydex.ready) return undefined;
  return Object.prototype.hasOwnProperty.call(scrydex.cards, card.id) ? scrydex.cards[card.id] : null;
}

function filtersActive(){
  return !!(filters.gem || filters.set || filters.type || filters.artist || (filters.names || []).length || filters.rarities.length || filters.era || filters.graded || filters.min != null || filters.max != null || filters.pricePreset);
}
function raritiesForSet(id){
  const list = HUNT_RARITIES.slice();
  if (VINTAGE_SET.test(id || "")) list.push("Rare");
  return list;
}
function gemTypeOk(card){
  const gemCard = !!(card && (card.gemHint || card.gemReady));
  if (gemCard && window.BinderGems && typeof BinderGems.typeMatches === "function") return BinderGems.typeMatches(card, filters.type);
  return (card && card.types || []).includes(filters.type);
}
function keep(card){
  if (!card || isDigital(card) || !knownArt(card).length) return false;
  if (discoveryBinder() && savedIds().has(card.id)) return false;
  const surprise = !!(card.spice && !discoveryBinder());
  if (!surprise) {
    if (filters.set && card.setId !== filters.set) return false;
    if ((filters.names || []).length && !nameHit(card)) return false;
    if (filters.type && !gemTypeOk(card)) return false;
  }
  if (filters.artist && !artistOk(card)) return false;
  if (filters.era && !eraMatches(card.setId, filters.era)) return false;
  if (filters.rarities.length && !filters.rarities.includes(card.rarity)) return false;
  if (!priceOk(usdOf(card))) return false;
  if (filters.graded) {
    const rec = scrydex.cards[card.id];
    if (!rec || rec.missing || !(rec.graded || []).length) return false;
  }
  const b = discoveryBinder();
  if (b && !matchesTheme(card, themeOf(b))) return false;
  return true;
}
function artistOk(card){
  if (!filters.artist) return true;
  if (window.BinderBrowse) return BinderBrowse.artistAllowed(card && card.artist, filters.artist);
  return false;
}
function enforceTheme(){
  const b = discoveryBinder();
  if (!b) return;
  const patch = themePatch(b);
  if (patch.set) filters.set = patch.set;
  if (patch.type) filters.type = patch.type;
  if (patch.names.length) filters.names = patch.names.slice();
}
async function pullSet(id){
  if (!setLists.has(id)) {
    try {
      await ensureSetList(id, { hunt:true });
    } catch (e) {
      if (isBusyError(e)) throw e;
      if (e && e.setListGaveUp) {
        feedExhausted = true;
        catalogBusy = false;
        busyHold = false;
        busyUntil = 0;
        return 0;
      }
      if (e && e.setListRetry) { setListHoldUntil = e.retryAt || (Date.now() + SET_LIST_RETRY_MS); return 0; }
      return 0;
    }
  }
  const bag = setLists.get(id);
  if (!bag || !Array.isArray(bag.cards)) return 0;
  let fresh = bag.cards.filter(c => c && c.id && c.image && !seen.has(c.id));
  if (discoveryBinder()) {
    const saved = savedIds();
    fresh.forEach(c => { if (saved.has(c.id)) seen.add(c.id); });
    fresh = shuffle(fresh.filter(c => !saved.has(c.id)));
  }
  const take = fresh.slice(0, 8);
  take.forEach(c => { seen.add(c.id); briefs.push({ id:c.id, name:c.name, image:c.image, localId:c.localId }); });
  return take.length;
}
async function pullQuery(){
  if (queryDone) return 0;
  let guard = 0;
  while (guard++ < 6 && !queryDone) {
    const parts = [];
    if (filters.set) parts.push("set=eq:" + encodeURIComponent(filters.set));
    if (filters.type) parts.push("types=eq:" + encodeURIComponent(filters.type));
    if (filters.rarities.length) parts.push("rarity=eq:" + encodeURIComponent(filters.rarities.join("|")));
    parts.push("pagination:page=" + pageNo, "pagination:itemsPerPage=24");
    const list = await getJson(TCGDEX + "/cards?" + parts.join("&"), { hunt:true });
    pageNo += 1;
    if (!Array.isArray(list) || !list.length) { queryDone = true; return 0; }
    if (list.length < 24) queryDone = true;
    let rows = list.filter(c => c && c.id && c.image && !seen.has(c.id) && !isPocketId(String(c.id).split("-")[0]));
    if (filters.era) rows = rows.filter(c => eraMatches(String(c.id).split("-")[0], filters.era));
    if (discoveryBinder()) {
      const saved = savedIds();
      rows.forEach(c => { if (saved.has(c.id)) seen.add(c.id); });
      rows = shuffle(rows.filter(c => !saved.has(c.id)));
    }
    rows.forEach(c => { seen.add(c.id); briefs.push({ id:c.id, name:c.name, image:c.image, localId:c.localId }); });
    if (rows.length) return rows.length;
  }
  return 0;
}
function openingPageUrl(id, page){
  return TCGDEX + "/cards?set=eq:" + encodeURIComponent(id) + "&rarity=eq:" + encodeURIComponent(raritiesForSet(id).join("|")) + "&pagination:page=" + page + "&pagination:itemsPerPage=24";
}
async function takeOpening(id){
  let bag = setPools.get(id);
  if (!bag) { bag = { cards:[], page:1, done:false }; setPools.set(id, bag); }
  const saved = discoveryBinder() ? savedIds() : null;
  let guard = 0;
  while (guard++ < 6) {
    const fresh = bag.cards.filter(c => c && c.id && c.image && !seen.has(c.id) && !isPocketId(String(c.id).split("-")[0]) && !(saved && saved.has(c.id)));
    if (fresh.length) {
      const take = fresh.slice(0, 4);
      take.forEach(c => { seen.add(c.id); briefs.push({ id:c.id, name:c.name, image:c.image, localId:c.localId }); });
      return take.length;
    }
    if (saved) bag.cards.forEach(c => { if (c && saved.has(c.id)) seen.add(c.id); });
    if (bag.done) return 0;
    const list = await getJson(openingPageUrl(id, bag.page), { hunt:true });
    bag.page += 1;
    const ordered = list && list.bhWarm ? list : shuffle(Array.isArray(list) ? list : []);
    const rows = ordered.filter(c => c && c.id && c.image && !isPocketId(String(c.id).split("-")[0]));
    rows.forEach(c => { if (!bag.cards.some(x => x.id === c.id)) bag.cards.push(c); });
    if (!Array.isArray(list) || list.length < 24 || !rows.length) bag.done = true;
  }
  return 0;
}
async function pullOpening(){
  if (openingDone) return 0;
  if (!openingOrder.length) {
    const have = new Set(meta.sets.map(s => s.id));
    const eras = OPENING.map(ids => shuffle(ids.filter(id => !have.size || have.has(id))));
    const max = Math.max(0, ...eras.map(b => b.length));
    const order = [];
    for (let i = 0; i < max; i++) eras.forEach(b => { if (b[i]) order.push(b[i]); });
    const warmUrl = openingPageUrl("sv08", 1);
    openingOrder = window.__bhWarm && window.__bhWarm[warmUrl] && order.includes("sv08") ? ["sv08"].concat(order.filter(id => id !== "sv08")) : order;
  }
  if (!openingOrder.length) { openingDone = true; return 0; }
  let hops = 0;
  while (hops < openingOrder.length) {
    const id = openingOrder[openingCursor % openingOrder.length];
    openingCursor++;
    hops++;
    const took = await takeOpening(id);
    if (took) return took;
  }
  openingDone = openingOrder.every(id => {
    const bag = setPools.get(id);
    return bag && bag.done;
  });
  return 0;
}
async function pullChaseAll(){
  if (chaseDone) return 0;
  let guard = 0;
  while (guard++ < 5 && !chaseDone) {
    const list = await getJson(TCGDEX + "/cards?rarity=eq:" + encodeURIComponent(HUNT_RARITIES.join("|")) + "&pagination:page=" + chasePage + "&pagination:itemsPerPage=24", { hunt:true });
    chasePage += 1;
    if (!Array.isArray(list) || !list.length) { chaseDone = true; return 0; }
    if (list.length < 24) chaseDone = true;
    const saved = discoveryBinder() ? savedIds() : null;
    let n = 0;
    shuffle(list).forEach(c => {
      if (!c || !c.id || !c.image || seen.has(c.id) || isPocketId(String(c.id).split("-")[0])) return;
      if (saved && saved.has(c.id)) { seen.add(c.id); return; }
      seen.add(c.id);
      briefs.push({ id:c.id, name:c.name, image:c.image, localId:c.localId });
      n++;
    });
    if (n) return n;
  }
  return 0;
}
function huntSetIds(){
  if (setWalk) return setWalk;
  setWalk = shuffle(meta.sets.map(s => s.id).filter(id => !imageless.has(id) && (!filters.era || eraMatches(id, filters.era)) && (!filters.set || id === filters.set)));
  return setWalk;
}
async function pullBulk(){
  const ids = huntSetIds();
  const takeN = priceHunt() ? 16 : 10;
  while (bulkCursor < ids.length) {
    const id = ids[bulkCursor];
    if (!bulkBags.has(id)) {
      try {
        const set = await getJson(TCGDEX + "/sets/" + encodeURIComponent(id), { hunt:true });
        const all = set.cards || [];
        if (!all.some(c => c && safeImg(c.image))) imageless.add(id);
        bulkBags.set(id, shuffle(all.filter(c => c && c.id && safeImg(c.image) && !isDigital({ id:c.id }))));
      } catch (e) {
        if (isBusyError(e)) throw e;
        bulkBags.set(id, []);
      }
    }
    let cards = bulkBags.get(id).filter(c => !seen.has(c.id));
    if (discoveryBinder()) {
      const saved = savedIds();
      cards.forEach(c => { if (saved.has(c.id)) seen.add(c.id); });
      cards = cards.filter(c => !saved.has(c.id));
    }
    const take = cards.slice(0, takeN);
    if (!take.length) { bulkCursor++; continue; }
    if (cards.length <= takeN) bulkCursor++;
    take.forEach(c => pushBrief(c));
    return take.length;
  }
  return 0;
}
async function pullGraded(){
  const ids = Object.keys(scrydex.cards).filter(id => {
    const rec = scrydex.cards[id];
    return rec && !rec.missing && (rec.graded || []).length && !seen.has(id) && !isPocketId(id.split("-")[0]);
  });
  const slice = ids.slice(gradedCursor, gradedCursor + 6);
  gradedCursor += slice.length;
  slice.forEach(id => { seen.add(id); briefs.push({ id }); });
  return slice.length;
}
function pushBrief(c, extra){
  const brief = { id:c.id, name:c.name, image:c.image, localId:c.localId };
  if (extra) Object.assign(brief, extra);
  seen.add(c.id);
  briefs.push(brief);
}
async function pullNames(names){
  const pending = names.filter(n => namePages.get(n) !== 0);
  if (!pending.length) return 0;
  const species = pending[nameOrder % pending.length];
  nameOrder++;
  const page = namePages.get(species) || 1;
  let list = [];
  try {
    list = await getJson(TCGDEX + "/cards?name=" + encodeURIComponent("like:" + species) + "&pagination:page=" + page + "&pagination:itemsPerPage=100", { hunt:true });
  } catch (e) {
    if (isBusyError(e)) throw e;
    namePages.set(species, 0);
    return 0;
  }
  if (!Array.isArray(list) || !list.length) { namePages.set(species, 0); return 0; }
  namePages.set(species, list.length < 100 ? 0 : page + 1);
  let n = 0;
  shuffle(list).forEach(c => {
    if (!c || !c.id || !safeImg(c.image) || seen.has(c.id) || isDigital({ id:c.id })) return;
    if (discoveryBinder() && savedIds().has(c.id)) { seen.add(c.id); return; }
    pushBrief(c);
    n++;
  });
  return n;
}
async function pullFavorites(){
  const names = huntFavorites();
  const pending = names.filter(n => favoritePages.get(n) !== 0);
  if (!pending.length) return 0;
  const species = pending[favoriteTurn % pending.length];
  const page = favoritePages.get(species) || 1;
  let list = [];
  try {
    list = await getJson(TCGDEX + "/cards?name=" + encodeURIComponent("like:" + species) + "&pagination:page=" + page + "&pagination:itemsPerPage=100", { hunt:true });
  } catch (e) {
    if (isBusyError(e)) throw e;
    favoritePages.set(species, 0);
    return 0;
  }
  if (!Array.isArray(list) || !list.length) { favoritePages.set(species, 0); return 0; }
  favoritePages.set(species, list.length < 100 ? 0 : page + 1);
  let n = 0;
  shuffle(list).forEach(c => {
    if (!c || !c.id || !safeImg(c.image) || seen.has(c.id) || isDigital({ id:c.id })) return;
    if (discoveryBinder() && savedIds().has(c.id)) { seen.add(c.id); return; }
    pushBrief(c);
    n++;
  });
  return n;
}
async function pullMix(){
  if (mixExhausted) return 0;
  if (!meta.sets.length) { mixExhausted = true; return 0; }
  if (!mixOrder.length) mixOrder = shuffle(meta.sets.map(s => s.id).filter(id => !isPocketId(id) && !imageless.has(id)));
  if (!mixOrder.length) { mixExhausted = true; return 0; }
  let spins = 0;
  while (spins < mixOrder.length) {
    const id = mixOrder[mixCursor % mixOrder.length];
    mixCursor++;
    spins++;
    if (!mixBags.has(id)) {
      try {
        const set = await getJson(TCGDEX + "/sets/" + encodeURIComponent(id), { hunt:true });
        mixBags.set(id, (set.cards || []).filter(c => c && c.id && safeImg(c.image) && !isDigital({ id:c.id })));
      } catch (e) {
        if (isBusyError(e)) throw e;
        mixBags.set(id, []);
      }
    }
    const fresh = shuffle(mixBags.get(id).filter(c => !seen.has(c.id)));
    if (!fresh.length) continue;
    fresh.slice(0, 8).forEach(c => pushBrief(c));
    return Math.min(8, fresh.length);
  }
  mixExhausted = true;
  return 0;
}
async function pullUnscoped(){
  mixTurn++;
  if (mixTurn % 3 === 0) {
    const mixed = await pullMix();
    if (mixed) return mixed;
  }
  const opened = await pullOpening();
  if (opened) return opened;
  if (!openingDone) return 0;
  const chase = await pullChaseAll();
  if (chase) return chase;
  return pullMix();
}
function priceHunt(){
  return filters.min != null || filters.max != null || !!filters.pricePreset;
}
function priceyBand(){
  if (filters.pricePreset === "mid" || filters.pricePreset === "high") return true;
  if (filters.pricePreset === "under10") return false;
  if (filters.min != null && filters.min >= 10) return true;
  if (filters.max != null && filters.max <= 10 && (filters.min == null || filters.min < 10)) return false;
  return priceHunt();
}
function priceLanes(){
  if (laneOrder) return laneOrder;
  const holos = shuffle(["Rare Holo","Holo Rare","Rare Holo LV.X","Rare PRIME","LEGEND","Classic Collection","Shiny rare","Shiny rare VMAX","Holo Rare VMAX","Holo Rare VSTAR"]);
  const ultra = ["Ultra Rare"];
  const high = filters.pricePreset === "high" || (filters.min != null && filters.min >= 50 && (filters.max == null || filters.max >= 50));
  const chase = shuffle(high
    ? ["Secret Rare","Special illustration rare","Hyper rare","Illustration rare","Mega Hyper Rare","Shiny Ultra Rare","Amazing Rare","Radiant Rare"]
    : ["Illustration rare","Special illustration rare","Secret Rare","Ultra Rare","Hyper rare","Shiny Ultra Rare","Amazing Rare","Radiant Rare"]);
  laneOrder = high ? chase.concat(holos, ultra) : chase.concat(holos);
  return laneOrder;
}
function spreadRows(rows){
  const buckets = new Map();
  shuffle(rows).forEach(c => {
    const id = String(c.id).split("-")[0];
    if (!buckets.has(id)) buckets.set(id, []);
    buckets.get(id).push(c);
  });
  const keys = shuffle([...buckets.keys()]);
  const out = [];
  let hop = true;
  while (hop) {
    hop = false;
    keys.forEach(id => {
      const bag = buckets.get(id);
      if (bag.length) { out.push(bag.shift()); hop = true; }
    });
  }
  return out;
}
function ensureLaneStates(){
  const lanes = priceLanes();
  if (!laneStates || laneStates.length !== lanes.length) {
    laneStates = lanes.map(() => {
      const origin = 1 + Math.floor(Math.random() * 6);
      return { page: origin, origin, wrapped: false, done: false };
    });
  }
  return laneStates;
}
function advanceLane(state, list){
  const short = !Array.isArray(list) || list.length < 24;
  if (!short) { state.page++; return; }
  if (!state.wrapped && state.origin > 1) { state.wrapped = true; state.page = 1; return; }
  state.done = true;
}
function laneFits(rarity){
  if (!filters.era) return true;
  const modern = {
    "Special illustration rare":["Scarlet & Violet","Mega Evolution"],
    "Illustration rare":["Scarlet & Violet","Mega Evolution"],
    "Mega Hyper Rare":["Mega Evolution"],
    "Hyper rare":["Scarlet & Violet","Mega Evolution"],
    "Shiny rare VMAX":["Sword & Shield"],
    "Holo Rare VMAX":["Sword & Shield"],
    "Holo Rare VSTAR":["Sword & Shield"],
    "Radiant Rare":["Sword & Shield"],
    "Amazing Rare":["Sword & Shield"],
    "Shiny Ultra Rare":["Sun & Moon","Sword & Shield"],
    "Shiny rare":["Sun & Moon","Sword & Shield"]
  };
  const allowed = modern[rarity];
  if (!allowed) return true;
  const group = ERA_GROUPS.find(g => g.id === filters.era);
  const eras = group ? group.eras : [filters.era];
  return allowed.some(era => eras.includes(era));
}
function acceptBrief(c){
  if (!c || !c.id || !safeImg(c.image) || seen.has(c.id) || isDigital({ id:c.id })) return false;
  if (imageless.has(String(c.id).split("-")[0])) return false;
  if (filters.era && !eraMatches(String(c.id).split("-")[0], filters.era)) return false;
  if (filters.set && String(c.id).split("-")[0] !== filters.set) return false;
  if ((filters.names || []).length && !(filters.names || []).some(n => speciesHit(c.name, n))) return false;
  if (discoveryBinder() && savedIds().has(c.id)) { seen.add(c.id); return false; }
  return true;
}
async function pullTails(){
  const ids = huntSetIds();
  while (tailCursor < ids.length) {
    const id = ids[tailCursor++];
    try {
      const set = await getJson(TCGDEX + "/sets/" + encodeURIComponent(id), { hunt:true });
      const all = set.cards || [];
      if (!all.some(c => c && safeImg(c.image))) { imageless.add(id); continue; }
      const tail = all.filter(acceptBrief).slice(-12);
      if (!tail.length) continue;
      tail.forEach(c => pushBrief(c));
      return tail.length;
    } catch (e) {
      if (isBusyError(e)) throw e;
    }
  }
  tailDone = true;
  feedExhausted = true;
  return 0;
}
async function pullPrice(){
  // The list endpoint hangs on pricing.* filters, so page chase rarities (then set tails) instead.
  // Each pull samples a few lanes so one visit is not twenty cards from a single set.
  const lanes = priceLanes();
  const states = ensureLaneStates();
  const staged = [];
  const stagedSets = new Set();
  let hops = 0;
  let cursor = priceLane;
  while (hops++ < 6 && !feedExhausted && stagedSets.size < 3) {
    let pick = -1;
    for (let n = 0; n < lanes.length; n++) {
      const i = (cursor + n) % lanes.length;
      if (states[i].done || !laneFits(lanes[i])) { states[i].done = states[i].done || !laneFits(lanes[i]); continue; }
      pick = i;
      break;
    }
    if (pick < 0) break;
    cursor = pick + 1;
    const state = states[pick];
    let list;
    try {
      list = await getJson(TCGDEX + "/cards?rarity=eq:" + encodeURIComponent(lanes[pick]) + "&pagination:page=" + state.page + "&pagination:itemsPerPage=24", { hunt:true });
    } catch (e) {
      if (isBusyError(e)) throw e;
      state.done = true;
      continue;
    }
    advanceLane(state, list);
    (Array.isArray(list) ? list : []).filter(acceptBrief).forEach(c => {
      staged.push(c);
      stagedSets.add(String(c.id).split("-")[0]);
    });
  }
  priceLane = cursor;
  if (!staged.length) {
    if (states.every(s => s.done)) return pullTails();
    return 0;
  }
  spreadRows(staged).forEach(c => pushBrief(c));
  return staged.length;
}
function namesExhausted(){
  const names = filters.names || [];
  return names.length > 0 && names.every(n => namePages.get(n) === 0);
}
function setDrained(id){
  if (!setLists.has(id)) return false;
  const bag = setLists.get(id);
  return !(bag.cards || []).some(c => c && c.id && c.image && !seen.has(c.id));
}
function pullPrepared(rows){
  const fresh = [];
  (rows || []).forEach(row => {
    if (!row || !row.id || seen.has(row.id) || isDigital({ id: row.id })) return;
    const card = cardFromBrowse(row);
    if (!card || !keep(card)) return;
    fresh.push({ row, card });
  });
  fresh.slice(0, 8).forEach(item => {
    pushBrief({ id: item.row.id, name: item.row.name, image: item.row.image || item.row.thumb, localId: item.row.number }, { prepared: item.card });
  });
  return Math.min(8, fresh.length);
}
function pullCachedNames(names){
  const B = window.BinderBrowse;
  if (!B || !browseIndex) return 0;
  const rows = [];
  const have = new Set();
  names.forEach(name => {
    B.cardsForSpecies(browseIndex, name).forEach(row => {
      if (!row || have.has(row.id)) return;
      have.add(row.id);
      rows.push(row);
    });
  });
  return pullPrepared(rows);
}
function pullCachedArtist(name){
  const B = window.BinderBrowse;
  if (!B || !browseIndex) return 0;
  const rows = B.cardsForArtist(browseIndex, name).filter(row => {
    if (!row) return false;
    if (filters.set && row.setId !== filters.set) return false;
    if ((filters.names || []).length && !nameHit({ name: row.name })) return false;
    return true;
  });
  return pullPrepared(rows);
}
async function pullMore(){
  holdFeed = false;
  await loadMeta();
  if ((filters.names || []).length) {
    if (!nameCacheDone) {
      if (!browseReady) nameCacheDone = true;
      else {
        const cached = pullCachedNames(filters.names);
        if (cached) return cached;
        nameCacheDone = true;
      }
    }
    const n = await pullNames(filters.names);
    if (!n && namesExhausted()) feedExhausted = true;
    return n;
  }
  if (!(filters.names || []).length && huntFavorites().length) {
    favoriteTurn++;
    if (favoriteTurn % 3 === 0) {
      const mixed = await pullFavorites();
      if (mixed) return mixed;
    }
  }
  if (filters.artist) {
    const n = pullCachedArtist(filters.artist);
    if (!n) feedExhausted = true;
    return n;
  }
  if (filters.graded && !filters.set && !filters.type && !filters.rarities.length) {
    const n = await pullGraded();
    if (n) return n;
  }
  if (filters.set && !priceyBand()) {
    const n = await pullSet(filters.set);
    if (!n && setDrained(filters.set)) feedExhausted = true;
    return n;
  }
  if ((filters.type || filters.rarities.length) && !priceyBand()) {
    const n = await pullQuery();
    if (!n && queryDone) feedExhausted = true;
    return n;
  }
  if (priceyBand() && !feedExhausted) {
    const before = pullSerial;
    const n = await pullPrice();
    if (n) return n;
    if (!feedExhausted && pullSerial !== before) { holdFeed = true; return 0; }
    feedExhausted = true;
  }
  if (filters.era || priceHunt() || filters.graded) {
    const n = await pullBulk();
    if (!n) feedExhausted = true;
    return n;
  }
  return pullUnscoped();
}
function parkThrottled(brief){
  const fails = (fetchFails.get(brief.id) || 0) + 1;
  fetchFails.set(brief.id, fails);
  if (brief.finalTry) return "drop";
  if (fails <= CARD_FETCH_RETRIES) { briefs.push(brief); return "requeue"; }
  if (!deferred.some(d => d.id === brief.id)) deferred.push(brief);
  return "defer";
}
function reclaimDeferred(){
  if (!deferred.length) return false;
  const pending = deferred;
  deferred = [];
  pending.forEach(b => { b.finalTry = true; briefs.push(b); });
  return true;
}
function showSkeleton(){
  if (deck.querySelector(".card")) return;
  if (busyHold && !pile.length) return;
  deck.dataset.status = "loading";
  delete deck.dataset.huntEnd;
  deck.setAttribute("aria-busy", "true");
  deck.setAttribute("aria-label", "Card deck, loading");
  deck.innerHTML = `<div class="skel"></div>`;
  const row = document.getElementById("deckCaption");
  if (row) row.hidden = true;
  paintDeckSummary(null);
}
function paintGemChrome(){
  const lead = document.getElementById("gemLead");
  if (lead) {
    lead.hidden = !filters.gem;
    lead.textContent = gemNote || (window.BinderGems && BinderGems.EXPLAIN) || "Hand-picked eras and rarities that fly under the radar.";
  }
}
function noteGemLap(){
  gemNote = (window.BinderGems && BinderGems.WRAP_MESSAGE) || "That's the pocket. These gems are shuffled back in.";
  announce(gemNote);
  clearTimeout(gemNoteTimer);
  gemNoteTimer = setTimeout(() => {
    gemNote = "";
    paintCount();
  }, 4200);
  paintCount();
}
function gemsForHunt(){
  const G = window.BinderGems;
  const heat = G ? G.saveHeat(logState && logState.events) : {};
  const limit = G ? G.GEM_HEAT : 3;
  return (gemCatalog || []).filter(card => {
    if (!card || !card.id) return false;
    if ((heat[card.id] || 0) >= limit) return false;
    try { return keep(card); } catch (e) { return false; }
  });
}
async function loadGemCatalog(){
  if (gemCatalog) return gemCatalog;
  if (gemCatalogPromise) return gemCatalogPromise;
  const G = window.BinderGems;
  if (!G) {
    gemCatalog = [];
    return gemCatalog;
  }
  gemCatalogPromise = (async () => {
    const fxFile = await fetch("data/fx.json", { cache:"no-cache" }).then(res => res.ok ? res.json() : null).catch(() => null);
    gemFx = fxFile && Number(fxFile.eurUsd);
    const seedText = await fetch("data/scrydex-seed.txt", { cache:"no-cache" }).then(res => res.ok ? res.text() : "").catch(() => "");
    let dailyPool = [];
    try {
      const daily = await fetch("data/daily.json", { cache:"no-cache" }).then(res => res.ok ? res.json() : null);
      if (daily && Array.isArray(daily.pool)) dailyPool = daily.pool;
    } catch (e) {}
    const names = {};
    dailyPool.forEach(card => { if (card && card.setId && card.set) names[card.setId] = card.set; });
    await loadMeta();
    (meta.sets || []).forEach(set => { if (set && set.id && set.name) names[set.id] = set.name; });
    gemCatalog = G.buildCatalog({
      seedText: seedText,
      dailyPool: dailyPool,
      names: names,
      fx: gemFx,
      heat: G.saveHeat(logState && logState.events),
      opening: OPENING.reduce((all, row) => all.concat(row), [])
    });
    gemCatalog.forEach(card => {
      if (card && !card.set) card.set = setName(card.setId) || "";
    });
    return gemCatalog;
  })().catch(() => {
    gemCatalog = [];
    return gemCatalog;
  });
  return gemCatalogPromise;
}
async function pumpGems(my){
  if (loading || my !== generation) return;
  const epoch = ++pumpEpoch;
  loading = true;
  pumpError = "";
  try {
    await loadGemCatalog();
    if (my !== generation || epoch !== pumpEpoch) return;
    const G = window.BinderGems;
    if (!G) throw new Error("gems");
    if (!gemCycle) {
      const cards = G.dealGems(gemsForHunt());
      gemCycle = { cards: cards, cursor: 0, lap: 0 };
    }
    const holding = new Set(pile.map(card => card && card.id).filter(Boolean));
    const pull = G.takeGemCycle(gemCycle, Math.max(0, 5 - pile.length), holding);
    if (pull.wrapped) noteGemLap();
    pull.cards.forEach(card => {
      if (!card || pile.some(item => item.id === card.id)) return;
      pile.push(card);
      matched++;
      lastFound = Date.now();
    });
    if (!gemCycle.cards.length) streamDone = true;
    else streamDone = false;
  } catch (e) {
    if (my !== generation || epoch !== pumpEpoch) return;
    pumpError = "Gemfinder couldn't read the saved card list.";
    paused = true;
  } finally {
    if (my === generation && epoch === pumpEpoch) loading = false;
  }
  if (my !== generation || epoch !== pumpEpoch) return;
  renderDeck();
  paintCount();
}
function moverCardsLeft(){
  let n = moverQueue.length;
  pile.forEach(card => { if (card && card.mover) n++; });
  return n;
}
function takeMoverCards(){
  while (moverQueue.length && pile.length < 5) {
    const card = moverQueue.shift();
    if (!card || !card.id || isDigital(card) || !knownArt(card).length) continue;
    if (pile.some(item => item && item.id === card.id)) continue;
    card.mover = true;
    pile.push(card);
    matched++;
    lastFound = Date.now();
    try { rememberRecent(card); } catch (e) {}
  }
}
function paintCount(){
  const el = document.getElementById("matchCount");
  if (!el) return;
  if (moverHunt) {
    const left = moverCardsLeft();
    if (left > 0) {
      el.textContent = "Market movers · " + left + (left === 1 ? " card" : " cards") + ", then the usual hunt";
      paintFilterSummary();
      return;
    }
    moverHunt = false;
    paintContext();
  }
  paintGemChrome();
  if (filters.gem) {
    const pocket = gemCycle && gemCycle.cards ? gemCycle.cards.length : (gemCatalog ? gemsForHunt().length : 0);
    let text = pocket ? ("Gemfinder · " + pocket + (pocket === 1 ? " card" : " cards")) : (loading ? "Gemfinder · looking…" : "Gemfinder");
    if (gemNote) text = gemNote;
    else if (filters.set) text = setWishLine(filters.set) + " · " + text;
    el.textContent = text;
    paintFilterSummary();
    return;
  }
  let text = streamDone ? (matched + (matched === 1 ? " card" : " cards")) : (matched ? matched + (matched === 1 ? " card" : " cards") + " found so far" : "Looking…");
  if (filters.set) text = setWishLine(filters.set) + " · " + text;
  el.textContent = text;
  paintFilterSummary();
}
function clearHuntWatch(){
  clearTimeout(huntWatch);
  huntWatch = 0;
}
function requeueHuntBatch(){
  const batch = huntBatch || [];
  huntBatch = [];
  batch.forEach(b => {
    if (!b || !b.id) return;
    if (!briefs.some(x => x.id === b.id) && !deferred.some(x => x.id === b.id)) briefs.unshift(b);
  });
}
function youngHuntFetch(){
  const now = Date.now();
  for (const job of huntInflight.values()) {
    if (now - job.started < HUNT_FETCH_MS) return true;
  }
  return false;
}
function armHuntWatch(my){
  clearHuntWatch();
  const elapsed = Date.now() - huntProgressAt;
  const wait = Math.max(250, HUNT_SILENT_MS - elapsed);
  huntWatch = setTimeout(() => huntWatchdog(my), wait);
}
function huntWatchdog(my){
  huntWatch = 0;
  if (my !== generation) return;
  const haveCard = pile.length || !!deck.querySelector(".card");
  if (haveCard || streamDone || paused) {
    if (!streamDone) armHuntWatch(my);
    return;
  }
  const quiet = Date.now() - huntProgressAt;
  if (quiet < HUNT_SILENT_MS || youngHuntFetch()) {
    armHuntWatch(my);
    return;
  }
  abortStaleHuntFetches();
  if (!busyHold) noteBusy();
  busyHold = true;
  if (deck.dataset.status !== "busy") renderDeck();
  armHuntWatch(my);
}
function pumpStale(epoch, my){
  if (epoch === pumpEpoch && my === generation) return false;
  if (my === generation) requeueHuntBatch();
  return true;
}
async function pump(my){
  if (loading || my !== generation) return;
  if (moverQueue.length && pile.length < 5) {
    takeMoverCards();
    if (pile.length) {
      renderDeck();
      paintCount();
    }
  }
  if (moverQueue.length && pile.length >= 5) return;
  if (filters.gem) return pumpGems(my);
  if (navigator.onLine === false) {
    loading = true;
    serveOfflineDeck();
    loading = false;
    renderDeck();
    paintCount();
    syncOfflineNote();
    return;
  }
  const epoch = ++pumpEpoch;
  huntPumps++;
  loading = true;
  pumpError = "";
  const serialAtStart = pullSerial;
  const pileAtStart = pile.length;
  try {
    let steps = 0;
    const capped = filtersActive() || !!discoveryBinder();
    const priced = priceHunt();
    const ceiling = !capped ? Infinity : ((filters.names || []).length ? 800 : (priced ? Infinity : 80));
    while (pile.length < 5 && my === generation && epoch === pumpEpoch && steps < 8 && effort < ceiling) {
      if (!pile.length && matched === 0 && !briefs.length && !busyBlock() && lastFound && Date.now() - lastFound >= 10000) {
        if (reclaimDeferred()) { steps++; continue; }
        streamDone = true; break;
      }
      if (briefs.length < 4) {
        const mark = pullSerial;
        const added = await pullMore();
        if (pumpStale(epoch, my)) return;
        const requested = pullSerial !== mark;
        if (!added && !briefs.length) {
          const broad = !filters.set && !(filters.names || []).length && !filters.artist && !filters.type && !filters.rarities.length && !filters.era && !priceHunt() && !filters.graded;
          const broadOpen = broad && (!openingDone || !chaseDone || !mixExhausted);
          if (setListHoldUntil > Date.now()) break;
          if (broadOpen && requested) { steps++; continue; }
          if (holdFeed) break;
          if (!feedExhausted && requested) { steps++; continue; }
          if (reclaimDeferred()) { steps++; continue; }
          streamDone = true; break;
        }
      }
      const batch = briefs.splice(0, 4);
      if (!batch.length) {
        if (setListHoldUntil > Date.now()) break;
        if (reclaimDeferred()) { steps++; continue; }
        streamDone = true; break;
      }
      steps++;
      huntBatch = batch;
      const placed = new Set();
      const outcomes = await Promise.all(batch.map(async b => {
        try {
          if (b && b.prepared) return { brief: b, card: keep(b.prepared) ? b.prepared : null };
          const card = await hydrate(b, { hunt:true });
          if (pumpStale(epoch, my)) return { brief:b, stale:true };
          fetchFails.delete(b.id);
          const earlyNode = window.__bhEarlyArt;
          const earlyId = earlyNode && earlyNode.isConnected ? earlyNode.getAttribute("data-card-id") : "";
          const earlyStillOut = !!(earlyId && b.id !== earlyId && !placed.has(earlyId) && batch.some(item => item && item.id === earlyId));
          if (card && !pile.length && !placed.size && !(b && b.spice) && keep(card) && !earlyStillOut) {
            placed.add(card.id);
            pile.push(card);
            matched++;
            rememberRecent(card);
            lastFound = Date.now();
            armHuntWatch(my);
            renderDeck();
          }
          return { brief:b, card };
        } catch (err) {
          if (pumpStale(epoch, my)) return { brief:b, stale:true };
          if (isBusyError(err)) return { brief:b, throttled:true, card:null };
          return { brief:b, card:null };
        }
      }));
      if (pumpStale(epoch, my)) return;
      huntBatch = [];
      let throttled = false;
      outcomes.forEach(o => {
        if (o.stale) return;
        if (o.throttled) { throttled = true; parkThrottled(o.brief); return; }
        effort++;
        const card = o.card;
        if (!card || placed.has(card.id)) return;
        const surprise = !!(o.brief && o.brief.spice);
        if (surprise) card.spice = true;
        if (!keep(card)) return;
        if (!surprise) card.spice = false;
        pile.push(card);
        matched++;
        rememberRecent(card);
        lastFound = Date.now();
        armHuntWatch(my);
      });
      renderDeck();
      paintCount();
      if (throttled) { noteBusy(); break; }
    }
  } catch (e) {
    if (pumpStale(epoch, my)) return;
    if (isBusyError(e)) noteBusy();
    else if (navigator.onLine === false) serveOfflineDeck();
    else { pumpError = "The card catalog didn't respond. Check your connection and try again."; paused = true; }
  } finally {
    if (!pumpStale(epoch, my)) loading = false;
  }
  if (pumpStale(epoch, my)) return;
  const capped = filtersActive() || !!discoveryBinder();
  const priced = priceHunt();
  const ceiling = (filters.names || []).length ? 800 : 80;
  const quiet = lastFound && Date.now() - lastFound >= 10000;
  if (!streamDone && !busyBlock() && !pile.length && !briefs.length && matched === 0 && quiet) {
    if (!reclaimDeferred()) streamDone = true;
  } else if (!streamDone && !busyBlock() && !briefs.length && !priced && capped && effort >= ceiling && matched === 0) {
    if (!reclaimDeferred()) streamDone = true;
  } else if (!streamDone && !busyBlock() && !briefs.length && !priced && capped && effort >= ceiling && pile.length < 3 && matched > 0) {
    if (!reclaimDeferred()) paused = true;
  }
  if (!streamDone && !paused && !holdFeed && !briefs.length && pile.length < 4 && pile.length === pileAtStart && pullSerial === serialAtStart && !(setListHoldUntil > Date.now())) {
    if (!reclaimDeferred()) streamDone = true;
  }
  renderDeck();
  paintCount();
  if (setListHoldUntil > Date.now() && !streamDone && my === generation) {
    const wait = Math.max(40, setListHoldUntil - Date.now() + 30);
    setTimeout(() => { if (my === generation) { setListHoldUntil = 0; pump(my); } }, wait);
    return;
  }
  if (catalogBusy && !streamDone && my === generation) { setTimeout(() => { if (my === generation) pump(my); }, busyDelay()); return; }
  if (streamDone && busyBlock()) {
    clearTimeout(busyRenderTimer);
    const wait = Math.max(40, busyUntil - Date.now() + 30);
    busyRenderTimer = setTimeout(() => { if (my === generation) { renderDeck(); paintCount(); } }, wait);
  }
  if (!paused && !streamDone && pile.length < 4 && (holdFeed || briefs.length || priced || effort < ceiling || !capped)) setTimeout(() => pump(my), 30);
}
let keepOpeningArt = true;
function restart(opts){
  if (!(opts && opts.keepMovers)) {
    moverQueue = [];
    moverHunt = false;
  }
  spice = !!(opts && opts.keepSpice);
  generation++;
  enforceTheme();
  if (!(opts && opts.skipFilterWrite)) saveFilters();
  pile = []; briefs = []; seen = new Set(); matched = 0; pageNo = 1; queryDone = false;
  openingOrder = []; openingCursor = 0; openingDone = false; chasePage = 1; chaseDone = false; bulkCursor = 0; gradedCursor = 0;
  mixTurn = 0; mixCursor = 0; mixExhausted = false; mixOrder = []; nameOrder = 0; nameCacheDone = false; favoriteTurn = 0;
  mixBags.clear(); namePages.clear(); favoritePages.clear(); setPools.clear(); bulkBags.clear();
  priceLane = 0; priceOrigin = 1; pricePage = 1; priceWrapped = false; laneOrder = null; laneStates = null; setWalk = null;
  feedExhausted = false; holdFeed = false; tailCursor = 0; tailDone = false;
  streamDone = false; paused = false; pumpError = ""; catalogBusy = false; busyStrike = 0; busyUntil = 0; clearTimeout(busyRenderTimer); effort = 0; loading = false; searchStarted = Date.now(); lastFound = Date.now();
  gemCycle = null;
  gemNote = "";
  clearTimeout(gemNoteTimer);
  fetchFails.clear(); deferred = [];
  pendingSwipes = []; reserved = new Set(); swipeBusy = false;
  busyHold = false;
  setListHoldUntil = 0;
  huntBatch = [];
  const keepArt = keepOpeningArt;
  keepOpeningArt = false;
  [...deck.childNodes].forEach(node => {
    if (keepArt && node.nodeType === 1 && node.classList && node.classList.contains("card") && node.hasAttribute("data-bh-early")) return;
    node.remove();
  });
  delete deck.dataset.huntEnd;
  showSkeleton();
  paintChips(); paintContext(); paintDiscovery(); paintCount();
  abortStaleHuntFetches();
  huntInflight.forEach(job => job.ctrl.abort());
  huntInflight.clear();
  pumpEpoch++;
  huntProgressAt = Date.now();
  clearHuntWatch();
  armHuntWatch(generation);
  pump(generation);
}
function altText(card){ return (card.name || "Card") + " – " + (card.set || "Set") + (card.number ? " #" + card.number : ""); }
function placeholder(card){
  const d = document.createElement("div");
  d.className = "cardback";
  d.innerHTML = `<div class="cardback-inner">${toad()}<b>${esc((card && card.name) || "Card")}</b></div>`;
  return d;
}
/* Every art URL we know for a card, sharpest first when large is set. */
function artUrls(card, large){
  const chained = artList(card, !!large);
  if (chained) return chained;
  const urls = knownArt(card);
  if (!large || !card) return urls;
  const out = [];
  const push = value => {
    const url = safeImg(value);
    if (url && !out.includes(url)) out.push(url);
  };
  push(card.img);
  const base = safeImg(card.image);
  if (base) push(base + "/high.webp");
  push(card.backup);
  urls.forEach(push);
  return out;
}
function artStatus(url){
  try {
    const name = String(url || "").split("?")[0];
    const list = performance.getEntriesByName(name);
    const last = list && list.length ? list[list.length - 1] : null;
    if (last && typeof last.responseStatus === "number" && last.responseStatus > 0) return last.responseStatus;
  } catch (e) {}
  return 0;
}
function followArt(img, urls, missing){
  const giveUp = () => {
    const node = typeof missing === "function" ? missing() : null;
    if (node && img.parentNode) img.replaceWith(node);
  };
  img.onerror = () => {
    const tries = Number(img.dataset.artTries || 0) + 1;
    img.dataset.artTries = String(tries);
    if (tries > 6) { giveUp(); return; }
    const src = img.currentSrc || img.src;
    if (window.BinderArt) {
      const status = artStatus(src);
      if (status >= 500) BinderArt.markHostDown(BinderArt.hostOf(src));
      BinderArt.noteImageResult(src, false);
    }
    const next = window.BinderArt ? BinderArt.nextUrl(urls, src) : "";
    if (next) { img.src = next; return; }
    giveUp();
  };
  img.onload = () => {
    if (window.BinderArt) BinderArt.noteImageResult(img.currentSrc || img.src, true);
  };
}
/* Card art never asks for CORS: neither CDN promises the headers, and an
   <img> does not need them. If one URL fails, try the next before giving up
   on the placeholder.
   With large set, the small preview shows at once (swiping stays instant)
   and the full-size file replaces it as soon as it has loaded and decoded. */
const sharpLoaded = new Set();
function earlyImgFor(img, card, url){
  if (!img || !card) return false;
  const id = img.getAttribute("data-card-id");
  if (id && id === card.id) return true;
  const src = img.getAttribute("src") || "";
  return !!url && src === url;
}
/* The head script paints the first low.webp before app.js. Reuse that node.
   Assigning src again, or swapping in a sharp file, would move LCP. */
function adoptArt(img, card, urls, opts){
  img.alt = altText(card || {});
  img.draggable = false;
  if (!img.getAttribute("width")) img.width = 245;
  if (!img.getAttribute("height")) img.height = 342;
  if (!img.decoding) img.decoding = "async";
  try {
    const want = (opts && opts.priority) || "high";
    if (img.fetchPriority !== want) img.fetchPriority = want;
  } catch (e) {}
  if (!img.dataset.wired) {
    img.dataset.wired = "1";
    img.addEventListener("dragstart", e => e.preventDefault());
  }
  followArt(img, urls, () => opts && opts.missing ? opts.missing(card) : placeholder(card));
  const src = img.getAttribute("src") || "";
  if (!src) img.src = urls[0];
  else if (opts && opts.deck && urls[0] && !/\/low\.webp(\?|$)/.test(src)) {
    const fell = img.getAttribute("data-bh-fell") === "1";
    const skip = window.BinderArt && BinderArt.failing && BinderArt.failing("assets.tcgdex.net");
    if (!fell && !skip) img.src = urls[0];
  }
  img.removeAttribute("data-bh-early");
  /* The head script may already have exhausted this element before app.js
     attached onerror. A finished miss does not fire again on its own. */
  const now = img.getAttribute("src") || "";
  if (now === src && img.complete && !(img.naturalWidth > 0) && now) img.onerror();
}
function paintArt(host, card, opts){
  const large = !!(opts && opts.large);
  const deckMode = !!(opts && opts.deck);
  const quick = knownArt(card);
  const sharp = large ? artUrls(card, true).filter(u => !/\/low\.webp$/.test(u) && !/images\.pokemontcg\.io\/[^/]+\/[^/_]+\.png$/.test(u)) : [];
  const missing = () => (opts && opts.missing ? opts.missing(card) : placeholder(card));
  /* The swipe deck stays on low.webp. A later sharp swap would move LCP. */
  const ready = !deckMode && sharp.find(u => sharpLoaded.has(u));
  let urls = ready ? [ready].concat(quick.filter(u => u !== ready)) : quick.length ? quick : sharp;
  if (deckMode) {
    const low = urls.filter(u => /\/low\.webp(\?|$)/.test(u));
    if (low.length) urls = low.concat(urls.filter(u => !/\/low\.webp(\?|$)/.test(u)));
  }
  if (!urls.length) { host.replaceChildren(); host.append(missing()); return; }
  const prior = host.querySelector(":scope > img");
  if (prior && deckMode && earlyImgFor(prior, card, urls[0])) {
    adoptArt(prior, card, urls, opts);
    return;
  }
  const parked = window.__bhEarlyArt;
  if (deckMode && parked && earlyImgFor(parked, card, urls[0]) && !host.contains(parked)) {
    adoptArt(parked, card, urls, opts);
    host.replaceChildren(parked);
    return;
  }
  host.replaceChildren();
  const img = document.createElement("img");
  img.alt = altText(card || {});
  img.width = 245;
  img.height = 342;
  img.draggable = false;
  img.decoding = opts && opts.priority === "high" ? "auto" : "async";
  try { img.fetchPriority = (opts && opts.priority) || "auto"; } catch (e) {}
  if ((opts && opts.lazy) || (deckMode && opts && opts.priority !== "high")) img.loading = "lazy";
  img.addEventListener("dragstart", e => e.preventDefault());
  followArt(img, urls, missing);
  img.src = urls[0];
  host.append(img);
  if (!large || ready || deckMode) return;
  let i = 0;
  const next = () => {
    const url = sharp[i++];
    if (!url || !img.isConnected && i > 1) return;
    const hi = new Image();
    hi.decoding = "async";
    try { hi.fetchPriority = (opts && opts.priority) || "low"; } catch (e) {}
    hi.onload = () => {
      sharpLoaded.add(url);
      if (sharpLoaded.size > 2000) sharpLoaded.clear();
      const swap = () => { if (img.isConnected || img.parentNode) { img.onerror = null; img.src = url; } };
      /* decode() can stall in a background tab; never wait on it long. */
      let swapped = false;
      const once = () => { if (!swapped) { swapped = true; swap(); } };
      if (hi.decode) hi.decode().then(once, once);
      setTimeout(once, 250);
    };
    hi.onerror = next;
    hi.src = url;
  };
  next();
}
/* The sharpest scan we can find for one card, for the zoomable 3D view.
   pokemontcg.io keeps lossless 733x1024 scans; TCGdex tops out at 600x825.
   The two catalogs name sets differently, so the guessed pokemontcg.io card
   only counts when its name matches ours. Otherwise the TCGdex PNG. */
const hdCache = new Map();
function ptcgIdFor(card){
  if (!card || !card.id) return "";
  if (card.source === "pokemontcg.io") return card.id;
  const m = /^([a-z]+)0*(\d+)(\.5)?$/i.exec(card.setId || String(card.id).replace(/-[^-]+$/, ""));
  const num = String(card.number || String(card.id).split("-").pop() || "").replace(/^0+(?=\d)/, "");
  if (!m || !num) return "";
  return m[1].toLowerCase() + Number(m[2]) + (m[3] ? "pt5" : "") + "-" + num;
}
function sameCardName(a, b){
  const norm = x => String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");
  return !!a && norm(a) === norm(b);
}
function hdArt(card){
  if (!card || !card.id) return Promise.resolve("");
  if (hdCache.has(card.id)) return hdCache.get(card.id);
  const fallback = () => {
    const base = safeImg(card.image) || (safeImg(card.img) || "").replace(/\/(high|low)\.(webp|png|jpg)$/, "");
    return base && base.startsWith("https://assets.tcgdex.net/") ? base + "/high.png" : "";
  };
  let busy = false;
  const job = (async () => {
    if (/_hires\.png$/.test(card.img || "")) return safeImg(card.img);
    const id = ptcgIdFor(card);
    if (id) {
      busy = true;
      try {
        const res = await fetch("https://api.pokemontcg.io/v2/cards/" + encodeURIComponent(id) + "?select=name,images", { signal: AbortSignal.timeout(4000) });
        if (res.ok) {
          const data = (await res.json()).data || {};
          const url = safeImg(data.images && data.images.large);
          busy = false;
          if (url && sameCardName(data.name, card.name)) return url;
        } else if (res.status === 404) busy = false;
      } catch (e) {}
    }
    return fallback();
  })();
  /* pokemontcg.io turns busy clients away; ask again next time. */
  job.then(() => { if (busy) hdCache.delete(card.id); });
  hdCache.set(card.id, job);
  if (hdCache.size > 400) hdCache.delete(hdCache.keys().next().value);
  return job;
}
/* Inside the binder a missing image is a dark blank card, not the toad. */
function binderMissingArt(card){
  const d = document.createElement("div");
  d.className = "art-missing";
  d.innerHTML = `<b>${esc((card && card.name) || "Card")}</b><span>${esc([card && card.set, card && card.number ? "#" + card.number : ""].filter(Boolean).join(" · "))}</span>`;
  return d;
}
function pocketPrice(card){
  const shown = printingMoney(card);
  if (!shown || !(shown.amount > 0)) return "";
  const n = shown.amount;
  const sym = shown.currency === "EUR" ? "€" : "$";
  if (n >= 1000) {
    const k = n / 1000;
    const body = k >= 100 ? String(Math.round(k)) : (Math.round(k * 10) / 10).toFixed(1).replace(/\.0$/, "");
    return sym + body + "K";
  }
  return sym + n.toFixed(2);
}
function refreshPocketPrice(card){
  if (!card || !card.id) return;
  const price = pocketPrice(card);
  const drop = priceDrop(card);
  const owned = ownedIds.has(card.id);
  const dropNote = drop ? ", down " + drop.shown + " percent" : "";
  document.querySelectorAll("#bindersScroll .sleeve").forEach(sleeve => {
    const got = sleeve.querySelector(":scope > .gotbtn");
    if (!got || got.dataset.for !== card.id) return;
    const hit = sleeve.querySelector(".cardhit");
    if (!hit) return;
    let pill = hit.querySelector(".price-pill");
    if (price) {
      if (!pill) {
        pill = document.createElement("span");
        pill.className = "price-pill";
        hit.append(pill);
      }
      pill.textContent = price;
    } else if (pill) pill.remove();
    sleeve.querySelectorAll(":scope > .drop-badge").forEach(node => node.remove());
    const markup = dropBadgeMarkup(drop);
    if (markup) hit.insertAdjacentHTML("afterend", markup);
    hit.setAttribute("aria-label", altText(card) + (owned ? ", owned" : ", wanted") + (price ? ", " + price : "") + dropNote);
  });
}
function topCard(){
  const cards = deck.querySelectorAll(".card");
  const top = cards[cards.length - 1] || null;
  if (top && !top.card && top.hasAttribute("data-bh-early")) return null;
  return top;
}
const deckWarmed = new Set();
function warmArt(url, priority){
  if (!url || deckWarmed.has(url)) return;
  if (deckWarmed.size > 400) deckWarmed.clear();
  deckWarmed.add(url);
  const img = new Image();
  img.decoding = "async";
  try { img.fetchPriority = priority || "low"; } catch (e) {}
  img.src = url;
  if (img.decode) img.decode().catch(() => {});
}
/* The stack shows three cards. Warm the ones behind it so the next swipe is already decoded. */
let deckSharpenArmed = false;
function sharpenDeck(){
  deck.querySelectorAll(".card").forEach(el => {
    const img = el.querySelector("img");
    if (!img || !el.card) return;
    if (!/\/low\.webp(\?|$)/.test(img.currentSrc || img.src || "")) return;
    const sharp = artUrls(el.card, true).find(u => u && !/\/low\.webp$/.test(u));
    if (sharp) img.src = sharp;
  });
}
function armDeckSharpen(){
  if (deckSharpenArmed) return;
  deckSharpenArmed = true;
  const go = () => sharpenDeck();
  /* No timer. A sharp swap while the trace is still open becomes the new LCP.
     The deck stays on low.webp until the person actually touches it. */
  window.addEventListener("pointerdown", go, { once:true, passive:true });
  window.addEventListener("keydown", go, { once:true });
}
function warmDeck(){
  pile.slice(1, 4).forEach(card => {
    const quick = knownArt(card);
    if (quick[0]) warmArt(quick[0], "low");
  });
}
function layoutStack(){
  const cards = [...deck.querySelectorAll(".card")];
  cards.forEach((el, i) => {
    const depth = cards.length - 1 - i;
    el.style.zIndex = String(10 + i);
    const buried = depth > 0 || el.classList.contains("leaving");
    if (buried) el.setAttribute("aria-hidden", "true");
    else {
      el.removeAttribute("aria-hidden");
      const img = el.querySelector("img");
      if (img) { try { if (img.fetchPriority !== "high") img.fetchPriority = "high"; } catch (e) {} }
    }
    if (el.classList.contains("leaving") || el.classList.contains("dragging")) return;
    el.style.transform = depth ? `translate3d(0, ${6 + depth * 3}px, 0) scale(${1 - depth * 0.035})` : "";
  });
  paintCaption();
  if (!cards.some(el => el.classList.contains("dragging") || el.classList.contains("leaving"))) {
    alignHuntColumn();
    if (typeof protectHuntCard === "function") protectHuntCard();
  }
}
function alignHuntColumn(){
  const root = document.getElementById("viewHunt");
  if (!root) return;
  if (!wide()) { root.style.removeProperty("--deck-w"); return; }
  const box = document.getElementById("deck");
  const w = box ? box.getBoundingClientRect().width : 0;
  if (w > 40) root.style.setProperty("--deck-w", Math.round(w) + "px");
}
function paintCardDrop(el){
  const frame = el && el.querySelector(".frame");
  if (!frame) return;
  const drop = el.card ? priceDrop(el.card) : null;
  const shown = drop && Number.isFinite(drop.shown) ? String(drop.shown) : "";
  const cur = frame.querySelector(":scope > .drop-badge");
  if (cur && cur.dataset.pct === shown) return;
  if (!shown && !cur) return;
  if (cur) cur.remove();
  if (shown) frame.insertAdjacentHTML("beforeend", dropBadgeMarkup(drop));
}
function paintDeckDrops(){
  deck.querySelectorAll(".card").forEach(paintCardDrop);
}
function paintCaption(){
  paintDeckDrops();
  const row = document.getElementById("deckCaption");
  if (!row) return;
  const top = [...deck.querySelectorAll(".card")].reverse().find(el => el.card && !el.classList.contains("leaving"));
  if (!top) { row.hidden = true; paintDeckSummary(null); return; }
  const card = top.card;
  const shown = printingMoney(card);
  row.hidden = false;
  document.getElementById("capName").textContent = card.name || "Card";
  const sub = [card.set, card.number ? "#" + card.number : "", card.rarity].filter(Boolean).join(" · ");
  document.getElementById("capSub").textContent = sub;
  const pill = document.getElementById("capPrice");
  pill.textContent = shown ? priceText(shown.amount, shown.currency) : "—";
  pill.classList.toggle("missing", !shown);
  deck.setAttribute("aria-label", [card.name || "Card", sub, shown ? priceText(shown.amount, shown.currency) : "Price unavailable"].filter(Boolean).join(", "));
  paintDeckSummary(card);
}
function syncActs(){
  const ready = !!topCard() && !blocking();
  document.getElementById("skip").disabled = !ready;
  document.getElementById("save").disabled = !ready;
  document.getElementById("undo").disabled = !undoStack.length || blocking();
  const b = discoveryBinder();
  document.getElementById("save").setAttribute("aria-label", b ? "Add to wishlist and " + b.name : "Add to wishlist");
  if (deck) deck.tabIndex = ready ? 0 : -1;
  if (ready) armDeckSharpen();
}
function earlyCardMatches(el, card){
  const img = el && el.querySelector("img");
  if (!img || !card) return false;
  return earlyImgFor(img, card, knownArt(card).find(u => /\/low\.webp$/.test(u)) || "");
}
function dressDeckCard(el, card){
  let frame = el.querySelector(":scope > .frame");
  if (!frame) {
    frame = document.createElement("div");
    frame.className = "frame";
    el.append(frame);
  }
  if (!frame.querySelector(":scope > .art")) {
    const art = document.createElement("div");
    art.className = "art";
    frame.prepend(art);
  }
  if (!frame.querySelector(":scope > .stamp.like")) {
    const like = document.createElement("span");
    like.className = "stamp like";
    like.textContent = discoveryBinder() ? "BINDER!" : "WISH!";
    frame.append(like);
  }
  if (!frame.querySelector(":scope > .stamp.nope")) {
    const nope = document.createElement("span");
    nope.className = "stamp nope";
    nope.textContent = "PASS";
    frame.append(nope);
  }
  if (card && card.spice && !frame.querySelector(":scope > .surprise")) {
    const surprise = document.createElement("span");
    surprise.className = "surprise";
    surprise.textContent = "surprise pick";
    frame.append(surprise);
    ensureLabelFont();
  }
  if (card && card.gemHint && !frame.querySelector(":scope > .gem-hint")) {
    const gem = document.createElement("span");
    gem.className = "gem-hint";
    gem.textContent = card.gemHint;
    frame.append(gem);
    ensureLabelFont();
  }
}
function renderDeck(){
  delete deck.dataset.huntEnd;
  if (pile.length) busyHold = false;
  if (!pile.length && !pumpError && !streamDone && (busyHold || catalogBusy)) {
    if (deck.querySelector(":scope > .card[data-bh-early]")) {
      busyHold = true;
      syncActs();
      return;
    }
    busyHold = true;
    if (deck.dataset.status !== "busy") {
      deck.dataset.status = "busy";
      deck.removeAttribute("aria-busy");
      deck.innerHTML = `<div class="empty-state"><p>Card source is busy, retrying…</p>${toad()}</div>`;
    }
    syncActs();
    if (!deck.querySelector(".card")) paintDeckSummary(null);
    return;
  }
  if (!pile.length && (loading || (!streamDone && !paused && !pumpError))) { showSkeleton(); syncActs(); return; }
  deck.querySelectorAll(".skel,.empty-state").forEach(n => n.remove());
  warmDeck();
  const have = new Set([...deck.querySelectorAll(".card")].map(el => el.card && el.card.id));
  const early = deck.querySelector(":scope > .card[data-bh-early]");
  pile.slice(0, 3).forEach((card, index) => {
    if (have.has(card.id)) return;
    if (early && !early.card && index === 0 && earlyCardMatches(early, card)) {
      early.card = card;
      early.removeAttribute("data-bh-early");
      dressDeckCard(early, card);
      paintArt(early.querySelector(".art"), card, { large:true, deck:true, priority:"high" });
      bindDrag(early);
      return;
    }
    const el = document.createElement("div");
    el.className = "card";
    el.draggable = false;
    el.card = card;
    const tag = card.spice ? `<span class="surprise">surprise pick</span>` : "";
    const gem = card.gemHint ? `<span class="gem-hint">${esc(card.gemHint)}</span>` : "";
    if (card.spice || card.gemHint) ensureLabelFont();
    el.innerHTML = `<div class="frame"><div class="art"></div><span class="stamp like">${discoveryBinder() ? "BINDER!" : "WISH!"}</span><span class="stamp nope">PASS</span>${tag}${gem}</div>`;
    paintArt(el.querySelector(".art"), card, { large:true, deck:true, priority: index === 0 ? "high" : "low" });
    deck.prepend(el);
    bindDrag(el);
  });
  if (early && early.isConnected && !early.card) early.remove();
  layoutStack();
  if (!pile.length && !deck.querySelector(".card")) {
    const openHunt = !filtersActive() && !discoveryBinder();
    const exhausted = streamDone && !paused && (matched > 0 || !busyBlock());
    const noMatch = !pumpError && !openHunt && exhausted;
    deck.dataset.status = pumpError ? "error" : (paused && !noMatch ? "paused" : "empty");
    deck.removeAttribute("aria-busy");
    if (noMatch) {
      const facts = filterFacts();
      const drop = widenTarget();
      const huntEnd = matched > 0 ? "seen" : "none";
      deck.dataset.huntEnd = huntEnd;
      const headline = filters.gem && matched === 0 ? "Nothing in this pocket fits." : (matched > 0 ? "You've seen every card that fits." : "Nothing fits these filters.");
      deck.setAttribute("aria-label", headline);
      const named = facts.map(f => f.label).join(", ");
      const illustratorGap = !!(filters.artist && matched === 0 && browseIndex && browseIndex.coverage.withIllustrator === 0);
      const detail = illustratorGap
        ? filters.artist + " isn't in the saved price file, which doesn't list illustrators. Drop that filter and the hunt opens back up."
        : matched > 0
        ? (named ? named + " ran out. Widen the hunt and the pile fills back up." : "Widen the hunt and the pile fills back up.")
        : (named ? named + " left the pile empty. Loosen one and cards come back." : "Loosen a filter and cards come back.");
      const actions = [];
      if (drop) actions.push(`<button class="chip" id="widenDeck" type="button">Drop ${esc(drop.label)}</button>`);
      if (facts.some(f => !f.locked) && (!drop || facts.filter(f => !f.locked).length > 1)) actions.push(`<button class="chip" id="clearDeck" type="button">Clear filters</button>`);
      if (!actions.length) actions.push(`<button class="chip" id="editDeck" type="button">Edit filters</button>`);
      deck.innerHTML = `<div class="empty-state" role="status" data-hunt-end="${huntEnd}"><p><b>${headline}</b></p><p class="fine">${esc(detail)} Nothing stays hidden once the filters are clear.</p>${toad()}<div class="huntpicks">${actions.join("")}</div></div>`;
      const widen = document.getElementById("widenDeck");
      const clear = document.getElementById("clearDeck");
      const edit = document.getElementById("editDeck");
      if (widen && drop) widen.onclick = () => {
        clearFilterKey(drop.key);
        saveFilters();
        restart();
        announce(drop.label + " cleared. The hunt is wider now.");
      };
      if (clear) clear.onclick = () => clearAllFilters();
      if (edit) edit.onclick = () => openFilter("all", document.getElementById("openFilters"));
    } else {
      const msg = navigator.onLine === false ? "<p>You're offline. Your wishlist and binders are still in this browser.</p>" : pumpError ? `<p class="warn">${esc(pumpError)}</p>` : catalogBusy ? "<p>Card source is busy, retrying…</p>" : paused ? "<p>Still matching cards.</p>" : "<p>The hunt is still shuffling the table.</p>";
      deck.setAttribute("aria-label", pumpError ? "Card deck, something went wrong" : "Card deck");
      deck.innerHTML = `<div class="empty-state">${msg}${toad()}<button class="chip" id="retryDeck" type="button">Keep looking</button></div>`;
      const btn = document.getElementById("retryDeck");
      if (btn) btn.onclick = () => {
        paused = false; pumpError = ""; catalogBusy = false; streamDone = false; effort = 0; lastFound = Date.now(); searchStarted = Date.now();
        if (openHunt) { openingDone = false; chaseDone = false; chasePage = 1; openingCursor = 0; seen = new Set(); setPools.clear(); }
        showSkeleton(); pump(generation);
      };
    }
  } else {
    deck.dataset.status = "ready";
    deck.removeAttribute("aria-busy");
  }
  syncActs();
}
function bindDrag(el){
  let sx = 0, sy = 0, dx = 0, dy = 0, pid = null, dragged = false;
  el.draggable = false;
  el.addEventListener("dragstart", e => e.preventDefault());
  const rot = x => Math.max(-12, Math.min(12, x / 18));
  let frame = 0;
  const like = el.querySelector(".like");
  const nope = el.querySelector(".nope");
  const paintDrag = () => {
    frame = 0;
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot(dx)}deg)`;
    if (like) like.style.opacity = String(Math.max(0, dx / 110));
    if (nope) nope.style.opacity = String(Math.max(0, -dx / 110));
  };
  el.addEventListener("pointerdown", e => {
    if (e.button != null && e.button !== 0) return;
    if (el !== topCard() || blocking() || el.classList.contains("leaving") || reserved.has(el.card.id)) return;
    if (e.target.closest("a,button")) return;
    pid = e.pointerId; dragged = false; dx = dy = 0; sx = e.clientX; sy = e.clientY;
    el.style.transition = "none";
    window.addEventListener("pointermove", move, { passive:true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  });
  function move(e){
    if (e.pointerId !== pid) return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    if (!dragged && Math.hypot(dx, dy) > TAP_SLOP) { dragged = true; el.classList.add("dragging"); }
    if (!dragged) return;
    if (!frame) frame = requestAnimationFrame(paintDrag);
  }
  function up(e){
    if (e.pointerId !== pid) return;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    if (frame) { cancelAnimationFrame(frame); frame = 0; if (dragged) paintDrag(); }
    pid = null;
    if (!dragged) { openProfile(el.card); return; }
    el.classList.remove("dragging");
    if (dy < -80 && Math.abs(dy) > Math.abs(dx)) { openProfile(el.card); el.style.transform = ""; return; }
    if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy)) fly(Math.sign(dx), { x:dx, y:dy });
    else {
      el.style.transition = reduceMotion() ? "none" : "transform .2s cubic-bezier(.2,1.2,.4,1)";
      el.style.transform = "";
      el.querySelectorAll(".stamp").forEach(s => { s.style.opacity = "0"; });
    }
  }
}
function fly(dir, from){
  if (blocking()) return;
  const card = pile.find(c => c && !reserved.has(c.id));
  if (!card) return;
  const trigger = document.activeElement;
  reserved.add(card.id);
  let addedWish = false, addedBinder = false;
  const binder = dir > 0 ? discoveryBinder() : null;
  if (dir > 0) {
    countEvent("swipe-right");
    addedWish = addWish(card);
    if (binder) addedBinder = addToBinder(binder, card);
    if (settings.haptics) haptic(10);
    if (settings.sound) playTone(620);
    announce((addedWish || addedBinder ? "Saved " : "Already had ") + card.name + (binder ? " in " + binder.name + " and your wishlist." : " on your wishlist."));
  } else {
    if (settings.haptics) haptic(6);
    if (settings.sound) playTone(320);
    announce("Passed " + card.name + ".");
    notePassed(card);
  }
  noteWrapped("swipe");
  undoStack.push({ card, dir, addedWish, addedBinder, binderId: binder && binder.id });
  if (undoStack.length > 20) undoStack.shift();
  const idx = pile.indexOf(card);
  if (idx >= 0) pile.splice(idx, 1);
  pendingSwipes.push({ card, dir, from: from || null });
  syncActs();
  runSwipe();
  keepSwipeFocus(trigger);
  noteSwipeEngagement();
}
function runSwipe(){
  if (swipeBusy) return;
  const job = pendingSwipes[0];
  if (!job) return;
  const el = [...deck.querySelectorAll(".card")].find(n => n.card === job.card);
  if (!el) { pendingSwipes.shift(); reserved.delete(job.card.id); runSwipe(); return; }
  if (topCard() !== el) return;
  pendingSwipes.shift();
  swipeBusy = true;
  el.classList.add("leaving");
  layoutStack();
  const w = deck.clientWidth || 320;
  const motion = reduceMotion();
  const fast = pendingSwipes.length > 0 || motion;
  let doneOnce = false;
  const done = () => {
    if (doneOnce) return;
    doneOnce = true;
    reserved.delete(job.card.id);
    if (el.isConnected) el.remove();
    swipeBusy = false;
    renderDeck();
    runSwipe();
    if (pile.length < 4 && !loading && !streamDone) pump(generation);
  };
  el.style.transition = motion ? "none" : (fast ? "transform .16s ease-out" : "transform .22s cubic-bezier(.2,1.3,.4,1)");
  el.style.transform = `translate3d(${job.dir * (w + 80)}px, -20px, 0) rotate(${Math.max(-12, Math.min(12, job.dir * 10))}deg)`;
  if (motion) { done(); return; }
  const ms = fast ? 170 : 240;
  const onEnd = (ev) => {
    if (ev && ev.propertyName && ev.propertyName !== "transform") return;
    el.removeEventListener("transitionend", onEnd);
    done();
  };
  el.addEventListener("transitionend", onEnd);
  setTimeout(() => { el.removeEventListener("transitionend", onEnd); done(); }, ms + 50);
}
function undo(){
  if (blocking() || !undoStack.length) return;
  const last = undoStack.pop();
  if (!last) return;
  if (last.addedWish) wish = wish.filter(c => c.id !== last.card.id);
  if (last.addedBinder) {
    const b = binderState.binders.find(x => x.id === last.binderId);
    if (b) b.cards = b.cards.filter(c => c.id !== last.card.id);
  }
  if (last.dir < 0) forgetPassed(last.card && last.card.id);
  saveWish(); saveBinders();
  pendingSwipes = pendingSwipes.filter(j => j.card.id !== last.card.id);
  reserved.delete(last.card.id);
  pile = pile.filter(c => c.id !== last.card.id);
  pile.unshift(last.card);
  swipeBusy = false;
  deck.querySelectorAll(".card").forEach(el => el.remove());
  announce("Brought " + last.card.name + " back.");
  renderDeck();
}
function noteWrapped(kind){
  try {
    const key = "bh.wrapped.v1";
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { raw = null; }
    const data = raw && raw.v === 1 && typeof raw === "object" ? raw : { v:1, year:2026, swipes:0, saves:0, owns:0, since:Date.now() };
    if (!data.since) data.since = Date.now();
    if (kind === "swipe") data.swipes = (Number(data.swipes) || 0) + 1;
    else if (kind === "save") data.saves = (Number(data.saves) || 0) + 1;
    else if (kind === "own") data.owns = (Number(data.owns) || 0) + 1;
    else return;
    localStorage.setItem(key, JSON.stringify({ v:1, year:2026, swipes:Math.max(0, Math.floor(data.swipes) || 0), saves:Math.max(0, Math.floor(data.saves) || 0), owns:Math.max(0, Math.floor(data.owns) || 0), since:data.since }));
  } catch (e) {}
}
let wrappedAssets = null;
function openBinderWrapped(from){
  const start = () => {
    if (window.BinderWrapped && typeof BinderWrapped.open === "function") BinderWrapped.open({ returnFocus: from || document.activeElement });
  };
  if (window.BinderWrapped) { start(); return; }
  if (!wrappedAssets) {
    wrappedAssets = loadStyle("css/wrapped.css").then(() => loadScript("js/wrapped.js"));
  }
  wrappedAssets.then(start).catch(() => { wrappedAssets = null; });
}
window.openBinderWrapped = openBinderWrapped;
document.addEventListener("click", event => {
  const btn = event.target && event.target.closest ? event.target.closest("[data-open-wrapped]") : null;
  if (!btn) return;
  event.preventDefault();
  openBinderWrapped(btn);
});
function addWish(card){
  if (wish.some(w => w.id === card.id)) {
    forgetPassed(card && card.id);
    return false;
  }
  wish.push(snapshot(card));
  noteDemand(card.id);
  saveWish();
  logEvent("save", card.id);
  rememberWatch(card);
  noteWrapped("save");
  forgetPassed(card && card.id);
  return true;
}
function addToBinder(binder, card){
  if (!binder || !card) return false;
  if (!Array.isArray(binder.cards)) binder.cards = [];
  if (binder.cards.some(c => c && c.id === card.id)) return false;
  noteDemand(card.id);
  const stored = snapshot(card);
  const added = window.BinderThemes ? BinderThemes.addCard(binder, stored) : (binder.cards.push(stored), true);
  if (!added) return false;
  if (binder.cards.length % 9 === 0) pendingSparkle = Math.floor((binder.cards.length - 1) / 9);
  saveBinders();
  logEvent("save", card.id);
  return true;
}
function removeFromBinder(binder, id){
  if (!binder) return false;
  const removed = window.BinderThemes ? BinderThemes.removeCard(binder, id) : (Array.isArray(binder.cards) && binder.cards.some(c => c && c.id === id));
  if (window.BinderThemes) {
    if (!removed) return false;
  } else if (Array.isArray(binder.cards)) {
    binder.cards = binder.cards.filter(c => c && c.id !== id);
  }
  saveBinders();
  announce("Removed from " + binder.name + ". It is still on your wishlist if you saved it there.");
  return true;
}
function removeFromWish(id){
  wish = wish.filter(c => c.id !== id);
  if (window.BinderMostWanted) {
    try { BinderMostWanted.remove(localStorage, id); } catch (e) {}
  }
  saveWish();
  forgetWatch(id);
  announce("Removed from your wishlist. Binders that include it are unchanged.");
}

function markProfile(dialog){
  if (!profileEl) return;
  if (dialog) {
    profileEl.setAttribute("role", "dialog");
    profileEl.setAttribute("aria-modal", "true");
  } else {
    profileEl.setAttribute("role", "complementary");
    profileEl.removeAttribute("aria-modal");
  }
}
function outsideModal(){
  return ["pageIdeasSheet","filterSheet","settingsSheet","binderSheet","fillSheet","budgetSheet","importSheet","tradeSheet","wrappedSheet","goalsSheet","onboard","dropPrompt","showcase"].some(id => {
    const el = document.getElementById(id);
    return el && !el.hidden;
  });
}
function userModalOpen(){
  const ids = ["pageIdeasSheet","filterSheet","settingsSheet","binderSheet","fillSheet","budgetSheet","importSheet","tradeSheet","wrappedSheet","goalsSheet","compareSheet","welcomeBackSheet","onboard","showcase","menu"];
  if (ids.some(id => {
    const el = document.getElementById(id);
    return el && !el.hidden;
  })) return true;
  return !!(profileEl && !profileEl.hidden && !wide());
}
function retryDailyDrop(){
  if (typeof window.maybeDailyDrop === "function") {
    try { window.maybeDailyDrop(); } catch (e) {}
  }
}
function syncInert(){
  const shell = document.getElementById("shell");
  if (!shell) return;
  const profileDialog = !wide() && profilePinned && profileEl && !profileEl.hidden;
  if (outsideModal()) {
    shell.inert = true;
    shell.querySelectorAll(":scope > .stage, :scope > .rail, :scope > .tabs").forEach(el => { el.inert = false; });
    if (userModalOpen() && typeof window.deferDailyDrop === "function") {
      try { window.deferDailyDrop(); } catch (e) {}
    }
    return;
  }
  shell.inert = false;
  shell.querySelectorAll(":scope > .stage, :scope > .rail, :scope > .tabs").forEach(el => { el.inert = !!profileDialog; });
  if (!userModalOpen()) retryDailyDrop();
}
function blocking(){
  const prompt = document.getElementById("dropPrompt");
  const daily = document.getElementById("viewDaily");
  const value = document.getElementById("viewValue");
  const rips = document.getElementById("viewRips");
  const showcase = document.getElementById("showcase");
  const budget = document.getElementById("budgetSheet");
  const importing = document.getElementById("importSheet");
  const trade = document.getElementById("tradeSheet");
  const wrapped = document.getElementById("wrappedSheet");
  const ideas = document.getElementById("pageIdeasSheet");
  const compare = document.getElementById("compareSheet");
  const goals = document.getElementById("goalsSheet");
  return !document.getElementById("filterSheet").hidden || !document.getElementById("settingsSheet").hidden || !document.getElementById("binderSheet").hidden || !document.getElementById("fillSheet").hidden || (budget && !budget.hidden) || (importing && !importing.hidden) || (trade && !trade.hidden) || (wrapped && !wrapped.hidden) || (ideas && !ideas.hidden) || (compare && !compare.hidden) || (goals && !goals.hidden) || !document.getElementById("menu").hidden || !document.getElementById("onboard").hidden || (prompt && !prompt.hidden) || (showcase && !showcase.hidden) || (daily && !daily.hidden) || (value && !value.hidden) || (rips && !rips.hidden) || (!profileEl.hidden && !wide());
}
function keepSwipeFocus(trigger){
  const box = document.getElementById("hapticSwitch");
  const button = trigger && trigger.closest ? trigger.closest("#skip, #save") : null;
  if (button && document.body.contains(button)) { button.focus(); return; }
  const active = document.activeElement;
  if (active && active !== box && active !== document.body && active !== document.documentElement) return;
  deck.focus();
}
function haptic(pattern){
  if (!settings.haptics) return;
  try { if (typeof navigator.vibrate === "function") { navigator.vibrate(pattern); return; } } catch (e) {}
  const box = document.getElementById("hapticSwitch");
  if (!box) return;
  const back = document.activeElement;
  box.click();
  keepSwipeFocus(back);
}
function popBtn(btn){
  if (!btn) return;
  haptic(8);
  btn.classList.remove("pop");
  void btn.offsetWidth;
  btn.classList.add("pop");
}
function playTone(freq){
  if (!settings.sound) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === "suspended") audioCtx.resume();
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = "sine"; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.05, audioCtx.currentTime + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
  o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.14);
}
function themeLock(){
  const theme = themeOf(discoveryBinder());
  return { set:theme.kind === "set", type:theme.kind === "type", names:theme.kind === "pokemon" };
}
function filterFacts(){
  const lock = themeLock();
  const facts = [];
  if (filters.set) facts.push({ key:"set", label:setName(filters.set) || "Set", locked:lock.set });
  if ((filters.names || []).length) facts.push({ key:"names", label:namesLabel(), locked:lock.names });
  if (filters.artist) facts.push({ key:"artist", label:filters.artist, locked:false });
  if (filters.type) facts.push({ key:"type", label:filters.type, locked:lock.type });
  if (filters.rarities.length) facts.push({ key:"rarities", label:filters.rarities.length === 1 ? filters.rarities[0] : filters.rarities.length + " rarities", locked:false });
  if (filters.era) facts.push({ key:"era", label:eraLabel(filters.era), locked:false });
  if (filters.pricePreset || filters.min != null || filters.max != null) facts.push({ key:"price", label:priceLabel(), locked:false });
  if (filters.graded) facts.push({ key:"graded", label:"Graded only", locked:false });
  return facts;
}
function widenTarget(){
  const facts = filterFacts();
  const order = ["graded", "rarities", "price", "type", "artist", "names", "set", "era"];
  return order.map(key => facts.find(f => f.key === key && !f.locked)).find(Boolean) || null;
}
function clearFilterKey(key){
  const lock = themeLock();
  if (key === "graded") filters.graded = false;
  else if (key === "rarities") filters.rarities = [];
  else if (key === "price") { filters.pricePreset = ""; filters.min = null; filters.max = null; }
  else if (key === "type" && !lock.type) { filters.type = ""; rememberedType = ""; }
  else if (key === "artist") filters.artist = "";
  else if (key === "names" && !lock.names) filters.names = [];
  else if (key === "set" && !lock.set) { filters.set = ""; rememberedSet = ""; }
  else if (key === "era") filters.era = "";
}
function clearAllFilters(){
  const b = discoveryBinder();
  dropHeldFilters();
  filters = blankFilters();
  if (b) {
    const patch = themePatch(b);
    if (patch.set) filters.set = patch.set;
    if (patch.type) filters.type = patch.type;
    if (patch.names.length) filters.names = patch.names.slice();
  }
  saveFilters();
  restart();
  if (!document.getElementById("filterSheet").hidden) openFilter("all", document.getElementById("openFilters"));
  announce(filtersActive() ? "Cleared everything the binder hunt does not keep." : "Filters cleared. Every physical card can show up.");
}
function wishInSet(setId){
  if (!setId) return 0;
  let n = 0;
  wish.forEach(c => {
    if (!c) return;
    const sid = c.setId || String(c.id || "").split("-")[0];
    if (sid === setId) n++;
  });
  return n;
}
function setYear(set){
  const raw = set && (set.releaseDate || set.year) || "";
  const match = String(raw).match(/\d{4}/);
  return match ? match[0] : "";
}
function setWishLine(setId){
  const set = (meta.sets || []).find(s => s.id === setId);
  const saved = wishInSet(setId);
  const total = setTotal(set);
  if (total) return saved + " of " + total + " saved";
  return saved + " saved";
}
function wishBit(set){
  const saved = wishInSet(set && set.id);
  const total = setTotal(set);
  const pct = total ? Math.max(0, Math.min(100, Math.round((saved / total) * 100))) : 0;
  const full = total ? saved + " of " + total + " on your wishlist" : saved + " on your wishlist";
  return { saved, total, pct, short:saved + " saved", full };
}
function setArtUrl(set){
  if (!set) return "";
  const raw = set.logo || set.symbol || "";
  if (!raw || typeof raw !== "string") return "";
  if (/\.(png|webp|jpe?g)(\?.*)?$/i.test(raw)) return raw;
  return raw + ".webp";
}
function paintFilterSummary(){
  const live = document.getElementById("filterLive");
  const sheet = document.getElementById("filterSheet");
  if (!live || !sheet || sheet.hidden) return;
  const n = filterFacts().length;
  const count = document.getElementById("matchCount");
  const tail = count && count.textContent && count.textContent !== "Looking…" ? " · " + count.textContent : "";
  const base = filters.gem
    ? "Gemfinder is on. Hand-picked eras and rarities that fly under the radar."
    : (n ? n + (n === 1 ? " filter on." : " filters on.") : "No filters. Every physical card can show up.");
  live.textContent = base + (filters.gem ? "" : tail);
}
function syncChipFade(){
  const el = document.getElementById("activeChips");
  const bar = document.getElementById("chipbar");
  if (!el || !bar) return;
  bar.classList.remove("more", "before");
}
function chipBoxInside(chip, host){
  if (!chip || chip.hidden) return true;
  const r = chip.getBoundingClientRect();
  const h = host.getBoundingClientRect();
  const viewW = document.documentElement.clientWidth || window.innerWidth;
  return r.width > 1 && r.height > 1
    && r.left >= h.left - 1 && r.right <= h.right + 1
    && r.top >= h.top - 1 && r.bottom <= h.bottom + 1
    && r.left >= -1 && r.right <= viewW + 1;
}
function viewSize(){
  const doc = document.documentElement;
  return {
    w: doc.clientWidth || window.innerWidth,
    h: doc.clientHeight || window.innerHeight
  };
}
function chipCrushed(chip, host){
  if (!chip || chip.hidden) return false;
  if (!chipBoxInside(chip, host)) return true;
  const r = chip.getBoundingClientRect();
  const mark = chip.querySelector(".xmark");
  if (mark) {
    const xr = mark.getBoundingClientRect();
    if (xr.width < 4 || xr.height < 4 || xr.left < r.left - 1 || xr.right > r.right + 1) return true;
  }
  if (chip.scrollWidth > chip.clientWidth + 1) return true;
  const label = chip.querySelector(".chiplabel");
  if (label && label.scrollWidth > label.clientWidth + 1) {
    const room = Math.min(148, host.getBoundingClientRect().width);
    if (r.width + 1 < room) return true;
  }
  return false;
}
function visibleFilterChips(host){
  return [...host.querySelectorAll("[data-clear], span.chip.on, .chip-more")].filter(chip => !chip.hidden);
}
function chipLineCount(host){
  const tops = [];
  visibleFilterChips(host).forEach(chip => {
    const top = Math.round(chip.getBoundingClientRect().top);
    if (!tops.some(seen => Math.abs(seen - top) <= 4)) tops.push(top);
  });
  return tops.length;
}
function ensureMoreChip(host){
  let more = host.querySelector(".chip-more");
  if (more) return more;
  more = document.createElement("button");
  more.type = "button";
  more.className = "chip chip-more";
  more.onclick = () => { if (typeof openFilter === "function") openFilter("all", document.getElementById("openFilters")); };
  host.appendChild(more);
  return more;
}
function phoneHunt(){
  return viewSize().w < 1024;
}
function chipLineLimit(){
  const view = viewSize();
  if (!phoneHunt()) return 2;
  if (view.w >= 390 && view.h >= 800) return 2;
  return 1;
}
function huntCardFloor(){
  const view = viewSize();
  if (view.w >= 390 && view.h >= 844) return 200;
  if (view.w >= 320 && view.h >= 700) return 170;
  return 0;
}
function dealtCardWidth(){
  const cards = [...document.querySelectorAll("#deck .card")];
  const card = cards.find(el => el.getAttribute("aria-hidden") !== "true") || cards[cards.length - 1];
  return card ? card.getBoundingClientRect().width : 0;
}
function cardMeetsFloor(){
  const floor = huntCardFloor();
  const width = dealtCardWidth();
  return !floor || width < 2 || width + 0.5 >= floor;
}
function setGemLabel(compact){
  const gem = document.getElementById("gemMode");
  if (!gem) return;
  gem.textContent = compact ? "Gems" : "Gemfinder";
  gem.setAttribute("aria-label", "Gemfinder. Hand-picked eras and rarities that fly under the radar.");
  gem.title = "Hand-picked eras and rarities that fly under the radar.";
}
function controlRowFits(bar){
  const barBox = bar.getBoundingClientRect();
  return ["openFilters", "gemMode", "resetFilters"].every(id => {
    const el = document.getElementById(id);
    if (!el || el.hidden) return true;
    const r = el.getBoundingClientRect();
    return r.left >= barBox.left - 1 && r.right <= barBox.right + 1 && el.scrollWidth <= el.clientWidth + 1;
  });
}
function chipsFitHost(host){
  return visibleFilterChips(host).every(chip => chipBoxInside(chip, host) && !chipCrushed(chip, host));
}
function collapseChipLines(host, limit){
  const maxLines = limit || 2;
  const chips = [...host.querySelectorAll("[data-clear], span.chip.on")];
  chips.forEach(chip => { chip.hidden = false; });
  const old = host.querySelector(".chip-more");
  if (old) old.remove();
  if (chipLineCount(host) <= maxLines && chipsFitHost(host)) return;
  const more = ensureMoreChip(host);
  let hidden = 0;
  for (let i = chips.length - 1; i >= 0; i--) {
    chips[i].hidden = true;
    hidden += 1;
    more.textContent = "+" + hidden + " more";
    more.setAttribute("aria-label", hidden + (hidden === 1 ? " more filter" : " more filters") + ". Opens filters.");
    more.title = more.getAttribute("aria-label");
    if (chipLineCount(host) <= maxLines && chipsFitHost(host) && chipBoxInside(more, host)) break;
  }
}
function fitChipBar(){
  const bar = document.getElementById("chipbar");
  const host = document.getElementById("activeChips");
  if (!bar || !host) return;
  const chips = [...host.querySelectorAll("[data-clear], span.chip.on")];
  chips.forEach(chip => { chip.hidden = false; });
  const old = host.querySelector(".chip-more");
  if (old) old.remove();
  bar.classList.remove("stacked", "tight", "compact");
  host.classList.remove("wrap");
  host.scrollLeft = 0;
  setGemLabel(false);
  if (phoneHunt() && !controlRowFits(bar)) {
    setGemLabel(true);
    bar.classList.add("compact");
  }
  const hint = host.querySelector(".filter-hint");
  const overflow = host.scrollWidth > host.clientWidth + 1;
  const hintClip = !!(hint && (hint.scrollWidth > hint.clientWidth + 1 || hint.getBoundingClientRect().right > host.getBoundingClientRect().right + 1));
  const clipped = chips.some(chip => chipCrushed(chip, host));
  const lines = chipLineLimit();
  if (overflow || hintClip || clipped) {
    bar.classList.add("stacked");
    if (lines > 1) host.classList.add("wrap");
  }
  if (chips.length) collapseChipLines(host, lines);
  if (lines > 1 && !cardMeetsFloor()) {
    host.classList.remove("wrap");
    collapseChipLines(host, 1);
  }
  syncChipFade();
}
function protectHuntCard(){
  fitChipBar();
  const prompt = document.getElementById("goalsPrompt");
  if (prompt && !prompt.hidden && !cardMeetsFloor()) {
    prompt.hidden = true;
    fitChipBar();
  }
  const row = document.getElementById("reasonRow");
  if (row && !row.hidden && !cardMeetsFloor()) row.hidden = true;
}
function setGemMode(on){
  const next = !!on;
  if (filters.gem === next) {
    if (next && tab !== "hunt") showTab("hunt");
    return;
  }
  filters.gem = next;
  gemNote = "";
  clearTimeout(gemNoteTimer);
  saveFilters();
  if (tab !== "hunt") showTab("hunt");
  restart();
  announce(next ? "Gemfinder. Hand-picked eras and rarities that fly under the radar." : "Gemfinder is off.");
  if (!document.getElementById("filterSheet").hidden) syncFilterControls();
}
function paintChips(){
  const host = document.getElementById("activeChips");
  const open = document.getElementById("openFilters");
  const reset = document.getElementById("resetFilters");
  const facts = filterFacts();
  const n = facts.length;
  const countText = n > 9 ? "9+" : String(n);
  if (open) open.setAttribute("aria-label", n ? "Filters " + countText + ", " + n + (n === 1 ? " filter active" : " filters active") : "Filters, none active. All physical cards.");
  const badge = document.getElementById("filterCount");
  if (badge) {
    badge.hidden = !n;
    badge.textContent = n > 9 ? "9+" : String(n);
  }
  if (reset) reset.hidden = !n;
  const gem = document.getElementById("gemMode");
  if (gem) {
    gem.classList.toggle("on", !!filters.gem);
    gem.setAttribute("aria-pressed", filters.gem ? "true" : "false");
    gem.onclick = () => setGemMode(!filters.gem);
  }
  if (host) {
    if (!n) host.innerHTML = `<span class="filter-hint">${filters.gem ? "Overlooked holos" : "All physical cards"}</span>`;
    else {
      host.innerHTML = facts.map(f => {
        if (f.locked) return `<span class="chip on" title="Kept by the binder you are filling">${esc(f.label)}</span>`;
        return `<button type="button" class="chip on" data-clear="${esc(f.key)}" title="${esc(f.label)}" aria-label="Clear ${esc(f.label)} filter"><span class="chiplabel">${esc(f.label)}</span><span class="xmark" aria-hidden="true">×</span></button>`;
      }).join("");
      host.querySelectorAll("[data-clear]").forEach(btn => btn.onclick = () => {
        const fact = filterFacts().find(f => f.key === btn.dataset.clear);
        clearFilterKey(btn.dataset.clear);
        saveFilters();
        restart();
        announce((fact ? fact.label : "Filter") + " cleared.");
        const next = document.querySelector("#activeChips [data-clear]:not([hidden])") || document.getElementById("gemMode") || document.getElementById("openFilters");
        if (next) next.focus();
      });
    }
  }
  const find = document.getElementById("cardFind");
  if (find && document.activeElement !== find) find.value = (filters.names || []).length === 1 ? filters.names[0] : "";
  const sheet = document.getElementById("filterSheet");
  const opener = document.getElementById("openFilters");
  if (opener && sheet) opener.setAttribute("aria-expanded", sheet.hidden ? "false" : "true");
  paintGemChrome();
  protectHuntCard();
  if (window.BinderGoalsUI && typeof BinderGoalsUI.paintPrompt === "function") BinderGoalsUI.paintPrompt();
  protectHuntCard();
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(protectHuntCard);
}
function paintContext(){
  const b = discoveryBinder();
  let label = "All cards";
  if (tab === "sets") {
    if (browseMode && browseMode.name) label = browseMode.name;
    else if (browseMode && browseMode.kind === "illustrator") label = "Illustrators";
    else if (browseMode) label = "Pokémon";
    else label = setView ? (setView.name || "Set") : "Sets";
  }
  else if (tab === "binders") {
    if (!binderView) label = "Binders";
    else if (binderView.kind === "wish") label = "Wishlist";
    else if (binderView.kind === "deals") label = "Deals";
    else if (binderView.kind === "movers") label = "Movers";
    else if (binderView.kind === "plan") label = "Buy plan";
    else if (binderView.kind === "secondlook") label = "Second Look";
    else label = (binderState.binders.find(x => x.id === binderView.id) || {}).name || "Binders";
  }
  else if (tab === "daily") label = "Today's Drop";
  else if (tab === "value") label = "Value";
  else if (tab === "dex") label = "Pokédex";
  else if (tab === "rips") label = "Rip";
  else if (moverHunt && moverCardsLeft()) label = "Movers";
  else if (b) label = b.name;
  else if (filters.gem && filters.set) label = "Gemfinder · " + (setName(filters.set) || "Set");
  else if (filters.gem) label = "Gemfinder";
  else if (filters.set) label = setName(filters.set);
  else if ((filters.names || []).length) label = namesLabel();
  else if (filters.artist) label = filters.artist;
  else if (filters.type) label = filters.type;
  else if (filters.rarities.length === 1) label = filters.rarities[0];
  else if (filters.rarities.length) label = filters.rarities.length + " rarities";
  else if (filters.era) label = eraLabel(filters.era);
  else if (filters.pricePreset || filters.min != null || filters.max != null) label = priceLabel();
  else if (filters.graded) label = "Graded only";
  const context = document.getElementById("context");
  context.textContent = label;
  context.title = label;
  if (tab === "hunt") context.setAttribute("aria-label", "Open filters. Showing " + label);
  else if (tab === "sets" && browseMode && browseMode.name) context.setAttribute("aria-label", label + ", " + (browseMode.kind === "illustrator" ? "All illustrators" : "All Pokémon"));
  else if (tab === "sets" && browseMode) context.setAttribute("aria-label", label + ", Back to sets");
  else if (tab === "sets" && setView) context.setAttribute("aria-label", label + ", back to all sets");
  else if (tab === "binders" && binderView) context.setAttribute("aria-label", label + ". Back to binders");
  else if (tab === "rips" && window.BinderRipsUI && BinderRipsUI.inPack && BinderRipsUI.inPack()) context.setAttribute("aria-label", "Rip. Back to packs");
  else context.setAttribute("aria-label", label);
  paintRail();
  paintSide();
}
/* On a desktop, an open binder takes the side panel's room too. The panel
   comes back as soon as a card's details are opened. */
function syncReadingWide(){
  const bookOpen = binderView && binderView.kind !== "deals" && binderView.kind !== "movers" && binderView.kind !== "plan";
  shell.classList.toggle("reading-wide", wide() && tab === "binders" && !!bookOpen && !profilePinned);
}
function paintSide(){
  syncReadingWide();
  if (!wide() || profilePinned) return;
  if (tab === "sets") renderSetSide();
  else if (tab === "binders") renderBinderSide();
  else if (tab === "daily") renderDailySide();
  else if (tab === "value") renderValueSide();
  else if (tab === "dex") renderDexSide();
  else if (tab === "rips") renderRipsSide();
  else paintDeckSummary(currentTop());
}
function setSideStats(){
  if (!setView) return null;
  const metaSet = (meta.sets || []).find(s => s.id === setView.id) || null;
  const saved = wishInSet(setView.id);
  const loaded = (setView.cards || []).length;
  const total = (metaSet ? setTotal(metaSet) : 0) || loaded;
  const owned = clampedOwned(countOwnedInSet(setView.id, setView.cards), total);
  const pct = total ? Math.max(0, Math.min(100, Math.round((saved / total) * 100))) : null;
  return { name:setView.name || "Set", saved, owned, total, pct, release:setView.release || "" };
}
function renderSetSide(){
  if (browseMode) { renderBrowseSide(); return; }
  const stats = setSideStats();
  const key = stats ? "set:" + setView.id + ":" + stats.saved + ":" + stats.owned + ":" + stats.total : "sets:" + ((meta.sets || []).length) + ":" + wish.length;
  if (key === sideKey && profileEl.querySelector("[data-side='sets']")) return;
  sideKey = key;
  summaryId = "";
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  if (!stats) {
    const n = (meta.sets || []).length;
    profileEl.innerHTML = `<div class="profile-scroll" data-side="sets"><p class="eyebrow">Sets</p><h2 class="pname" id="profileTitle">Browse sets</h2><p class="fine">${n ? n + " sets, grouped by era." : "The catalog is still loading."}</p><p class="fine">Open a set to swipe it, or flip through its pages. Saved cards from that set show up here.</p></div>`;
    return;
  }
  const count = stats.total ? stats.saved + " / " + stats.total : String(stats.saved);
  const fine = (stats.total ? "On your wishlist" : "On your wishlist so far") + (stats.owned ? " · " + stats.owned + " owned" : "");
  profileEl.innerHTML = `<div class="profile-scroll" data-side="sets"><p class="eyebrow">Set</p><h2 class="pname" id="profileTitle">${esc(stats.name)}</h2><div class="side-progress">${ringMarkup(stats.saved, stats.total)}<div><p class="market-price">${esc(count)}</p><p class="fine">${esc(fine)}</p></div></div>${stats.release ? `<p class="fine">${esc(stats.release)}</p>` : ""}</div>`;
}
function binderSideKey(){
  if (!binderView) return "shelf:" + wish.length + ":" + binderState.binders.length + ":" + ownedIds.size + ":" + watchDropCount(wish);
  if (binderView.kind === "wish") return "wish:" + wish.length + ":" + ownedIds.size;
  if (binderView.kind === "movers") return "movers";
  if (binderView.kind === "plan") return "plan";
  if (binderView.kind === "secondlook") return "secondlook";
  const b = binderState.binders.find(x => x.id === binderView.id);
  const theme = b ? themeOf(b) : null;
  return "binder:" + binderView.id + ":" + ((b && b.cards) || []).length + ":" + ownedIds.size + ":" + (b ? b.name : "") + ":" + (b ? b.color : "") + ":" + (theme ? theme.kind + theme.setId + theme.type + theme.name : "") + ":" + (b && binderState.discoveryId === b.id ? "1" : "0");
}
function binderSideMeter(list){
  const p = progressOf(list);
  const val = valueOf(list || []);
  const money = val == null ? "" : priceText(val, "USD");
  return `<div class="side-progress">${ringMarkup(p.owned, p.total)}<div><p class="market-price">${esc(p.total ? p.owned + " / " + p.total : "0")}</p><p class="fine">${esc(p.label)}${money ? " · " + esc(money) : ""}</p></div></div>`;
}
function binderSideRow(name, list, color){
  const p = progressOf(list);
  const val = valueOf(list || []);
  const money = val == null ? "" : priceText(val, "USD");
  const dropped = name === "Wishlist" ? droppedCount(list) : 0;
  const tint = coverColor(color, true);
  return `<div class="rail-binder"${tint ? ` style="--cover:${tint}"` : ""}><span class="rail-binder-copy"><b>${esc(name)}</b><span class="fine">${esc(p.label)}${money ? " · " + esc(money) : ""}${dropped ? " · " + dropped + " dropped" : ""}</span></span>${ringMarkup(p.owned, p.total)}</div>`;
}
function renderBinderSide(){
  const key = binderSideKey();
  if (key === sideKey && profileEl.querySelector("[data-side='binders']")) return;
  sideKey = key;
  summaryId = "";
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  if (!binderView) {
    /* The shelf already lists the binders, so the side panel answers what
       a collector checks next: what got cheaper and what is worth most. */
    const mini = (card, extra) => {
      const art = artUrls(card, false)[0];
      return `<button type="button" class="side-card" data-side-card="${esc(card.id)}">${art ? `<img alt="" src="${esc(art)}" loading="lazy" onerror="this.remove()">` : `<span class="side-art"></span>`}<span class="side-copy"><b>${esc(card.name || "Card")}</b><span class="fine">${esc([card.set, card.number ? "#" + card.number : ""].filter(Boolean).join(" · "))}</span></span><span class="side-val">${extra}</span></button>`;
    };
    const drops = wish.map(c => ({ c, d: priceDrop(c) })).filter(x => x.d).sort((x, y) => y.d.pct - x.d.pct).slice(0, 4);
    const top = wish.map(c => ({ c, v: usdOf(c) })).filter(x => x.v > 0).sort((x, y) => y.v - x.v).slice(0, 3);
    const val = valueOf(wish);
    const since = watchSinceLine(wish);
    profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Your hunt</p><h2 class="pname" id="profileTitle">${wish.length ? wish.length === 1 ? "1 card saved" : wish.length + " cards saved" : "Nothing saved yet"}</h2>${val ? `<p class="market-price">${esc(priceText(val, "USD"))}</p><p class="fine">What your wishlist costs at today's raw prices.</p>` : `<p class="fine">Swipe right on a card in Hunt and it lands on your wishlist.</p>`}${since ? `<p class="fine">${esc(since)}</p>` : ""}
      ${drops.length ? `<h3 class="side-h">Cheaper than ${DROP_WINDOW_DAYS} days ago</h3><div class="side-cards">${drops.map(x => mini(x.c, `<span class="drop-badge">↓${esc(String(x.d.shown))}%</span>`)).join("")}</div>` : ""}
      ${top.length ? `<h3 class="side-h">Biggest hunts</h3><div class="side-cards">${top.map(x => mini(x.c, esc(priceText(x.v, "USD")))).join("")}</div>` : ""}
    </div>`;
    profileEl.querySelectorAll("[data-side-card]").forEach(btn => btn.onclick = () => {
      const card = wish.find(c => c.id === btn.dataset.sideCard);
      if (card) openProfile(card);
    });
    return;
  }
  if (binderView.kind === "deals") {
    profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Deals</p><h2 class="pname" id="profileTitle">Worth a look</h2><p class="fine">Wishlist cards at or below a target, or down at least 10% since you saved that target. Prices come from the cached file.</p><p class="fine">Open a wishlisted card and set Alert me at a price. The suggestion starts about 10% under the cached market.</p></div>`;
    return;
  }
  if (binderView.kind === "movers") {
    profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Market movers</p><h2 class="pname" id="profileTitle">Check back</h2><p class="fine">Risers and fallers from the cached history. Seven and thirty days both end on each card's latest saved price.</p><p class="fine">Swipe the movers to hunt that list. When it runs out, the usual hunt continues.</p></div>`;
    return;
  }
  if (binderView.kind === "plan") {
    profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Buy plan</p><h2 class="pname" id="profileTitle">One card at a time</h2><p class="fine">Pick a monthly number and stick with it. Wishlist cards that fit what's left show up with the cached price.</p><p class="fine">I bought it marks the card as yours and moves the ring. A card with no cached price waits on the list.</p></div>`;
    return;
  }
  if (binderView.kind === "secondlook") {
    profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Second Look</p><h2 class="pname" id="profileTitle">Passed cards</h2><p class="fine">Cards you passed in Hunt stay here, so you can rescue one later. Prices come from the cached file. A drop since you passed shows only when both prices are known.</p></div>`;
    return;
  }
  if (binderView.kind === "wish") {
    const dropped = droppedCount(wish);
    profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Wishlist</p><h2 class="pname" id="profileTitle">Saved cards</h2>${binderSideMeter(wish)}<p class="fine">${wish.length === 1 ? "1 card saved." : wish.length + " cards saved."}${dropped ? " " + dropped + " dropped." : ""}</p></div>`;
    return;
  }
  const binder = binderState.binders.find(x => x.id === binderView.id);
  if (!binder) {
    profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Binders</p><h2 class="pname" id="profileTitle">Binder</h2><p class="fine">This binder is gone.</p></div>`;
    return;
  }
  const pages = Math.max(1, Math.ceil(((binder.cards || []).length || 1) / 9));
  const theme = themeOf(binder);
  const themeBit = theme.kind !== "none" ? themeLabel(theme) : "Any card";
  const huntBit = binderState.discoveryId === binder.id ? "Hunt saves into this binder and your wishlist." : "Swipe to discover saves into this binder and your wishlist.";
  profileEl.innerHTML = `<div class="profile-scroll" data-side="binders"><p class="eyebrow">Binder</p><h2 class="pname" id="profileTitle">${esc(binder.name)}</h2>${binderSideMeter(binder.cards)}<p class="fine">${esc(themeBit)} · ${(binder.cards || []).length} cards · ${pages} ${pages === 1 ? "page" : "pages"}</p><p class="fine">${esc(huntBit)}</p></div>`;
}
function renderDailySide(){
  const model = typeof window.dailySideModel === "function" ? window.dailySideModel() : null;
  const n = model && model.n ? model.n : 0;
  const streak = model ? model.streak : 0;
  const best = model ? model.best : 0;
  const countdown = model && model.countdown ? model.countdown : "Next drop is in";
  const done = !!(model && model.done);
  const solved = !!(model && model.solved);
  const guesses = model && model.guesses ? model.guesses : 0;
  const key = ["daily", n, streak, best, done ? 1 : 0, solved ? 1 : 0, guesses, model && model.ready ? 1 : 0, model && model.empty ? 1 : 0].join(":");
  if (key === sideKey && profileEl.querySelector("[data-side='daily']")) {
    const count = document.getElementById("dailySideCount");
    if (count && count.textContent !== countdown) count.textContent = countdown;
    return;
  }
  sideKey = key;
  summaryId = "";
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  let result = `<p class="fine">Opening today's drop…</p>`;
  if (model && model.ready && model.empty) result = `<p class="fine">No priced card for today.</p>`;
  else if (model && model.ready && done) result = `<p class="market-price">${esc(priceText(model.price, "USD"))}</p><p class="fine">${solved ? "You landed it." : "That's the raw price."} Same number for everyone.</p>`;
  else if (model && model.ready) result = `<p class="fine">${guesses ? guesses + " of 3 guesses in. " : ""}The price stays sealed until the round ends.</p>`;
  profileEl.innerHTML = `<div class="profile-scroll" data-side="daily"><p class="eyebrow">Daily</p><h2 class="pname" id="profileTitle">${n ? "Drop #" + esc(String(n)) : "Today's drop"}</h2><div class="daily-side"><div class="stat"><span>Streak</span><b>${esc(String(streak))}</b></div><div class="stat"><span>Best</span><b>${esc(String(best))}</b></div></div><p class="fine" id="dailySideCount">${esc(countdown)}</p>${result}</div>`;
}
/* The Binders tab carries the wishlist count, so a right swipe visibly lands
   somewhere. The count bumps when it grows. */
let tabWishShown = -1;
function paintTabCount(){
  const n = wish.length;
  const grew = tabWishShown >= 0 && n > tabWishShown;
  tabWishShown = n;
  document.querySelectorAll('.tabbtn[data-tab="binders"]').forEach(btn => {
    let badge = btn.querySelector(".tabcount");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "tabcount";
      badge.setAttribute("aria-hidden", "true");
      btn.append(badge);
    }
    badge.textContent = n > 99 ? "99+" : String(n);
    badge.hidden = !n;
    if (grew && !reduceMotion()) {
      badge.classList.remove("bump");
      void badge.offsetWidth;
      badge.classList.add("bump");
    }
  });
}
function paintRail(){
  paintTabCount();
  const count = document.getElementById("railWishCount");
  const host = document.getElementById("railBinders");
  const wishBtn = document.getElementById("railWish");
  if (!count || !host || !wishBtn) return;
  count.textContent = String(wish.length);
  const watchLabel = watchCountText(wish);
  let note = wishBtn.querySelector(".watch-note");
  const copy = wishBtn.querySelector(":scope > span");
  if (watchLabel && copy) {
    if (!note) {
      note = document.createElement("span");
      note.className = "fine watch-note";
      copy.append(note);
    }
    note.textContent = watchLabel;
  } else if (note) note.remove();
  const dropped = droppedCount(wish);
  let mark = wishBtn.querySelector(".drop-badge");
  if (dropped) {
    if (!mark) {
      mark = document.createElement("span");
      mark.className = "drop-badge drop-count";
      wishBtn.append(mark);
    }
    mark.textContent = "Dropped " + dropped;
    mark.hidden = false;
  } else if (mark) mark.remove();
  let cardsNote = wishBtn.querySelector(".watch-sr");
  if (!cardsNote) {
    cardsNote = document.createElement("span");
    cardsNote.className = "sr-only watch-sr";
    wishBtn.append(cardsNote);
  }
  cardsNote.textContent = wish.length === 1 ? "1 card" : wish.length + " cards";
  wishBtn.removeAttribute("aria-label");
  host.replaceChildren();
  const binders = (binderState && binderState.binders) || [];
  if (!binders.length) {
    const empty = document.createElement("p");
    empty.className = "fine";
    empty.textContent = "No binders yet.";
    host.append(empty);
    return;
  }
  binders.slice(0, 5).forEach(b => {
    const p = progressOf(b.cards);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "rail-binder";
    btn.style.setProperty("--cover", coverColor(b.color));
    const hunting = binderState.discoveryId === b.id;
    if (hunting) btn.classList.add("is-hunting");
    const fine = (hunting ? "Hunting · " : "") + p.label;
    const shown = ringShown(p.owned, p.total);
    btn.setAttribute("aria-label", [b.name, fine, shown].join(", "));
    btn.innerHTML = `<span class="rail-binder-copy"><b>${esc(b.name)}</b> <span class="fine">${esc(fine)}</span></span> ${ringMarkup(p.owned, p.total)}`;
    btn.onclick = () => { binderView = { kind:"binder", id:b.id }; flipPage = 0; binderOpenAnim = true; if (settings.haptics) haptic(10); showTab("binders"); };
    host.append(btn);
  });
  if (binders.length > 5) {
    const more = document.createElement("p");
    more.className = "fine";
    more.textContent = (binders.length - 5) + " more in Binders";
    host.append(more);
  }
}
function paintDiscovery(){
  const b = discoveryBinder();
  const el = document.getElementById("discovery");
  if (!el) return;
  el.hidden = !b || tab !== "hunt";
  if (b) {
    const name = document.getElementById("discoveryName");
    const theme = document.getElementById("discoveryTheme");
    if (name) name.textContent = b.name;
    const t = themeOf(b);
    if (theme) theme.textContent = (t.kind !== "none" ? themeLabel(t) + " · " : "") + "Also on your wishlist";
    const share = document.getElementById("shareDiscovery");
    if (share) share.setAttribute("aria-label", "Share " + b.name);
    el.style.setProperty("--cover", coverColor(b.color));
  }
  syncActs();
}
function stopDiscoveryHunt(){
  const b = discoveryBinder();
  if (window.BinderThemes) BinderThemes.switchActive(binderState, "");
  else binderState.discoveryId = "";
  saveBinders();
  if (b) {
    const patch = themePatch(b);
    if (patch.set) filters.set = "";
    if (patch.type) filters.type = "";
    if (patch.names.length) filters.names = [];
  }
  saveFilters();
  paintDiscovery();
  restart();
}
function loadStyle(href){
  return new Promise((resolve, reject) => {
    if (document.querySelector('link[rel="stylesheet"][href="' + href + '"]')) { resolve(); return; }
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => resolve();
    link.onerror = () => { link.remove(); reject(new Error(href)); };
    document.head.appendChild(link);
  });
}
function loadScript(src){
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => { s.remove(); reject(new Error(src)); };
    document.head.appendChild(s);
  });
}
let chaseAssets = null;
let pageIdeasAssets = null;
let relatedAssets = null;
function ensureChase(){
  if (window.BinderChaseUI) return Promise.resolve(window.BinderChaseUI);
  if (!chaseAssets) {
    chaseAssets = loadStyle("css/chase.css").then(() => loadScript("js/chase.js")).then(() => loadScript("js/chase-ui.js")).then(() => window.BinderChaseUI);
    chaseAssets.catch(() => { chaseAssets = null; });
  }
  return chaseAssets;
}
function ensurePageIdeas(){
  if (window.BinderPageIdeasUI) return Promise.resolve(window.BinderPageIdeasUI);
  if (!pageIdeasAssets) {
    pageIdeasAssets = loadStyle("css/page-ideas.css").then(() => loadScript("js/page-ideas.js")).then(() => loadScript("js/page-ideas-ui.js")).then(() => window.BinderPageIdeasUI);
    pageIdeasAssets.catch(() => { pageIdeasAssets = null; });
  }
  return pageIdeasAssets;
}
let secondLookCore = null;
let secondLookAssets = null;
let secondLookPending = [];
function ensureSecondLookCore(){
  if (window.BinderSecondLook) return Promise.resolve(window.BinderSecondLook);
  if (!secondLookCore) {
    secondLookCore = loadScript("js/second-look.js").then(() => window.BinderSecondLook);
    secondLookCore.catch(() => { secondLookCore = null; });
  }
  return secondLookCore;
}
function ensureSecondLook(){
  if (window.BinderSecondLookUI && window.BinderSecondLook) return Promise.resolve(window.BinderSecondLookUI);
  if (!secondLookAssets) {
    secondLookAssets = loadStyle("css/second-look.css").then(() => ensureSecondLookCore()).then(() => loadScript("js/second-look-ui.js")).then(() => window.BinderSecondLookUI);
    secondLookAssets.catch(() => { secondLookAssets = null; });
  }
  return secondLookAssets;
}
function passedImage(card){
  const urls = knownArt(card);
  return (urls && urls[0]) || card.thumb || card.img || "";
}
function passedRecord(card){
  if (!card || !card.id) return null;
  return {
    id: card.id,
    name: card.name || "Card",
    set: card.set || "",
    img: passedImage(card),
    price: usdOf(card),
    at: Date.now()
  };
}
function flushSecondLookPending(){
  if (!window.BinderSecondLook) return;
  const jobs = secondLookPending;
  secondLookPending = [];
  jobs.forEach(job => {
    try {
      if (job.op === "remember" && job.rec) BinderSecondLook.remember(localStorage, job.rec, job.rec.at);
      else if (job.op === "forget" && job.id) BinderSecondLook.forget(localStorage, job.id);
      else if (job.op === "clear") BinderSecondLook.clear(localStorage);
    } catch (e) {}
  });
  paintSecondLookBadge();
}
function queueSecondLook(job){
  if (window.BinderSecondLook) {
    secondLookPending.push(job);
    flushSecondLookPending();
    return;
  }
  secondLookPending.push(job);
  ensureSecondLookCore().then(flushSecondLookPending).catch(() => {});
}
function notePassed(card){
  const rec = passedRecord(card);
  if (!rec) return;
  queueSecondLook({ op:"remember", rec });
}
function forgetPassed(id){
  if (!id) return;
  queueSecondLook({ op:"forget", id });
}
function secondLookPrice(id){
  if (!id || !scrydex.ready) return null;
  const rec = scrydex.cards[id];
  if (!rec || rec.missing) return null;
  const lib = rawPriceLib();
  const quote = lib && lib.headline ? lib.headline(rec) : null;
  return quote && pos(quote.price) ? pos(quote.price) : null;
}
function secondLookCheaperCount(){
  if (!window.BinderSecondLook) return 0;
  try {
    return BinderSecondLook.cheaperCount(BinderSecondLook.read(localStorage), secondLookPrice);
  } catch (e) { return 0; }
}
function paintSecondLookBadge(){
  const btn = document.getElementById("openSecondLook");
  if (!btn) return;
  const n = secondLookCheaperCount();
  const label = window.BinderSecondLook ? BinderSecondLook.cheaperLabel(n) : "";
  let badge = btn.querySelector("[data-second-look-count]");
  if (!label) {
    if (badge) badge.remove();
    return;
  }
  if (!badge) {
    badge = document.createElement("span");
    badge.className = "drop-badge";
    badge.setAttribute("data-second-look-count", "1");
    btn.append(badge);
  }
  badge.hidden = false;
  badge.textContent = label;
}
function scheduleSecondLook(){
  const run = () => {
    ensureSecondLookCore().then(() => {
      flushSecondLookPending();
      if (tab === "binders") {
        if (binderView && binderView.kind === "secondlook") renderBinders();
        else paintSecondLookBadge();
      }
    }).catch(() => {});
  };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2200 });
  else setTimeout(run, 900);
}
let welcomeBackAssets = null;
function ensureWelcomeBack(){
  if (window.BinderWelcomeBackUI) return Promise.resolve(window.BinderWelcomeBackUI);
  if (!welcomeBackAssets) {
    welcomeBackAssets = loadStyle("css/welcome-back.css")
      .then(() => loadScript("js/price-watch.js"))
      .then(() => ensureSecondLookCore())
      .then(() => loadScript("js/goals.js"))
      .then(() => loadScript("js/welcome-back.js"))
      .then(() => loadScript("js/welcome-back-ui.js"))
      .then(() => window.BinderWelcomeBackUI);
    welcomeBackAssets.catch(() => { welcomeBackAssets = null; });
  }
  return welcomeBackAssets;
}
function scheduleWelcomeBack(){
  const run = () => { ensureWelcomeBack().catch(() => {}); };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2600 });
  else setTimeout(run, 1100);
}
function ensureRelated(){
  if (window.BinderRelatedUI) return Promise.resolve(window.BinderRelatedUI);
  if (!relatedAssets) {
    relatedAssets = loadStyle("css/related.css").then(() => loadScript("js/related.js")).then(() => loadScript("js/related-ui.js")).then(() => {
      const ui = window.BinderRelatedUI;
      if (ui && profileCard && profileEl && !profileEl.hidden) {
        try { ui.mount(profileCard); } catch (e) {}
      }
      return ui;
    });
    relatedAssets.catch(() => { relatedAssets = null; });
  }
  return relatedAssets;
}
let compareAssets = null;
function compareCount(){
  try {
    const raw = JSON.parse(localStorage.getItem("bh.compare.v1") || "null");
    const cards = raw && Array.isArray(raw.cards) ? raw.cards : [];
    return cards.length;
  } catch (e) { return 0; }
}
function compareSnapshot(card){
  if (!card || !card.id) return null;
  return {
    id: card.id,
    name: card.name || "Card",
    set: card.set || "",
    setId: card.setId || "",
    number: card.number || card.localId || "",
    rarity: card.rarity && card.rarity !== "—" ? card.rarity : "",
    artist: card.artist || "",
    img: card.img || card.image || "",
    thumb: card.thumb || card.img || ""
  };
}
function compareFacts(card){
  const id = card && card.id;
  const full = (id && cardCache.get(id)) || card || {};
  const rec = id ? scryRecord({ id }) : null;
  const quote = rec && window.BinderRawPrice ? BinderRawPrice.headline(rec) : (id ? cacheHeadline({ id }) : null);
  const variant = full.variants ? selectedVariant(full) : (quote ? { key: quote.variant, market: quote.price } : null);
  const shown = full.variants ? printingMoney(full, selectedVariant(full)) : null;
  const price = (quote && pos(quote.price)) || (shown && shown.currency === "USD" ? pos(shown.amount) : null) || pos(usdOf(full));
  let moves = { "7d": null, "30d": null, "90d": null };
  if (id && priceHistoryReady && priceHistoryFile && window.BinderPriceHistory && quote) {
    const entry = Object.prototype.hasOwnProperty.call(priceHistoryFile.cards, id) ? priceHistoryFile.cards[id] : null;
    const names = entry && typeof entry === "object" ? Object.keys(entry) : [];
    const name = names.length ? chosenVariant(names, quote.variant) : "";
    const packed = entry && name ? entry[name] : null;
    const points = packed ? BinderPriceHistory.unpack(packed) : [];
    moves = BinderPriceHistory.movesFor(points);
  } else if (full.variants) {
    moves = historyModel(full).moves || moves;
  }
  let psa10 = null;
  let psa9 = null;
  if (rec && quote) {
    const gradedNames = [...new Set((rec.graded || []).map(p => p && p.variant).filter(Boolean))];
    const gradedName = gradedNames.length ? chosenVariant(gradedNames, quote.variant) : "";
    const rows = gradedName ? (rec.graded || []).filter(p => p && p.variant === gradedName && p.company === "PSA") : [];
    const ten = rows.find(p => String(p.grade) === "10");
    const nine = rows.find(p => String(p.grade) === "9");
    psa10 = ten ? pos(ten.market) : null;
    psa9 = nine ? pos(nine.market) : null;
  }
  const targets = window.BinderTargets ? BinderTargets.read(localStorage) : {};
  const target = id && targets[id] ? targets[id].price : null;
  return {
    price,
    updated: id ? priceUpdatedLabel({ id }) : "",
    moves,
    psa10,
    psa9,
    target,
    owned: !!(id && ownedIds.has(id)),
    wish: !!(id && wish.some(item => item.id === id)),
    set: full.set || card.set || "",
    rarity: (full.rarity && full.rarity !== "—" ? full.rarity : "") || (card.rarity || ""),
    artist: full.artist || card.artist || (rec && rec.illustrator) || ""
  };
}
function mountCompare(){
  if (!window.BinderCompareUI) return null;
  window.BinderCompareUI.mount({
    storage: localStorage,
    announce,
    toast: showToast,
    facts: compareFacts,
    openProfile: card => openProfile(cardCache.get(card.id) || card)
  });
  return window.BinderCompareUI;
}
function compareDataReady(){
  return Promise.all([
    ensurePriceHistory(),
    ensureTargets().catch(() => null),
    typeof loadScrydex === "function" ? loadScrydex() : Promise.resolve()
  ]);
}
let mostWantedAssets = null;
function mostWantedHooks(){
  return {
    storage: localStorage,
    announce,
    haptic: () => { if (settings.haptics) haptic(8); },
    wish: () => wish,
    priceOf: usdOf,
    openCard: card => openProfile(cardCache.get(card.id) || card),
    paintContext,
    backShelf: () => { binderView = null; wishWatch = false; wishWanted = false; renderBinders(); },
    backWish: () => { wishWanted = false; wishWatch = false; renderBinders(); const again = document.getElementById("mostWanted"); if (again) again.focus(); },
    openWatch: () => { wishWanted = false; wishWatch = true; renderBinders(); const again = document.getElementById("watchDrops"); if (again) again.focus(); }
  };
}
function mountMostWanted(){
  if (!window.BinderMostWantedUI) return null;
  window.BinderMostWantedUI.mount(mostWantedHooks());
  return window.BinderMostWantedUI;
}
function ensureMostWanted(){
  if (window.BinderMostWantedUI && window.BinderMostWanted) {
    pruneMostWanted();
    return Promise.resolve(mountMostWanted());
  }
  if (!mostWantedAssets) {
    mostWantedAssets = loadStyle("css/mostwanted.css")
      .then(() => loadScript("js/mostwanted.js"))
      .then(() => loadScript("js/mostwanted-ui.js"))
      .then(() => { pruneMostWanted(); return mountMostWanted(); });
    mostWantedAssets.catch(() => { mostWantedAssets = null; });
  }
  return mostWantedAssets.then(() => mountMostWanted());
}
function openMostWanted(){
  wishWanted = true;
  wishWatch = false;
  if (!(binderView && binderView.kind === "wish")) binderView = { kind:"wish" };
  return ensureMostWanted().then(() => {
    renderBinders();
    const title = document.getElementById("wantedTitle");
    if (title) title.setAttribute("tabindex", "-1");
    if (title) title.focus();
  }).catch(() => null);
}
function ensureCompare(){
  if (window.BinderCompareUI && window.BinderCompare) {
    return compareDataReady().then(() => mountCompare());
  }
  if (!compareAssets) {
    compareAssets = loadStyle("css/compare.css")
      .then(() => loadScript("js/compare.js"))
      .then(() => loadScript("js/compare-ui.js"))
      .then(() => compareDataReady())
      .then(() => mountCompare());
    compareAssets.catch(() => { compareAssets = null; });
  }
  return compareAssets.then(() => compareDataReady().then(() => mountCompare()));
}
function openCompare(from){
  return ensureCompare().then(ui => {
    if (!ui) return null;
    ui.open(from || document.activeElement);
    const ids = window.BinderCompare ? BinderCompare.read(localStorage).cards.map(card => card.id) : [];
    Promise.all(ids.map(id => hydrate({ id }).catch(() => null))).then(() => {
      if (ui.isOpen()) ui.paint();
    });
    return ui;
  }).catch(() => null);
}
function addToCompare(card){
  const snap = compareSnapshot(cardCache.get(card && card.id) || card);
  if (!snap) return Promise.resolve(null);
  return ensureCompare().then(ui => ui ? ui.addCard(snap) : null).catch(() => null);
}
function scheduleCompare(){
  if (compareCount() < 1) return;
  const run = () => { ensureCompare().catch(() => {}); };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2400 });
  else setTimeout(run, 1000);
}
let valueAssets = null;
let dexAssets = null;
let ripsAssets = null;
function ensureRipsView(){
  const host = document.getElementById("ripsScroll");
  if (!host) return;
  if (window.BinderRipsUI) { window.BinderRipsUI.open(host); return; }
  host.innerHTML = `<p class="rip-wait" role="status">Shuffling a pack…</p>`;
  if (!ripsAssets) ripsAssets = loadStyle("css/rips.css").then(() => loadScript("js/rips.js")).then(() => loadScript("js/rips-ui.js"));
  ripsAssets.then(() => {
    if (tab === "rips" && window.BinderRipsUI) window.BinderRipsUI.open(host);
  }).catch(() => {
    ripsAssets = null;
    if (tab === "rips" && host) host.innerHTML = `<p class="empty-state">The pack table didn't load. Try Rip again in a moment.</p>`;
  });
}
function ensureDexView(){
  const host = document.getElementById("dexScroll");
  if (!host) return;
  if (window.BinderDexUI) { window.BinderDexUI.open(host); return; }
  host.innerHTML = `<p class="dex-wait" role="status">Opening the Pokédex…</p>`;
  if (!dexAssets) dexAssets = loadScript("js/dex.js").then(() => loadScript("js/dex-ui.js"));
  dexAssets.then(() => {
    if (tab === "dex" && window.BinderDexUI) window.BinderDexUI.open(host);
  }).catch(() => {
    dexAssets = null;
    if (tab === "dex" && host) host.innerHTML = `<p class="empty-state">The Pokédex didn't load. Try the Dex tab again in a moment.</p>`;
  });
}
function ensureValueView(){
  const host = document.getElementById("valueScroll");
  if (!host) return;
  if (window.BinderValueUI && window.BinderMilestonesUI) { window.BinderValueUI.open(host); return; }
  host.innerHTML = `<p class="value-wait" role="status">Adding up cached prices…</p>`;
  if (!valueAssets) valueAssets = Promise.all([
    loadScript("js/value.js").then(() => loadScript("js/value-ui.js")),
    ensureMilestones(),
    ensureGoals()
  ]);
  valueAssets.then(() => {
    if (tab === "value" && window.BinderValueUI) window.BinderValueUI.open(host);
  }).catch(() => {
    valueAssets = null;
    if (tab === "value" && host) host.innerHTML = `<p class="empty-state">The value view didn't load. Try the Value tab again in a moment.</p>`;
  });
}
function renderDexSide(){
  const summary = window.BinderDexUI && window.BinderDexUI.summaryText ? window.BinderDexUI.summaryText() : "Reading the saved catalog.";
  const key = "dex:" + summary;
  if (key === sideKey && profileEl.querySelector("[data-side='dex']")) return;
  sideKey = key;
  summaryId = "";
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  profileEl.innerHTML = `<div class="profile-scroll" data-side="dex"><p class="eyebrow">Pokédex</p><h2 class="pname" id="profileTitle">Your Pokédex</h2><p class="fine">${esc(summary)}</p><p class="fine">Full color means you own a card. A rose outline means it is only on the wishlist. Grey means it is still out there. Tap a Pokémon to open its cards.</p></div>`;
}
function renderRipsSide(){
  const text = window.BinderRipsUI && BinderRipsUI.sideText ? BinderRipsUI.sideText() : "Tear open a pack made from cards already saved in this browser.";
  const key = "rips:" + text;
  if (key === sideKey && profileEl.querySelector("[data-side='rips']")) return;
  sideKey = key;
  summaryId = "";
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  profileEl.innerHTML = `<div class="profile-scroll" data-side="rips"><p class="eyebrow">Rip a pack</p><h2 class="pname" id="profileTitle">Just for fun</h2><p class="fine">${esc(text)}</p><p class="fine">Not real pull rates. A price is the cached raw near-mint number. A card without one says Bulk, or No price yet when it is a rare.</p></div>`;
}
function renderValueSide(){
  if (sideKey === "value" && profileEl.querySelector("[data-side='value']")) return;
  sideKey = "value";
  summaryId = "";
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  profileEl.innerHTML = `<div class="profile-scroll" data-side="value"><p class="eyebrow">Collection value</p><h2 class="pname" id="profileTitle">What you hold</h2><p class="fine">Raw near-mint prices from the saved history. A card with no price is counted, and it stays out of the total.</p><p class="fine">Seven-day and thirty-day changes use that same cached history. Since your last visit stays in this browser.</p></div>`;
}
function showTab(name){
  closeShowcase();
  tab = name;
  document.getElementById("viewHunt").hidden = name !== "hunt";
  document.getElementById("viewSets").hidden = name !== "sets";
  document.getElementById("viewBinders").hidden = name !== "binders";
  const dailyView = document.getElementById("viewDaily");
  if (dailyView) dailyView.hidden = name !== "daily";
  const valueView = document.getElementById("viewValue");
  if (valueView) valueView.hidden = name !== "value";
  const dexView = document.getElementById("viewDex");
  if (dexView) dexView.hidden = name !== "dex";
  const ripsView = document.getElementById("viewRips");
  if (ripsView) ripsView.hidden = name !== "rips";
  document.querySelectorAll("[data-tab]").forEach(btn => btn.setAttribute("aria-current", btn.dataset.tab === name ? "page" : "false"));
  if (wide()) { profilePinned = false; profileCard = null; pinnedTopId = ""; summaryId = ""; sideKey = ""; }
  if (name === "sets") {
    renderSets();
    ensurePageIdeas().then(() => { if (tab === "sets") renderSets(); }).catch(() => {});
  }
  if (name === "binders") {
    loadStyle("css/import.css").catch(() => {});
    loadStyle("css/price-watch.css").catch(() => {});
    loadStyle("css/second-look.css").catch(() => {});
    ensureSecondLookCore().then(() => { if (tab === "binders") { flushSecondLookPending(); if (!binderView || binderView.kind === "secondlook") renderBinders(); else paintSecondLookBadge(); } }).catch(() => {});
    renderBinders();
  }
  if (name === "daily" && typeof window.renderDaily === "function") window.renderDaily();
  if (name === "value") ensureValueView();
  if (name === "dex") ensureDexView();
  if (name === "rips") ensureRipsView();
  paintContext(); paintDiscovery();
  if (typeof window.paintDailyBadge === "function") window.paintDailyBadge();
  if (name === "hunt") {
    renderDeck();
    if (window.BinderGoalsUI && typeof BinderGoalsUI.paintPrompt === "function") BinderGoalsUI.paintPrompt();
  }
  if (name === "value" && window.BinderGoalsUI && typeof BinderGoalsUI.refresh === "function") BinderGoalsUI.refresh();
}

function openSheet(id, anchor){
  const sheet = document.getElementById(id);
  sheet.hidden = false;
  sheet.classList.toggle("popover", wide() && id === "filterSheet");
  if (wide() && id === "filterSheet" && anchor) {
    const r = anchor.getBoundingClientRect();
    let x = Math.min(r.left, window.innerWidth - 372);
    sheet.style.setProperty("--pop-x", Math.max(12, x) + "px");
    sheet.style.setProperty("--pop-y", (r.bottom + 8) + "px");
  }
  if (!sheet.contains(document.activeElement)) restoreFocus = document.activeElement;
  const focus = sheet.querySelector(".sheet-card input, .sheet-card select, .sheet-card button, .sheet-card a");
  if (focus) focus.focus();
  if (id === "filterSheet") {
    const opener = document.getElementById("openFilters");
    if (opener) opener.setAttribute("aria-expanded", "true");
  }
  syncInert();
  syncActs();
}
function closeSheet(id){
  const sheet = document.getElementById(id);
  sheet.hidden = true;
  if (id === "filterSheet") {
    const opener = document.getElementById("openFilters");
    if (opener) opener.setAttribute("aria-expanded", "false");
  }
  syncInert();
  if (restoreFocus && restoreFocus.focus) restoreFocus.focus();
  restoreFocus = null;
  syncActs();
}
function sameName(a, b){ return String(a).toLowerCase() === String(b).toLowerCase(); }
function cleanMon(value){
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, 24);
}
function presetOn(pick){
  return pick.names.every(n => (filters.names || []).some(x => sameName(x, n)));
}
function togglePreset(pick){
  if (!filters.names) filters.names = [];
  if (presetOn(pick)) {
    const keep = new Set();
    HUNT_PICKS.forEach(other => { if (other.id !== pick.id && presetOn(other)) other.names.forEach(n => keep.add(n.toLowerCase())); });
    filters.names = filters.names.filter(n => !pick.names.some(p => sameName(p, n)) || keep.has(n.toLowerCase()));
  } else {
    pick.names.forEach(n => { if (!filters.names.some(x => sameName(x, n))) filters.names.push(n); });
  }
}
function drawPokemonFilter(body){
  const host = body || document.getElementById("pokeHost");
  if (!host) return;
  const lock = themeLock();
  if (lock.names) {
    const theme = themeOf(discoveryBinder());
    host.innerHTML = `<p class="fine">This hunt stays on ${esc(theme.name || "this Pokémon")}, including commons.</p>`;
    return;
  }
  const extras = (filters.names || []).filter(n => !HUNT_PICKS.some(p => presetOn(p) && p.names.some(x => sameName(x, n))));
  host.innerHTML = `<div class="searchrow"><input id="monFind" type="search" placeholder="e.g. Pikachu" aria-label="Search a Pokémon" enterkeyhint="search" autocomplete="off"></div><div class="suggest" id="monSuggest"></div><div class="huntpicks" id="monPicks">${HUNT_PICKS.map(p => `<button type="button" class="huntpick ${presetOn(p) ? "on" : ""}" aria-pressed="${presetOn(p) ? "true" : "false"}" data-pick="${p.id}">${esc(p.label)}</button>`).join("")}${extras.map(n => `<button type="button" class="huntpick on" aria-pressed="true" data-extra="${esc(n)}">${esc(n)} ×</button>`).join("")}</div><p class="fine">Every print of a picked Pokémon stays in the hunt, including commons.</p>`;
  const refresh = () => { drawPokemonFilter(host); saveFilters(); restart(); };
  host.querySelectorAll("[data-pick]").forEach(btn => btn.onclick = () => {
    popBtn(btn);
    const pick = HUNT_PICKS.find(p => p.id === btn.dataset.pick);
    if (pick) togglePreset(pick);
    refresh();
  });
  host.querySelectorAll("[data-extra]").forEach(btn => btn.onclick = () => {
    popBtn(btn);
    filters.names = (filters.names || []).filter(n => !sameName(n, btn.dataset.extra));
    refresh();
  });
  const find = document.getElementById("monFind");
  const suggest = () => {
    const q = cleanMon(find.value);
    const box = document.getElementById("monSuggest");
    if (!box) return;
    if (!q) { box.innerHTML = ""; return; }
    const hits = MON_LIST.filter(n => n.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
    const exact = hits.some(n => sameName(n, q));
    box.innerHTML = hits.map(n => `<button type="button" class="huntpick" data-add="${esc(n)}">${esc(n)}</button>`).join("") + (exact ? "" : `<button type="button" class="huntpick" data-add="${esc(q)}">Hunt ${esc(q)}</button>`);
    box.querySelectorAll("[data-add]").forEach(btn => btn.onclick = () => {
      popBtn(btn);
      const name = btn.dataset.add;
      if (name && !(filters.names || []).some(n => sameName(n, name))) filters.names.push(name);
      refresh();
    });
  };
  find.oninput = suggest;
  find.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); const name = cleanMon(find.value); if (!name) return; if (!(filters.names || []).some(n => sameName(n, name))) filters.names.push(name); refresh(); } };
}
function markPressed(nodes, picked){
  nodes.forEach(btn => {
    const on = picked(btn);
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  });
}
function drawSetChoices(){
  const box = document.getElementById("setChoices");
  const find = document.getElementById("setSearch");
  if (!box || !find) return;
  const q = find.value.trim().toLowerCase();
  const lock = themeLock();
  const theme = themeOf(discoveryBinder());
  if (!q) {
    box.innerHTML = filters.set ? "" : `<p class="fine">Search for a set, or browse them grouped by era.</p>`;
    return;
  }
  const hits = meta.sets.filter(s => !imageless.has(s.id) && (s.name.toLowerCase().includes(q) || String(s.id).toLowerCase().includes(q)));
  if (!hits.length) { box.innerHTML = `<p class="fine">No sets match.</p>`; return; }
  const groups = new Map();
  hits.slice(0, 40).forEach(s => {
    const era = eraOf(s.id);
    if (!groups.has(era)) groups.set(era, []);
    groups.get(era).push(s);
  });
  const html = [];
  ERA_ORDER.forEach(era => {
    const list = groups.get(era);
    if (!list || !list.length) return;
    html.push(`<h3 class="era-h">${esc(era)}</h3>`);
    list.forEach(s => {
      const on = filters.set === s.id;
      const art = setArtUrl(s);
      const saved = wishBit(s);
      const disabled = lock.set && s.id !== theme.setId;
      html.push(`<button type="button" class="setpick${on ? " on" : ""}" data-setpick="${esc(s.id)}" aria-pressed="${on ? "true" : "false"}"${disabled ? " disabled" : ""}>${art ? `<img alt="" src="${esc(art)}" data-symbol="${esc(s.symbol || "")}">` : ""}<span><b>${esc(s.name)}</b><span class="fine">${esc(saved.full)}</span></span></button>`);
    });
  });
  box.innerHTML = html.join("");
  bindSetArt(box);
  box.querySelectorAll("[data-setpick]").forEach(btn => btn.onclick = () => {
    if (lock.set && btn.dataset.setpick !== theme.setId) return;
    const id = filters.set === btn.dataset.setpick ? "" : btn.dataset.setpick;
    filters.set = id;
    if (id && filters.era && !eraMatches(id, filters.era)) filters.era = "";
    saveFilters();
    restart();
    syncFilterControls();
    announce(id ? "Swiping " + setName(id) + "." : "Any set.");
  });
}
function bindSetArt(root){
  if (!root) return;
  root.querySelectorAll("img").forEach(img => {
    img.onerror = () => {
      const symbol = img.dataset.symbol || "";
      if (img.dataset.step !== "symbol" && symbol && img.src.indexOf(symbol) === -1) {
        img.dataset.step = "symbol";
        img.src = setArtUrl({ symbol });
        return;
      }
      if (!img.dataset.fallback) {
        img.dataset.fallback = "1";
        img.src = img.src.replace(/\.webp(\?.*)?$/i, ".png");
        return;
      }
      img.remove();
    };
  });
}
function syncFilterControls(){
  const body = document.getElementById("filterBody");
  if (!body || document.getElementById("filterSheet").hidden) return;
  const anyPrice = !filters.pricePreset && filters.min == null && filters.max == null;
  markPressed(body.querySelectorAll("[data-preset]"), btn => btn.dataset.preset ? filters.pricePreset === btn.dataset.preset : anyPrice);
  markPressed(body.querySelectorAll("[data-era]"), btn => (btn.dataset.era || "") === (filters.era || ""));
  markPressed(body.querySelectorAll("[data-type]"), btn => (btn.dataset.type || "") === (filters.type || ""));
  markPressed(body.querySelectorAll("[data-rarity]"), btn => filters.rarities.includes(btn.dataset.rarity));
  const graded = document.getElementById("gradedToggle");
  if (graded) {
    graded.classList.toggle("on", filters.graded);
    graded.setAttribute("aria-pressed", filters.graded ? "true" : "false");
  }
  const gemToggle = document.getElementById("gemSheetToggle");
  if (gemToggle) {
    gemToggle.classList.toggle("on", filters.gem);
    gemToggle.setAttribute("aria-pressed", filters.gem ? "true" : "false");
  }
  const min = document.getElementById("pMin");
  const max = document.getElementById("pMax");
  if (min && document.activeElement !== min) min.value = filters.pricePreset || filters.min == null ? "" : String(filters.min);
  if (max && document.activeElement !== max) max.value = filters.pricePreset || filters.max == null ? "" : String(filters.max);
  drawSetChoices();
  paintSelectedSet();
  paintFilterSummary();
}
function paintSelectedSet(){
  const section = document.getElementById("filter-set");
  const search = document.getElementById("setSearch");
  if (!section || !search) return;
  let chip = document.getElementById("clearSetPick");
  const lock = themeLock();
  if (!filters.set) { if (chip) chip.remove(); return; }
  if (!chip) {
    chip = document.createElement("button");
    chip.type = "button";
    chip.id = "clearSetPick";
    section.insertBefore(chip, search);
  }
  chip.className = "setpick on";
  chip.disabled = !!lock.set;
  chip.innerHTML = `<span><b>${esc(setName(filters.set))}</b><span class="fine">${lock.set ? "Kept by the binder you are filling" : "Tap to swipe every set again"}</span></span>`;
  chip.onclick = () => {
    if (themeLock().set) return;
    filters.set = "";
    saveFilters();
    restart();
    syncFilterControls();
    announce("Any set.");
  };
}
function applyCustomPrice(){
  const minEl = document.getElementById("pMin");
  const maxEl = document.getElementById("pMax");
  if (!minEl || !maxEl) return;
  const rawMin = minEl.value.trim();
  const rawMax = maxEl.value.trim();
  const minN = rawMin === "" ? null : Number(rawMin);
  const maxN = rawMax === "" ? null : Number(rawMax);
  const warn = document.getElementById("pWarn");
  if (minN != null && maxN != null && Number.isFinite(minN) && Number.isFinite(maxN) && minN > maxN) {
    if (warn) warn.hidden = false;
    return;
  }
  if (warn) warn.hidden = true;
  filters.pricePreset = "";
  filters.min = rawMin === "" ? null : pos(minN);
  filters.max = rawMax === "" ? null : pos(maxN);
  saveFilters();
  restart();
  syncFilterControls();
}
function openFilter(kind, anchor){
  document.getElementById("filterTitle").textContent = "Filters";
  const body = document.getElementById("filterBody");
  const b = discoveryBinder();
  const theme = themeOf(b);
  const lock = themeLock();
  const presets = [["", "Any price"], ["under10", "Under $10"], ["mid", "$10–50"], ["high", "$50+"]];
  const featured = ["Common", "Uncommon", "Rare", "Rare Holo", "Holo Rare", "Illustration rare", "Special illustration rare", "Ultra Rare", "Hyper rare", "Secret Rare"];
  const known = meta.rarities.length ? meta.rarities : featured;
  const featuredHave = featured.filter(r => known.includes(r));
  const rest = known.filter(r => !featuredHave.includes(r));
  const moreOpen = rest.some(r => filters.rarities.includes(r));
  const priceButtons = presets.map(([id, label]) => `<button type="button" class="huntpick" data-preset="${id}">${label}</button>`).join("");
  const eraButtons = [{ id:"", label:"All eras" }].concat(ERA_GROUPS).map(g => `<button type="button" class="huntpick" data-era="${esc(g.id)}">${esc(g.label)}</button>`).join("");
  const seriesButtons = ERA_ORDER.map(era => `<button type="button" class="huntpick" data-era="${esc(era)}">${esc(era)}</button>`).join("");
  const seriesOpen = ERA_ORDER.includes(filters.era);
  const typeButtons = [`<button type="button" class="huntpick" data-type=""${lock.type ? " disabled" : ""}>Any type</button>`].concat(meta.types.map(t => `<button type="button" class="huntpick" data-type="${esc(t)}"${lock.type && t !== theme.type ? " disabled" : ""}>${esc(t)}</button>`)).join("");
  const rarityButtons = featuredHave.map(r => `<button type="button" class="huntpick" data-rarity="${esc(r)}">${esc(r)}</button>`).join("");
  const moreButtons = rest.map(r => `<button type="button" class="huntpick" data-rarity="${esc(r)}">${esc(r)}</button>`).join("");
  const note = b && (lock.set || lock.type || lock.names) ? `<p class="fine">Some choices stay on because you are filling ${esc(b.name)}.</p>` : "";
  body.innerHTML = `${note}
    <section class="filter-sec" id="filter-gem"><h3>Gemfinder</h3><div class="huntpicks"><button type="button" class="huntpick${filters.gem ? " on" : ""}" id="gemSheetToggle" aria-pressed="${filters.gem ? "true" : "false"}">Gemfinder</button></div><p class="fine">Hand-picked eras and rarities that fly under the radar. Expedition, Aquapolis, and Skyridge holos, plus older EX, DP, HGSS, and Call of Legends holos, LV.X, Prime, and LEGEND, in a buyable price band from the cards already saved here. Not a grade-population report.</p></section>
    <section class="filter-sec" id="filter-price"><h3>Price</h3><div class="huntpicks">${priceButtons}</div><div class="row2"><label class="field">Min USD<input id="pMin" inputmode="decimal" aria-label="Minimum price in US dollars"></label><label class="field">Max USD<input id="pMax" inputmode="decimal" aria-label="Maximum price in US dollars"></label></div><p class="warn" id="pWarn" hidden>Min price is higher than max price. These prices were not applied.</p><p class="fine">Any price keeps cards under $10 in the hunt.</p></section>
    <section class="filter-sec" id="filter-set"><h3>Set</h3>${filters.set ? `<button type="button" class="setpick on" id="clearSetPick"><span><b>${esc(setName(filters.set))}</b><span class="fine">Tap to swipe every set again</span></span></button>` : ""}<input class="search" id="setSearch" type="search" placeholder="Search sets" aria-label="Search sets" enterkeyhint="search" autocomplete="off"><div id="setChoices"></div><button class="chip" type="button" id="browseSets">Browse sets by era</button></section>
    <section class="filter-sec" id="filter-era"><h3>Era</h3><div class="huntpicks">${eraButtons}</div><button class="chip" type="button" id="moreEras" aria-expanded="${seriesOpen ? "true" : "false"}">${seriesOpen ? "Fewer series" : "One series"}</button><div class="huntpicks" id="moreEraBox"${seriesOpen ? "" : " hidden"}>${seriesButtons}</div></section>
    <section class="filter-sec" id="filter-rarity"><h3>Rarity</h3><div class="huntpicks">${rarityButtons || `<p class="fine">Rarity list is still loading.</p>`}</div>${moreButtons ? `<button class="chip" type="button" id="moreRarities" aria-expanded="${moreOpen ? "true" : "false"}">${moreOpen ? "Fewer rarities" : "More rarities"}</button><div class="huntpicks" id="moreRarityBox"${moreOpen ? "" : " hidden"}>${moreButtons}</div>` : ""}</section>
    <section class="filter-sec" id="filter-type"><h3>Type</h3><div class="huntpicks">${typeButtons}</div></section>
    <section class="filter-sec" id="filter-pokemon"><h3>Pokémon</h3><div id="pokeHost"></div><button class="chip" type="button" id="browsePokemon">Browse Pokémon</button></section>
    ${illustratorsListed() ? `<section class="filter-sec" id="filter-illustrator"><h3>Illustrator</h3><p class="fine" id="illustratorFine"></p><button class="chip" type="button" id="browseIllustrators">Browse illustrators</button></section>` : ""}
    <section class="filter-sec" id="filter-graded"><h3>Graded</h3><button type="button" class="huntpick" id="gradedToggle">Graded prices only</button><p class="fine">Uses cached graded prices. Leave this off and every raw card stays in the hunt.</p></section>
    <button class="chip" type="button" id="retuneHunt">Retune my hunt</button>
    <button class="chip" type="button" id="sheetClear">Clear all filters</button>`;
  const gemSheet = document.getElementById("gemSheetToggle");
  if (gemSheet) gemSheet.onclick = () => { popBtn(gemSheet); setGemMode(!filters.gem); };
  body.querySelectorAll("[data-preset]").forEach(btn => btn.onclick = () => {
    popBtn(btn);
    filters.pricePreset = btn.dataset.preset || "";
    filters.min = null;
    filters.max = null;
    saveFilters();
    restart();
    syncFilterControls();
  });
  body.querySelectorAll("[data-era]").forEach(btn => btn.onclick = () => {
    popBtn(btn);
    const era = btn.dataset.era || "";
    if (lock.set && filters.set && era && !eraMatches(filters.set, era)) {
      announce(setName(filters.set) + " stays, because this binder hunt is that set.");
      return;
    }
    filters.era = era;
    if (era && filters.set && !eraMatches(filters.set, era)) filters.set = "";
    saveFilters();
    restart();
    syncFilterControls();
  });
  body.querySelectorAll("[data-type]").forEach(btn => btn.onclick = () => {
    if (btn.disabled) return;
    popBtn(btn);
    filters.type = btn.dataset.type || "";
    saveFilters();
    restart();
    syncFilterControls();
  });
  const toggleRarity = btn => {
    popBtn(btn);
    const rarity = btn.dataset.rarity;
    if (filters.rarities.includes(rarity)) filters.rarities = filters.rarities.filter(r => r !== rarity);
    else filters.rarities.push(rarity);
    saveFilters();
    restart();
    syncFilterControls();
  };
  body.querySelectorAll("[data-rarity]").forEach(btn => btn.onclick = () => toggleRarity(btn));
  const moreEras = document.getElementById("moreEras");
  if (moreEras) moreEras.onclick = () => {
    const box = document.getElementById("moreEraBox");
    const open = box.hidden;
    box.hidden = !open;
    moreEras.setAttribute("aria-expanded", open ? "true" : "false");
    moreEras.textContent = open ? "Fewer series" : "One series";
  };
  const more = document.getElementById("moreRarities");
  if (more) more.onclick = () => {
    const box = document.getElementById("moreRarityBox");
    const open = box.hidden;
    box.hidden = !open;
    more.setAttribute("aria-expanded", open ? "true" : "false");
    more.textContent = open ? "Fewer rarities" : "More rarities";
  };
  const graded = document.getElementById("gradedToggle");
  if (graded) graded.onclick = () => {
    popBtn(graded);
    filters.graded = !filters.graded;
    saveFilters();
    restart();
    syncFilterControls();
  };
  document.getElementById("pMin").oninput = applyCustomPrice;
  document.getElementById("pMax").oninput = applyCustomPrice;
  document.getElementById("setSearch").oninput = drawSetChoices;
  document.getElementById("browseSets").onclick = () => {
    closeSheet("filterSheet");
    browseMode = null;
    showTab("sets");
    announce("Sets, grouped by era.");
  };
  const browsePokemon = document.getElementById("browsePokemon");
  if (browsePokemon) browsePokemon.onclick = () => openBrowse("pokemon", "");
  const browseIllustrators = document.getElementById("browseIllustrators");
  if (browseIllustrators) browseIllustrators.onclick = () => openBrowse("illustrator", "");
  const illustratorFine = document.getElementById("illustratorFine");
  if (illustratorFine) illustratorFine.textContent = illustratorNote();
  document.getElementById("sheetClear").onclick = () => clearAllFilters();
  const retuneHunt = document.getElementById("retuneHunt");
  if (retuneHunt) retuneHunt.onclick = () => { closeSheet("filterSheet"); openOnboard("retake"); };
  drawPokemonFilter(document.getElementById("pokeHost"));
  drawSetChoices();
  openSheet("filterSheet", anchor || document.getElementById("openFilters"));
  syncFilterControls();
  const focusId = { price:"filter-price", era:"filter-era", set:"filter-set", rarity:"filter-rarity", type:"filter-type", pokemon:"filter-pokemon" }[kind];
  const section = focusId ? document.getElementById(focusId) : null;
  const focus = (section && section.querySelector("button, input")) || body.querySelector("[data-preset]");
  if (focus) focus.focus();
  if (section && kind && kind !== "all") section.scrollIntoView({ block:"start" });
  if (!meta.ready) loadMeta().then(() => { if (!document.getElementById("filterSheet").hidden) openFilter(kind || "all", anchor); });
}

function cleanBrowseName(kind, name){
  const B = window.BinderBrowse;
  const text = B ? B.cleanPerson(name) : String(name || "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  return kind === "illustrator" ? text : text.slice(0, 40);
}
function illustratorNote(){
  if (!browseReady || !browseIndex) return "Reading the saved price file…";
  const coverage = browseIndex.coverage || { cards:0, withIllustrator:0 };
  const total = coverage.cards || 0;
  const have = coverage.withIllustrator || 0;
  if (!total) return "The saved price file has no cards yet.";
  const line = "The saved price file names an illustrator on " + groupNum(have) + " of " + groupNum(total) + " cards.";
  if (!have) return line + " Open a card and its illustrator shows up here when the catalog has one. Cards without an illustrator stay off this shelf.";
  return line + " Cards without an illustrator stay off this shelf.";
}
function cardFromBrowse(row){
  if (!row || !row.id) return null;
  const priced = row.price > 0 && Number.isFinite(row.price);
  const setId = row.setId || "";
  return {
    id:row.id, name:row.name || "", set:setName(setId) || setId || "", setId,
    number:row.number || "", img:row.img || "", thumb:row.thumb || "", image:row.image || "", backup:row.backup || "",
    artist:row.artist || "", rarity:"", types:[],
    variants:priced ? [{ key:"recent", label:"Recent", market:row.price }] : [],
    source:row.source || "cache"
  };
}
function rememberIllustrator(card){
  const B = window.BinderBrowse;
  if (!B || !browseIndex || !card || !card.id) return false;
  const artist = B.cleanPerson(card.artist);
  if (!artist) return false;
  return B.noteArtist(browseIndex, card.id, artist, {
    name:card.name, price:pos(usdOf(card)), setId:card.setId || "", number:card.number || "",
    image:card.image || "", img:card.img || "", thumb:card.thumb || ""
  });
}
function foldOpenedArtists(){
  if (!browseIndex) return;
  const seenIds = new Set();
  const take = card => {
    if (!card || !card.id || seenIds.has(card.id)) return;
    seenIds.add(card.id);
    rememberIllustrator(card);
  };
  wish.forEach(take);
  binderState.binders.forEach(binder => ((binder && binder.cards) || []).forEach(take));
  cardCache.forEach(take);
}
function buildBrowseFromCache(){
  const B = window.BinderBrowse;
  const run = () => {
    if (window.__bhFreezeBrowse) { browseReady = true; return; }
    browseIndex = B ? B.buildIndex(scrydex.cards || {}) : null;
    foldOpenedArtists();
    browseReady = true;
    if (tab === "sets" && browseMode) renderSets();
    else if (wide() && tab === "sets") paintSide();
    const illustratorFine = document.getElementById("illustratorFine");
    if (illustratorFine) illustratorFine.textContent = illustratorNote();
    if (tab === "hunt" && filters.artist && streamDone && !pile.length && !deck.querySelector(".card")) restart();
  };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout:1500 });
  else setTimeout(run, 0);
}
function browseSpeciesOf(card){
  const B = window.BinderBrowse;
  if (!B || !card) return "";
  const species = B.pokemonSpecies(card.name);
  if (!species) return "";
  const listed = MON_LIST.some(item => item.toLowerCase() === species.toLowerCase());
  const known = !!(browseIndex && browseIndex.species && browseIndex.species.has(species.toLowerCase()));
  return listed || known ? species : "";
}
function nameHeading(card){
  const title = card && card.name || "Card";
  const species = browseSpeciesOf(card);
  if (!species) return `<h2 class="pname" id="profileTitle">${esc(title)}</h2>`;
  return `<h2 class="pname" id="profileTitle"><button type="button" class="name-link" id="browseSpecies" aria-label="${esc(title + ". Browse " + species + " cards")}">${esc(title)}</button></h2>`;
}
function artistFact(card){
  const B = window.BinderBrowse;
  const artist = B ? B.cleanPerson(card && card.artist) : "";
  if (!artist) return "";
  return `<div class="fact"><span>Artist</span><button type="button" class="fact-link" id="browseArtist" aria-label="${esc("Browse cards illustrated by " + artist)}">${esc(artist)}</button></div>`;
}
function bindProfileBrowse(card){
  const speciesBtn = document.getElementById("browseSpecies");
  const artistBtn = document.getElementById("browseArtist");
  if (speciesBtn) speciesBtn.onclick = () => openBrowse("pokemon", browseSpeciesOf(card));
  if (artistBtn) artistBtn.onclick = () => {
    rememberIllustrator(card);
    openBrowse("illustrator", card.artist);
  };
}
function openBrowse(kind, name){
  if (kind !== "pokemon" && kind !== "illustrator") return;
  const clean = cleanBrowseName(kind, name);
  closeProfile();
  const sheet = document.getElementById("filterSheet");
  if (sheet && !sheet.hidden) closeSheet("filterSheet");
  setView = null;
  browseMode = { kind, name:clean };
  if (tab !== "sets") showTab("sets");
  else renderSets();
  ensureChase().then(() => {
    if (!browseMode || browseMode.kind !== kind || (browseMode.name || "") !== (clean || "")) return;
    if (tab === "sets") renderSets();
  }).catch(() => {});
  announce(clean ? (kind === "illustrator" ? "Illustrator " + clean + "." : clean + " cards.") : (kind === "illustrator" ? "Browse illustrators." : "Browse Pokémon."));
}
function swipeBrowse(kind, name){
  const clean = cleanBrowseName(kind, name);
  if (!clean) return;
  if (window.BinderThemes) BinderThemes.switchActive(binderState, "");
  else binderState.discoveryId = "";
  saveBinders();
  dropHeldFilters();
  filters = blankFilters();
  if (kind === "illustrator") filters.artist = clean;
  else filters.names = [clean.slice(0, 24)];
  saveFilters();
  showTab("hunt");
  restart();
  announce("Swiping " + clean + ".");
}
function widenBrowse(){
  dropHeldFilters();
  filters = blankFilters();
  saveFilters();
  browseMode = null;
  showTab("hunt");
  restart();
  announce("Filters cleared. Every physical card can show up.");
}
function illustratorsListed(){
  if (browseMode && browseMode.kind === "illustrator") return true;
  if (!browseReady || !browseIndex || !browseIndex.coverage) return true;
  const total = browseIndex.coverage.cards || 0;
  if (!total) return false;
  return (browseIndex.coverage.withIllustrator || 0) / total >= 0.5;
}
function browseModeButtons(current){
  const sets = current === "sets";
  const pokemon = current === "pokemon";
  const artist = current === "illustrator";
  const artists = illustratorsListed() ? `<button class="chip${artist ? " on" : ""}" id="modeArtists" type="button" role="tab" aria-selected="${artist ? "true" : "false"}">Illustrators</button>` : "";
  return `<button class="chip${sets ? " on" : ""}" id="modeSets" type="button" role="tab" aria-selected="${sets ? "true" : "false"}">Sets</button><button class="chip${pokemon ? " on" : ""}" id="modePokemon" type="button" role="tab" aria-selected="${pokemon ? "true" : "false"}">Pokémon</button>${artists}`;
}
function bindBrowseModes(root){
  if (!root) return;
  const sets = root.querySelector("#modeSets");
  const pokemon = root.querySelector("#modePokemon");
  const artists = root.querySelector("#modeArtists");
  const fromTab = button => document.activeElement === button;
  if (sets) sets.onclick = () => { restoreBrowseTab = fromTab(sets); browseMode = null; setView = null; renderSets(); };
  if (pokemon) pokemon.onclick = () => { restoreBrowseTab = fromTab(pokemon); openBrowse("pokemon", ""); };
  if (artists) artists.onclick = () => { restoreBrowseTab = fromTab(artists); openBrowse("illustrator", ""); };
  const list = root.querySelector("[role='tablist']");
  if (list) list.onkeydown = event => {
    const tabs = [...list.querySelectorAll("[role='tab']")];
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    event.stopPropagation();
    tabs[next].focus();
    tabs[next].click();
  };
  if (restoreBrowseTab) {
    restoreBrowseTab = false;
    const selected = root.querySelector("[role='tab'][aria-selected='true']");
    if (selected) selected.focus();
  }
}
function browseChoices(){
  const B = window.BinderBrowse;
  if (!B || !browseMode) return [];
  if (browseMode.kind === "illustrator") return (browseIndex && browseIndex.artistList) || [];
  return MON_LIST.concat((browseIndex && browseIndex.speciesList) || []);
}
function renderBrowseSide(){
  const kind = browseMode.kind === "illustrator" ? "illustrator" : "pokemon";
  const name = browseMode.name || "";
  const B = window.BinderBrowse;
  const rows = name && browseIndex && B ? (kind === "illustrator" ? B.cardsForArtist(browseIndex, name) : B.cardsForSpecies(browseIndex, name)) : [];
  const key = "browse:" + kind + ":" + name + ":" + rows.length + ":" + (browseReady ? 1 : 0);
  if (key === sideKey && profileEl.querySelector("[data-side='browse']")) return;
  sideKey = key;
  summaryId = "";
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  const eyebrow = kind === "illustrator" ? "Illustrator" : "Pokémon";
  const title = name || (kind === "illustrator" ? "Illustrators" : "Pokémon");
  const top = rows[0] && rows[0].price > 0 ? priceText(rows[0].price, "USD") : "";
  const count = name
    ? (rows.length ? rows.length + (rows.length === 1 ? " priced card" : " priced cards") : "No priced cards saved")
    : (kind === "illustrator" ? illustratorNote() : "Search a name, then swipe that shelf.");
  profileEl.innerHTML = `<div class="profile-scroll" data-side="browse"><p class="eyebrow">${esc(eyebrow)}</p><h2 class="pname" id="profileTitle">${esc(title)}</h2>${top ? `<p class="market-price">${esc(top)}</p><p class="fine">Highest recent raw price on this shelf.</p>` : ""}<p class="fine">${esc(count)}</p></div>`;
}
function fewBrowseCopy(kind, name, count){
  if (count > 6) return "";
  if (!count) {
    if (kind === "illustrator") return name + " has no priced cards on this shelf. The price file doesn't list illustrators for most cards. Swipe the cards already opened under this name, or widen the hunt.";
    return "No priced " + name + " cards are in the saved file. Swipe to look through the catalog, or widen the hunt.";
  }
  const noun = count === 1 ? "priced card is" : "priced cards are";
  return "Only " + count + " " + noun + " saved for " + name + ". Swipe " + (count === 1 ? "it" : "them") + ", or widen the hunt so more cards can show up.";
}
function renderBrowse(root){
  const kind = browseMode.kind === "illustrator" ? "illustrator" : "pokemon";
  if (!browseMode.name) renderBrowseDirectory(root, kind);
  else renderBrowseShelf(root, kind, browseMode.name);
}
function renderBrowseDirectory(root, kind){
  const B = window.BinderBrowse;
  const finding = document.activeElement && document.activeElement.id === "browseFind";
  const query = finding ? document.activeElement.value : "";
  const caret = finding ? document.activeElement.selectionStart : null;
  const label = kind === "illustrator" ? "Search illustrators" : "Search Pokémon";
  const placeholder = kind === "illustrator" ? "e.g. Mitsuhiro Arita" : "e.g. Pikachu";
  const options = B ? B.suggest(browseChoices(), query, 8) : [];
  const popularNames = kind === "pokemon" && browseReady && B && browseIndex ? B.popular(browseIndex, 8) : [];
  const note = kind === "illustrator" ? illustratorNote() : (browseReady ? "Pick a Pokémon to see every priced copy in the saved file, then swipe them." : "Reading saved prices… You can still search a name.");
  const suggestions = `<div class="suggest" id="browseList" role="listbox" aria-label="${esc(label)}">${options.map((item, i) => `<button type="button" class="huntpick" role="option" id="browseOpt${i}" data-browse="${esc(item)}">${esc(item)}</button>`).join("")}</div>`;
  const picks = popularNames.length ? `<div class="huntpicks" id="browsePicks">${popularNames.map(item => `<button type="button" class="huntpick" data-browse="${esc(item)}" aria-label="${esc("Browse " + item + " cards")}">${esc(item)}</button>`).join("")}</div>` : "";
  const emptyArtists = kind === "illustrator" && browseReady && !(browseIndex && browseIndex.artistList.length);
  root.innerHTML = `<div class="modes" role="tablist" aria-label="Browse">${browseModeButtons(kind)}</div><label class="sr-only" for="browseFind">${esc(label)}</label><input class="search" id="browseFind" type="search" role="combobox" aria-expanded="${options.length ? "true" : "false"}" aria-controls="browseList" aria-autocomplete="list" placeholder="${esc(placeholder)}" enterkeyhint="search" autocomplete="off" value="${esc(query)}">${suggestions}<p class="browse-note" id="browseNote">${esc(note)}</p>${picks}${emptyArtists ? `<p class="empty-state">No illustrator names are saved yet. ${toad()}</p>` : ""}`;
  bindBrowseModes(root);
  root.querySelectorAll("[data-browse]").forEach(btn => btn.onclick = () => openBrowse(kind, btn.dataset.browse));
  const find = document.getElementById("browseFind");
  if (!find) return;
  find.oninput = () => renderBrowseDirectory(root, kind);
  find.onkeydown = event => onBrowseKey(event, kind, options);
  if (finding) {
    find.focus();
    if (caret != null) find.setSelectionRange(caret, caret);
  }
}
function onBrowseKey(event, kind, options){
  const find = event.currentTarget;
  const list = document.getElementById("browseList");
  const buttons = list ? [...list.querySelectorAll("[role='option']")] : [];
  const activeId = find.getAttribute("aria-activedescendant") || "";
  const current = buttons.findIndex(btn => btn.id === activeId);
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    if (!buttons.length) return;
    event.preventDefault();
    const next = event.key === "ArrowDown" ? (current + 1) % buttons.length : (current <= 0 ? buttons.length - 1 : current - 1);
    buttons.forEach((btn, i) => btn.classList.toggle("on", i === next));
    find.setAttribute("aria-activedescendant", buttons[next].id);
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    const picked = current >= 0 ? buttons[current].dataset.browse : ((options[0] && keyOfBrowse(options[0]).startsWith(keyOfBrowse(find.value))) ? options[0] : find.value);
    const clean = cleanBrowseName(kind, picked);
    if (clean) openBrowse(kind, clean);
    return;
  }
  if (event.key === "Escape") {
    find.setAttribute("aria-activedescendant", "");
    buttons.forEach(btn => btn.classList.remove("on"));
  }
}
function keyOfBrowse(value){
  return String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
}
function renderBrowseShelf(root, kind, name){
  const B = window.BinderBrowse;
  const rows = B && browseIndex ? (kind === "illustrator" ? B.cardsForArtist(browseIndex, name) : B.cardsForSpecies(browseIndex, name)) : [];
  const shown = rows.filter(row => row && priceText(row.price, "USD") !== "—");
  const countLine = !browseReady ? "Reading saved prices…" : (shown.length ? shown.length + (shown.length === 1 ? " priced card" : " priced cards") : "No priced cards saved");
  const few = browseReady ? fewBrowseCopy(kind, name, shown.length) : "";
  const backLabel = kind === "illustrator" ? "All illustrators" : "All Pokémon";
  root.innerHTML = `<div class="modes" role="tablist" aria-label="Browse">${browseModeButtons(kind)}</div><div class="browse-head"><button class="chip" id="browseBack" type="button" aria-label="${esc(name + ", " + backLabel)}">←</button><div class="setname"><h2 id="browseTitle">${esc(name)}</h2><p class="fine" id="browseCount">${esc(countLine)}</p></div></div><div class="browse-actions"><button class="chip go" id="browseSwipe" type="button">${esc("Swipe " + name)}</button>${browseReady && shown.length <= 6 ? `<button class="chip" id="browseWiden" type="button">Widen the hunt</button>` : ""}</div>${few ? `<p class="browse-note" role="status">${esc(few)}</p>` : ""}<div class="price-grid" id="browseGrid"></div>${browseReady && !shown.length ? `<p class="empty-state">Nothing priced to show for ${esc(name)}. ${toad()}</p>` : ""}`;
  bindBrowseModes(root);
  document.getElementById("browseBack").onclick = () => { browseMode = { kind }; renderSets(); };
  document.getElementById("browseSwipe").onclick = () => swipeBrowse(kind, name);
  const widen = document.getElementById("browseWiden");
  if (widen) widen.onclick = () => widenBrowse();
  const grid = document.getElementById("browseGrid");
  shown.forEach((row, index) => {
    const price = priceText(row.price, "USD");
    const setLabel = setName(row.setId) || row.setId || "";
    const metaLine = [setLabel, row.number ? "#" + row.number : ""].filter(Boolean).join(" · ");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "price-tile";
    const numberLabel = row.number ? "#" + row.number : "";
    btn.setAttribute("aria-label", [price, row.name || "Card", setLabel, numberLabel].filter(Boolean).join(", "));
    btn.innerHTML = `<span class="tile-price">${esc(price)}</span> <span class="art"></span> <b class="tile-name">${esc(row.name || "Card")}</b> <span class="fine">${esc(metaLine)}</span>`;
    const card = cardFromBrowse(row);
    if (card) {
      paintArt(btn.querySelector(".art"), card, { lazy:index > 3, priority:index ? "low" : "auto" });
      const img = btn.querySelector("img");
      if (img) img.alt = "";
    }
    btn.onclick = () => openCachedCard(row);
    grid.append(btn);
  });
}
function openCachedCard(row){
  const partial = cardFromBrowse(row);
  if (!partial) return;
  openProfile(partial);
  hydrate({ id:row.id, name:row.name, image:row.image || "" }).then(full => {
    if (!full || full.id !== row.id) return;
    if (!usdOf(full) && partial.variants) full.variants = partial.variants.slice();
    if (!full.artist && partial.artist) full.artist = partial.artist;
    rememberIllustrator(full);
    if (profilePinned && profileCard && profileCard.id === full.id) renderProfile(full);
  }).catch(() => {});
}

let setProgressSort = "";
let setProgressSortLoaded = false;
let setSort = "number";
let setSortLoaded = false;
let marketPools = null;
let marketPoolsPromise = null;
let knownCardIndex = null;
let knownCardStamp = -1;
let paintedCardStamp = -1;
function ensureSetProgressSort(){
  if (setProgressSortLoaded) return;
  setProgressSortLoaded = true;
  const SP = window.BinderSetProgress;
  if (!SP) return;
  try { setProgressSort = SP.readPref(localStorage).sort; } catch (e) { setProgressSort = ""; }
}
function ensureSetSort(){
  if (setSortLoaded) return;
  setSortLoaded = true;
  const M = window.BinderSetMarket;
  if (!M) return;
  try { setSort = M.readPref(localStorage).sort; } catch (e) { setSort = "number"; }
}
function ensureSetPools(){
  if (marketPools || marketPoolsPromise) return;
  marketPoolsPromise = fetch("data/pack-pools.json", { cache:"no-cache" }).then(r => r.ok ? r.json() : null).then(data => {
    marketPools = data && typeof data === "object" ? data : { sets:{} };
    if (tab === "sets" && setView && setView.mode !== "missing") renderSets();
  }).catch(() => { marketPools = { sets:{} }; });
}
function rarityMapFor(setId){
  const M = window.BinderSetMarket;
  const set = marketPools && marketPools.sets && marketPools.sets[setId];
  if (!M || !set) return null;
  return M.raritiesFromPool(set, setId);
}
function setMarketModel(view){
  const M = window.BinderSetMarket;
  const empty = { rows:[], summary:{ priced:0, total:null, totalLabel:"", chase:[], line:"" }, ready:false };
  if (!M || !view) return empty;
  const cache = (scrydex && scrydex.cards) || {};
  const ready = !!(scrydex && scrydex.ready);
  let source = view.cards || [];
  if (!source.length) source = M.cacheCards(view.id, cache);
  const rows = M.decorate(source, cache, rarityMapFor(view.id));
  return { rows, summary:M.summary(rows), ready };
}
function setSummaryHtml(view, market){
  const sum = market.summary || {};
  const ready = market.ready;
  let line = "Reading saved prices…";
  if (ready || sum.priced) line = sum.line || "No priced cards saved yet.";
  const chase = (sum.chase || []).map(row => {
    const price = row.label && row.price != null ? row.label : "";
    const num = row.number ? "#" + row.number : "";
    const nameText = (row.name || "Card") + (num ? " " + num : "");
    /* The accessible name has to contain the visible text in the same order.
       The set name goes after that, so the price and card stay one phrase. */
    const visible = price ? price + " " + nameText : nameText;
    const aria = view.name ? visible + ", " + view.name : visible;
    const inner = price
      ? `<span class="chase-price">${esc(price)}</span> <span class="chase-name">${esc(nameText)}</span>`
      : `<span class="chase-name">${esc(nameText)}</span>`;
    return `<li><button type="button" data-chase="${esc(row.id)}" data-chase-name="${esc(row.name || "")}" data-chase-number="${esc(row.number || "")}" aria-label="${esc(aria)}">${inner}</button></li>`;
  }).join("");
  const chaseBlock = chase ? `<ul class="chase" aria-label="Top chase cards">${chase}</ul>` : "";
  const sorts = [
    ["number", "Number"],
    ["price-desc", "Price high to low"],
    ["price-asc", "Price low to high"],
    ["rarity", "Rarity"]
  ].map(([id, label]) => {
    const on = setSort === id;
    return `<button class="chip${on ? " on" : ""}" id="setSort-${id}" type="button" role="radio" aria-checked="${on ? "true" : "false"}" data-set-sort="${id}">${label}</button>`;
  }).join("");
  return `<section class="setvalue" aria-labelledby="setValueTitle"><h3 id="setValueTitle" class="sr-only">Set market</h3><p class="setvalue-line" id="setValueLine">${esc(line)}</p><p class="fine setvalue-note">Cached raw prices. Cards without one stay out of the total.</p>${chaseBlock}</section><div class="setsort" role="radiogroup" aria-label="Sort cards">${sorts}</div>`;
}
function bindSetMarket(root, view){
  if (!root) return;
  root.querySelectorAll("[data-chase]").forEach(button => {
    button.onclick = () => {
      const id = button.dataset.chase;
      const row = ((view && view.cards) || []).find(card => card && card.id === id);
      openProfile({
        id,
        name: (row && row.name) || button.dataset.chaseName || "Card",
        image: (row && row.image) || "",
        localId: (row && (row.localId || row.number)) || button.dataset.chaseNumber || ""
      });
    };
  });
  const group = root.querySelector(".setsort");
  if (!group) return;
  const buttons = [...group.querySelectorAll("[data-set-sort]")];
  const apply = button => {
    const M = window.BinderSetMarket;
    const next = M ? M.normalizeSort(button.dataset.setSort) : "number";
    if (next === setSort) { button.focus(); return; }
    setSort = next;
    flipPage = 0;
    if (M) { try { M.writePref(localStorage, next); } catch (e) {} }
    announce("Sorted by " + (button.textContent || "number") + ".");
    renderSets();
    const again = document.getElementById(button.id);
    if (again) again.focus();
  };
  buttons.forEach(button => { button.onclick = () => apply(button); });
  group.onkeydown = event => {
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % buttons.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + buttons.length) % buttons.length;
    else return;
    event.preventDefault();
    apply(buttons[next]);
  };
}
function knownCardIndexNow(){
  const SP = window.BinderSetProgress;
  const cards = (typeof scrydex !== "undefined" && scrydex && scrydex.cards) || null;
  if (!SP || !cards) return null;
  const n = Object.keys(cards).length;
  if (knownCardIndex && knownCardStamp === n) return knownCardIndex;
  knownCardStamp = n;
  knownCardIndex = SP.indexCards(cards);
  return knownCardIndex;
}
function knownCardsFor(setId){
  const SP = window.BinderSetProgress;
  const index = knownCardIndexNow();
  if (!SP || !index) return [];
  return SP.cardsFor(index, setId);
}
function setProgressFor(set){
  const SP = window.BinderSetProgress;
  const cards = knownCardsFor(set && set.id);
  if (!SP) return { total:0, owned:0, wishOnly:0, missing:[], pct:null, complete:false };
  return SP.progress(cards, ownedIds, wish);
}
function progressBarMarkup(set, prog, interactive){
  const SP = window.BinderSetProgress;
  const seg = SP && SP.barSegments(prog);
  if (!seg) return "";
  const name = (set && (set.name || set.id)) || "Set";
  const wishNote = prog.wishOnly ? ". " + prog.wishOnly + " wishlisted, not owned" : "";
  const valueText = prog.owned + " of " + prog.total + " owned, " + seg.pct + " percent" + wishNote;
  const open = interactive ? ` data-open-set="${esc(set.id)}"` : "";
  const ownW = seg.owned.toFixed(1);
  const wishW = seg.wish.toFixed(1);
  const wishSpan = seg.wish > 0 ? `<span class="setprog-wish" style="width:${wishW}%"></span>` : "";
  /* The set page also prints the official size. Name the saved-card denominator beside that percent. */
  const pctLabel = interactive ? seg.pct + "%" : seg.pct + "% · " + prog.owned + "/" + prog.total + " known";
  return `<div class="setprog${seg.pct >= 100 ? " done" : ""}" role="progressbar" tabindex="0"${open} aria-label="${esc(name + " completion")}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${seg.pct}" aria-valuetext="${esc(valueText)}"><span class="setprog-track" aria-hidden="true"><span class="setprog-own" style="width:${ownW}%"></span>${wishSpan}</span><span class="setprog-pct">${esc(pctLabel)}</span></div>`;
}
function setMatchesQuery(set, query){
  if (!query) return true;
  const eraHit = query.length >= 3 && eraOf(set.id).toLowerCase().includes(query);
  return set.name.toLowerCase().includes(query) || String(set.id).toLowerCase().includes(query) || eraHit;
}
function setTileHtml(set, prog, eager){
  const count = setTotal(set);
  const year = setYear(set);
  const known = !!(prog && prog.total > 0 && prog.pct != null);
  let fineText;
  if (known) {
    const wished = prog.wishOnly ? " · " + prog.wishOnly + " wished" : "";
    fineText = prog.owned + "/" + prog.total + " known" + wished + (year ? " · " + year : "");
  } else {
    const metaLine = [count ? count + " cards" : eraOf(set.id), year].filter(Boolean).join(" · ");
    const owned = countOwnedInSet(set.id);
    fineText = metaLine + (owned ? " · " + owned + " owned" : "");
  }
  const art = setArtUrl(set);
  const img = art ? `<img alt="" width="84" height="36" src="${esc(art)}" data-symbol="${esc(set.symbol || "")}" decoding="async"${eager ? "" : " loading=\"lazy\""}>` : "";
  const bar = known ? progressBarMarkup(set, prog, true) : "";
  const openLabel = [set.name, fineText].filter(Boolean).join(", ");
  return `<div class="set-tile"><button class="set-open" type="button" data-set="${esc(set.id)}" aria-label="${esc(openLabel)}">${img}<b>${esc(set.name)}</b> <span class="fine">${esc(fineText)}</span></button>${bar}</div>`;
}
function refreshSetProgress(){
  if (tab !== "sets" || browseMode) return;
  const n = Object.keys((scrydex && scrydex.cards) || {}).length;
  if (n === paintedCardStamp) return;
  paintedCardStamp = n;
  const scroller = document.getElementById("setsScroll");
  const top = scroller ? scroller.scrollTop : 0;
  const keep = !setView;
  renderSets();
  if (keep && scroller) scroller.scrollTop = top;
}
function renderSets(){
  const root = document.getElementById("setsScroll");
  if (!root) return;
  if (browseMode) {
    root.classList.remove("fitting");
    renderBrowse(root);
    paintContext();
    return;
  }
  root.classList.toggle("fitting", !!setView);
  if (setView) { renderSetPage(root); return; }
  ensureSetProgressSort();
  const q = (root.querySelector("#setFind") || {}).value || "";
  const query = q.trim().toLowerCase();
  const closest = setProgressSort === "closest";
  const lead = closest
    ? "Sets you have started, closest to finished first. Owned and wishlisted counts use cards saved in this app."
    : "Grouped by era. The bar is cards you own out of the ones saved in this app. Open a set to hunt what is missing.";
  const sortPressed = closest ? "true" : "false";
  const html = [`<input class="search" id="setFind" type="search" placeholder="Search sets" aria-label="Search sets" enterkeyhint="search" autocomplete="off" value="${esc(q)}">`,`<p class="fine setlead">${esc(lead)}</p>`,`<div class="modebar"><div class="modes" role="tablist" aria-label="Browse">${browseModeButtons("sets")}</div><button class="chip${closest ? " on" : ""}" id="setSortClosest" type="button" aria-pressed="${sortPressed}">Closest to complete</button><button class="chip gem-toggle${filters.gem ? " on" : ""}" id="openGemfinder" type="button" aria-pressed="${filters.gem ? "true" : "false"}">Gemfinder</button></div>`];
  let tileIndex = 0;
  const tile = set => {
    const year = setYear(set);
    if (year) set.year = year;
    const prog = setProgressFor(set);
    const eager = tileIndex < 4;
    tileIndex += 1;
    html.push(setTileHtml(set, prog, eager));
  };
  if (closest) {
    const SP = window.BinderSetProgress;
    const ranked = [];
    meta.sets.forEach(set => {
      if (!set || imageless.has(set.id) || !setMatchesQuery(set, query)) return;
      const prog = setProgressFor(set);
      if (!(prog.owned >= 1) || !(prog.total > 0) || prog.pct == null) return;
      ranked.push({ id:set.id, name:set.name, owned:prog.owned, total:prog.total, pct:prog.pct, set });
    });
    const ordered = SP ? SP.sortClosest(ranked) : ranked;
    if (ordered.length) {
      html.push(`<h2 class="era-h">Closest to complete <span class="fine">${ordered.length}</span></h2><div class="set-grid">`);
      ordered.forEach(row => tile(row.set));
      html.push(`</div>`);
    }
  } else {
    const groups = new Map();
    meta.sets.forEach(set => {
      if (!set || imageless.has(set.id) || !setMatchesQuery(set, query)) return;
      const era = eraOf(set.id);
      if (!groups.has(era)) groups.set(era, []);
      groups.get(era).push(set);
    });
    ERA_ORDER.forEach(era => {
      const list = groups.get(era);
      if (!list || !list.length) return;
      html.push(`<h2 class="era-h">${esc(era)} <span class="fine">${list.length}</span></h2><div class="set-grid">`);
      list.forEach(tile);
      html.push(`</div>`);
    });
  }
  if (!meta.ready && !meta.sets.length) html.push(`<p class="fine">The catalog is still loading.</p>`);
  else if (html.length === 3) html.push(closest ? `<p class="empty-state">No set is started yet. Own a saved card and it sorts to the top. ${toad()}</p>` : `<p class="empty-state">No sets match. ${toad()}</p>`);
  const focused = document.activeElement && document.activeElement.id === "setFind";
  const caret = focused ? document.activeElement.selectionStart : null;
  root.innerHTML = html.join("");
  const find = document.getElementById("setFind");
  if (find) {
    find.oninput = () => renderSets();
    if (focused) { find.focus(); if (caret != null) find.setSelectionRange(caret, caret); }
  }
  root.querySelectorAll(".set-open[data-set]").forEach(btn => btn.onclick = () => openSet(btn.dataset.set));
  root.querySelectorAll("[data-open-set]").forEach(bar => {
    const open = () => openSet(bar.dataset.openSet);
    bar.addEventListener("click", open);
    bar.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      open();
    });
  });
  const sortBtn = document.getElementById("setSortClosest");
  if (sortBtn) sortBtn.onclick = () => {
    ensureSetProgressSort();
    setProgressSort = setProgressSort === "closest" ? "" : "closest";
    const SP = window.BinderSetProgress;
    if (SP) { try { SP.writePref(localStorage, setProgressSort); } catch (e) {} }
    renderSets();
    const again = document.getElementById("setSortClosest");
    if (again) again.focus();
  };
  const gemBtn = document.getElementById("openGemfinder");
  if (gemBtn) gemBtn.onclick = () => setGemMode(true);
  bindBrowseModes(root);
  bindSetArt(root);
}
async function openSet(id){
  browseMode = null;
  countEvent("set-mode");
  const known = meta.sets.find(s => s.id === id) || { id, name:id };
  flipPage = 0;
  setView = { id, name:known.name, cards:[], release:"", loading:true };
  renderSets();
  try {
    const set = await getJson(TCGDEX + "/sets/" + encodeURIComponent(id));
    const cards = (set.cards || []).slice().sort((a, b) => numId(a.localId) - numId(b.localId));
    if (!cards.some(c => safeImg(c && c.image))) imageless.add(id);
    rememberSetList(id, { cards, release:set.releaseDate || "", name:set.name || known.name || id });
    if (setView && setView.id === id) {
      const previous = setView;
      const mode = previous.mode === "missing" ? "missing" : "flip";
      setView = {
        id, name:set.name || known.name, release:(set.releaseDate || "").slice(0, 4), cards, mode, loading:false,
        missBuilt: mode === "missing" ? !!previous.missBuilt : false,
        missLeft: mode === "missing" ? previous.missLeft : null,
        missBusy: false
      };
      const tile = meta.sets.find(s => s.id === id);
      if (tile) tile.year = setView.release;
    }
  } catch (e) {
    if (setView && setView.id === id) { setView.loading = false; setView.error = true; }
  }
  if (tab === "sets") renderSets();
}
function savedIds(){
  const ids = new Set(wish.map(c => c.id));
  binderState.binders.forEach(b => b.cards.forEach(c => ids.add(c.id)));
  return ids;
}
function renderSetPage(root){
  const s = setView;
  ensureSetSort();
  if (s.mode !== "missing") ensureSetPools();
  const focusId = document.activeElement && document.activeElement.id;
  const knownSet = meta.sets.find(x => x.id === s.id);
  const total = setTotal(knownSet) || s.cards.length || 0;
  const saved = wishInSet(s.id);
  const owned = clampedOwned(countOwnedInSet(s.id, s.cards), total);
  const pct = total ? Math.max(0, Math.min(100, Math.round(saved / total * 100))) : 0;
  const progressLine = (total ? saved + " of " + total : String(saved)) + " on your wishlist" + (owned ? " · " + owned + " owned" : "");
  if (s.mode !== "flip" && s.mode !== "about" && s.mode !== "missing") s.mode = "flip";
  const art = setArtUrl(knownSet);
  const logo = art ? `<img class="setlogo" alt="" src="${esc(art)}" data-symbol="${esc((knownSet && knownSet.symbol) || "")}">` : "";
  const knownProg = setProgressFor(knownSet || { id:s.id, name:s.name });
  const knownBar = progressBarMarkup(knownSet || { id:s.id, name:s.name }, knownProg, false);
  const pagesOn = s.mode !== "missing";
  const market = pagesOn ? setMarketModel(s) : null;
  const marketHtml = market ? setSummaryHtml(s, market) : "";
  root.innerHTML = `<div class="setpage"><div class="sethead"><button class="chip" id="backSets" type="button" aria-label="All sets">←</button>
    ${logo}<div class="setname"><h2 title="${esc(s.name)}">${esc(s.name)}</h2><p class="fine">${esc([s.release, eraOf(s.id), total ? total + " cards" : ""].filter(Boolean).join(" · "))}</p></div></div>
    <div class="setstats">
      <div class="setmeter"><p class="fine" id="setProgress">${esc(progressLine)}</p><div class="bar" aria-hidden="true"><span style="width:${total ? pct : 0}%"></span></div>${knownBar}</div>
      <div class="setactions" role="group" aria-label="Set view">
        <button class="chip${pagesOn ? " on" : ""}" id="showPages" type="button" aria-pressed="${pagesOn ? "true" : "false"}">Pages</button>
        <button class="chip${pagesOn ? "" : " on"}" id="showMissing" type="button" aria-pressed="${pagesOn ? "false" : "true"}">Missing</button>
        <button class="chip go" id="swipeSet" type="button">Swipe this set</button>
      </div>
    </div>
    ${marketHtml}
    <div class="setflip" id="setBody"></div></div>`;
  bindSetArt(root);
  bindSetMarket(root, s);
  document.getElementById("backSets").onclick = () => { setView = null; renderSets(); paintContext(); };
  document.getElementById("showPages").onclick = () => {
    if (s.mode !== "missing") return;
    s.mode = "flip";
    renderSets();
  };
  document.getElementById("showMissing").onclick = () => {
    if (s.mode === "missing") return;
    s.mode = "missing";
    s.missBuilt = false;
    s.missLeft = null;
    s.missBusy = false;
    renderSets();
  };
  document.getElementById("swipeSet").onclick = () => {
    binderState.discoveryId = "";
    saveBinders();
    dropHeldFilters();
    filters = blankFilters();
    filters.set = s.id;
    saveFilters();
    showTab("hunt");
    restart();
    announce("Swiping " + s.name + ". Right-swipes join your wishlist.");
  };
  const body = document.getElementById("setBody");
  if (s.mode === "missing") {
    renderMissingDeck(body);
    restoreSetFocus(focusId);
    paintContext();
    return;
  }
  if (s.loading) { body.innerHTML = `<p>Shuffling ${esc(s.name)}…</p>`; restoreSetFocus(focusId); return; }
  if (s.error) { body.innerHTML = `<p class="warn">This set didn't load.</p>`; return; }
  if (!s.cards.some(c => safeImg(c && c.image))) {
    body.innerHTML = `<p class="empty-state">No card images for this set yet. ${toad()}</p>`;
    paintContext();
    return;
  }
  const M = window.BinderSetMarket;
  const ordered = M && market ? M.sortCards(market.rows, setSort) : s.cards.slice();
  const pages = Math.max(1, Math.ceil(ordered.length / 9));
  if (flipPage >= pages) flipPage = 0;
  const slice = ordered.slice(flipPage * 9, flipPage * 9 + 9);
  body.innerHTML = `<div class="spread"><div class="paper" id="setPaper"><h3>Page ${flipPage + 1}</h3><div class="pockets" id="setPockets"></div></div>
    <div class="pager"><button class="chip" id="setPrev" type="button" aria-label="Previous page">←</button><span class="pagefoot">${flipPage + 1} / ${pages}</span><button class="chip" id="setNext" type="button" aria-label="Next page">→</button></div></div>`;
  const host = document.getElementById("setPockets");
  slice.forEach(c => {
    const pocket = document.createElement("article");
    const ownedCard = ownedIds.has(c.id);
    pocket.className = "pocket" + (ownedCard ? " owned" : "");
    const on = wish.some(w => w.id === c.id);
    const number = c.localId || "";
    const priceHtml = c.label ? `<span class="pocket-price${c.price != null ? "" : " missing"}">${esc(c.label)}</span>` : "";
    const openLabel = [c.name, s.name, number ? "#" + number : "", c.label || "", ownedCard ? "owned" : "wanted"].filter(Boolean).join(", ");
    pocket.innerHTML = `<button type="button" class="open" aria-label="${esc(openLabel)}"><img alt="" draggable="false" decoding="async" loading="lazy">${priceHtml}</button><b class="sr-only">${esc(c.name)}</b><button class="iconish heart${on ? " on" : ""}" type="button" aria-pressed="${on ? "true" : "false"}" aria-label="${on ? esc(c.name) + " is on your wishlist" : "Add " + esc(c.name) + " to wishlist"}">${on ? "♥" : "♡"}</button>${ownedCard ? `<span class="owned-mark" aria-hidden="true"></span>` : ""}`;
    const img = pocket.querySelector("img");
    img.alt = c.name + " – " + s.name + " #" + (c.localId || "");
    img.draggable = false;
    img.addEventListener("dragstart", e => e.preventDefault());
    const base = safeImg(c.image);
    const stub = { id: c.id, name: c.name, setId: s.id, number: c.localId, image: c.image };
    const urls = window.BinderArt && BinderArt.chain ? BinderArt.chain(stub) : (base ? [base + "/high.webp", base + "/low.webp"] : []);
    if (!urls.length) img.replaceWith(binderMissingArt({ name:c.name, set:s.name, number:c.localId }));
    else {
      followArt(img, urls, () => binderMissingArt({ name:c.name, set:s.name, number:c.localId }));
      img.src = urls[0];
    }
    pocket.querySelector(".open").onclick = () => openProfile({ id:c.id, name:c.name, image:c.image, localId:c.localId });
    pocket.querySelector(".heart").onclick = async () => {
      let card = cardCache.get(c.id);
      try { card = card || await hydrate({ id:c.id, image:c.image, localId:c.localId }); } catch (e) { card = { id:c.id, name:c.name, set:s.name, setId:s.id, number:c.localId, img:c.image ? c.image + "/high.webp" : "", thumb:c.image ? c.image + "/low.webp" : "" }; }
      addWish(card);
      const binder = discoveryBinder();
      if (binder) addToBinder(binder, card);
      announce("Saved " + c.name + " to your wishlist" + (binder ? " and " + binder.name : "") + ".");
      renderSets();
    };
    host.append(pocket);
  });
  while (host.children.length < 9) {
    const empty = document.createElement("div");
    empty.className = "pocket empty";
    empty.setAttribute("aria-hidden", "true");
    host.append(empty);
  }
  const turn = (delta) => {
    const paper = document.getElementById("setPaper");
    const next = Math.min(pages - 1, Math.max(0, flipPage + delta));
    if (next === flipPage) return;
    const go = () => { flipPage = next; renderSets(); };
    if (reduceMotion() || !paper) go();
    else { paper.classList.add("turning"); setTimeout(go, 450); if (settings.sound) playTone(180); }
  };
  /* Swipe the page sideways to turn it, like the binder. */
  const paperEl = document.getElementById("setPaper");
  if (paperEl) {
    let sx = 0, sy = 0, pid = null;
    paperEl.addEventListener("pointerdown", e => { if (e.button) return; pid = e.pointerId; sx = e.clientX; sy = e.clientY; });
    paperEl.addEventListener("pointerup", e => {
      if (e.pointerId !== pid) return;
      pid = null;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) turn(dx < 0 ? 1 : -1);
    });
    paperEl.addEventListener("pointercancel", () => { pid = null; });
  }
  document.getElementById("setPrev").onclick = () => turn(-1);
  document.getElementById("setNext").onclick = () => turn(1);
  restoreSetFocus(focusId);
  paintContext();
}
function restoreSetFocus(focusId){
  if (!focusId) return;
  const same = document.getElementById(focusId);
  if (same) { same.focus(); return; }
  if (focusId === "missCard" || focusId === "missPass" || focusId === "missWish") {
    const back = document.getElementById("missingBack") || document.getElementById("missAgain") || document.getElementById("showPages");
    if (back) back.focus();
  }
}
function missingDeckCard(row){
  const art = window.BinderArt && BinderArt.artFor ? BinderArt.artFor(row.id) : {};
  return {
    id: row.id,
    name: row.name || "Card",
    set: (setView && setView.name) || "",
    setId: row.setId || (setView && setView.id) || "",
    number: row.number || "",
    image: art.image || "",
    img: art.img || "",
    thumb: art.thumb || "",
    backup: art.backup || ""
  };
}
function advanceMissing(dir){
  const view = setView;
  if (!view || view.mode !== "missing" || view.missBusy) return;
  const queue = view.missLeft || [];
  const card = queue[0];
  if (!card) return;
  view.missBusy = true;
  const el = document.getElementById("missCard");
  const go = () => {
    const current = setView;
    if (!current || current.id !== view.id || current.mode !== "missing") {
      view.missBusy = false;
      return;
    }
    const live = current.missLeft || [];
    if (!live[0] || live[0].id !== card.id) {
      current.missBusy = false;
      return;
    }
    current.missLeft = live.slice(1);
    current.missBusy = false;
    if (dir > 0) {
      const added = addWish(card);
      announce((added ? "Saved " : "Already had ") + (card.name || "Card") + " on your wishlist.");
    } else {
      announce("Passed " + (card.name || "Card") + ".");
      notePassed(card);
    }
    renderSets();
  };
  if (!el || reduceMotion()) { go(); return; }
  el.style.transition = "transform .18s ease-out";
  el.style.transform = `translate3d(${dir * 120}%, 0, 0) rotate(${dir * 8}deg)`;
  setTimeout(go, 190);
}
function bindMissingCard(el){
  if (!el) return;
  let sx = 0, sy = 0, dx = 0, pid = null, dragged = false;
  const like = el.querySelector(".like");
  const nope = el.querySelector(".nope");
  el.addEventListener("pointerdown", event => {
    if (event.button) return;
    pid = event.pointerId;
    sx = event.clientX;
    sy = event.clientY;
    dx = 0;
    dragged = false;
    el.style.transition = "none";
    try { el.setPointerCapture(pid); } catch (e) {}
  });
  el.addEventListener("pointermove", event => {
    if (event.pointerId !== pid) return;
    dx = event.clientX - sx;
    const dy = event.clientY - sy;
    if (!dragged && Math.hypot(dx, dy) > 8) dragged = true;
    if (!dragged) return;
    el.style.transform = `translate3d(${dx}px, 0, 0) rotate(${Math.max(-12, Math.min(12, dx / 18))}deg)`;
    if (like) like.style.opacity = String(Math.max(0, dx / 110));
    if (nope) nope.style.opacity = String(Math.max(0, -dx / 110));
  });
  const finish = event => {
    if (event.pointerId !== pid) return;
    pid = null;
    const dy = event.clientY - sy;
    if (dragged && Math.abs(dx) > 72 && Math.abs(dx) > Math.abs(dy)) {
      advanceMissing(dx > 0 ? 1 : -1);
      return;
    }
    el.style.transition = reduceMotion() ? "none" : "transform .2s ease";
    el.style.transform = "";
    if (like) like.style.opacity = "0";
    if (nope) nope.style.opacity = "0";
  };
  el.addEventListener("pointerup", finish);
  el.addEventListener("pointercancel", finish);
}
function missingActions(primary){
  return `<div class="huntpicks">${primary}<button class="chip" id="missingBack" type="button">Back to the set</button><button class="chip" id="missingAll" type="button">All sets</button></div>`;
}
function bindMissingExits(){
  const back = document.getElementById("missingBack");
  const all = document.getElementById("missingAll");
  const again = document.getElementById("missAgain");
  if (back) back.onclick = () => { if (setView) setView.mode = "flip"; renderSets(); };
  if (all) all.onclick = () => { setView = null; renderSets(); paintContext(); };
  if (again) again.onclick = () => {
    if (!setView) return;
    setView.missBuilt = false;
    setView.missLeft = null;
    setView.missBusy = false;
    renderSets();
  };
}
function renderMissingDeck(body){
  const view = setView;
  if (!view) return;
  const SP = window.BinderSetProgress;
  const prog = setProgressFor({ id: view.id, name: view.name });
  if (!view.missBuilt) {
    if (!(scrydex && scrydex.ready)) {
      body.innerHTML = `<p class="fine" role="status">Reading saved cards…</p>`;
      return;
    }
    view.missBuilt = true;
    view.missLeft = (prog.missing || []).map(missingDeckCard);
  }
  const queue = view.missLeft || [];
  const state = SP ? SP.deckState(prog, queue) : (prog.total ? (prog.complete ? "complete" : (queue.length ? "deck" : "end")) : "unknown");
  const name = view.name || "This set";
  if (state === "unknown") {
    body.innerHTML = `<div class="set-end" role="status"><h3>No cards saved yet</h3><p>This set has no cards in the saved file, so there is no missing pile and no percentage.</p>${toad()}${missingActions("")}</div>`;
    bindMissingExits();
    return;
  }
  if (state === "complete") {
    body.innerHTML = `<div class="set-celebrate" role="status"><img class="celebrate-logo" src="assets/brand/two-toads-logo.png" alt="" width="96" height="96">${toad()}<h3>Set complete</h3><p>You own every saved card in ${esc(name)}.</p><p class="fine">${prog.owned} of ${prog.total}</p>${missingActions("")}</div>`;
    const logo = body.querySelector(".celebrate-logo");
    if (logo) logo.addEventListener("error", () => logo.remove());
    bindMissingExits();
    return;
  }
  if (state === "end") {
    body.innerHTML = `<div class="set-end" role="status"><h3>That's the missing pile</h3><p>You have been through every saved card in ${esc(name)} that you do not own yet. Wishlist saves stay on your list.</p>${toad()}${missingActions(`<button class="chip" id="missAgain" type="button">See them again</button>`)}</div>`;
    bindMissingExits();
    return;
  }
  const card = queue[0];
  const left = queue.length;
  const countLine = left === 1 ? "1 card still missing" : left + " cards still missing";
  body.innerHTML = `<div class="missdeck"><div class="missstage"><div class="misscard" id="missCard" tabindex="0" role="group" aria-label="${esc(card.name + ", " + name + " #" + card.number + ". Swipe right or press the right arrow to wishlist. Swipe left or press the left arrow to pass.")}"><div class="art"></div><span class="stamp like">WISH!</span><span class="stamp nope">PASS</span></div></div><p class="fine misscount" id="missCount">${esc(countLine)}</p><div class="missacts"><button class="chip" id="missPass" type="button" aria-label="${esc("Pass " + card.name)}">Pass</button><button class="chip go" id="missWish" type="button" aria-label="${esc("Add " + card.name + " to wishlist")}">Wishlist</button></div></div>`;
  const host = body.querySelector(".art");
  if (host) paintArt(host, card, { large:true, priority:"high" });
  bindMissingCard(document.getElementById("missCard"));
  const deck = body.querySelector(".missdeck");
  if (deck) deck.addEventListener("keydown", event => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    event.stopPropagation();
    advanceMissing(event.key === "ArrowRight" ? 1 : -1);
  });
  const pass = document.getElementById("missPass");
  const wishBtn = document.getElementById("missWish");
  if (pass) pass.onclick = () => advanceMissing(-1);
  if (wishBtn) wishBtn.onclick = () => advanceMissing(1);
}

function coverColor(value, optional){
  const raw = String(value || "");
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  return optional ? "" : "#E9D5C0";
}
/* Up to three cards fanned out, so a binder shows what is inside it. */
function peekMarkup(list, cls){
  const imgs = [];
  (list || []).forEach(card => {
    if (imgs.length >= 3 || !card) return;
    const urls = artUrls(card, false);
    if (!urls.length) return;
    const rest = urls.slice(1).join("|");
    imgs.push(`<img alt="" src="${esc(urls[0])}" data-art="${esc(rest)}" loading="lazy" decoding="async" onerror="if(!(window.BinderArt&&window.BinderArt.step(this)))this.remove()">`);
  });
  if (!imgs.length) return `<span class="${cls} empty" aria-hidden="true"><i></i><i></i><i></i></span>`;
  return `<span class="${cls}" aria-hidden="true">${imgs.join("")}</span>`;
}
let targetsAssets = null;
function ensureTargets(){
  if (window.BinderTargets) return Promise.resolve(window.BinderTargets);
  if (targetsAssets) return targetsAssets;
  targetsAssets = loadStyle("css/targets.css").then(() => loadScript("js/targets.js")).then(() => window.BinderTargets);
  targetsAssets.catch(() => { targetsAssets = null; });
  return targetsAssets;
}
function targetMarket(card){
  if (!card || !scrydex.ready || !window.BinderTargets) return null;
  try {
    const points = scryHistory(card);
    if (points && points.length) {
      const last = points[points.length - 1];
      const amount = window.BinderTargets.cents(last && last.value);
      if (amount) return amount;
    }
  } catch (e) {}
  const quote = window.BinderTargets.quoteRecord(scryRecord(card));
  return quote ? quote.latest : null;
}
function noteDealVisits(){
  const T = window.BinderTargets;
  if (!T || !scrydex.ready) return visitPrior;
  if (!dealsOpenedAt) dealsOpenedAt = Date.now();
  const stored = T.read(localStorage);
  const quotes = [];
  wish.forEach(card => {
    if (!card || !card.id || !stored[card.id] || visitLocked.has(card.id)) return;
    const market = targetMarket(card);
    if (!market) return;
    quotes.push({ id:card.id, market });
    visitLocked.add(card.id);
  });
  if (quotes.length) {
    const prior = T.rememberVisit(localStorage, quotes, dealsOpenedAt);
    Object.keys(prior).forEach(id => { visitPrior[id] = prior[id]; });
  }
  return visitPrior;
}
function currentDeals(){
  const T = window.BinderTargets;
  if (!T || !scrydex.ready) return [];
  const prior = noteDealVisits();
  const stored = T.read(localStorage);
  const rows = [];
  wish.forEach(card => {
    if (!card || !card.id || !stored[card.id]) return;
    rows.push({ id:card.id, name:card.name || "Card", market:targetMarket(card), target:stored[card.id], visit:prior[card.id] });
  });
  return T.listDeals(rows);
}
function paintDealsBadge(){
  let count = 0;
  try { count = currentDeals().length; }
  catch (e) { count = 0; }
  if (!Number.isFinite(count) || count < 1) count = 0;
  const label = count === 1 ? "1 deal" : count + " deals";
  document.querySelectorAll('.tabbtn[data-tab="binders"]').forEach(btn => {
    let badge = btn.querySelector(":scope > .deals-badge");
    let note = btn.querySelector(":scope > .deals-note");
    btn.removeAttribute("aria-label");
    if (!count) {
      if (badge) badge.remove();
      if (note) note.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "deals-badge";
      badge.setAttribute("aria-hidden", "true");
      btn.append(badge);
    }
    badge.hidden = false;
    badge.textContent = count > 99 ? "99+" : String(count);
    if (!note) {
      note = document.createElement("span");
      note.className = "sr-only deals-note";
      btn.append(note);
    }
    note.textContent = ", " + label;
  });
  document.querySelectorAll("[data-deals-count]").forEach(badge => {
    badge.hidden = !count;
    badge.textContent = count > 99 ? "99+" : String(count);
  });
  const chip = document.getElementById("openDeals");
  if (chip && chip.classList.contains("chip")) {
    const face = count ? "Deals · " + count : "Deals";
    chip.textContent = face;
    if (count) chip.setAttribute("aria-label", face + ", " + label);
    else chip.removeAttribute("aria-label");
  }
  const row = document.querySelector(".deals-row");
  if (row) {
    row.removeAttribute("aria-label");
    const copy = row.querySelector(".deals-copy");
    let note = row.querySelector(".deals-note");
    if (copy && count) {
      if (!note) {
        note = document.createElement("span");
        note.className = "sr-only deals-note";
        copy.append(note);
      }
      note.textContent = ", " + label;
    } else if (note) note.remove();
  }
}
function refreshDeals(){
  paintDealsBadge();
  if (tab === "binders" && binderView && binderView.kind === "deals") {
    const root = document.getElementById("bindersScroll");
    if (root && root.querySelector("#dealsBody")) fillDeals(root);
  }
}
function openDeals(from){
  dealsFrom = from === "wish" ? "wish" : "shelf";
  binderView = { kind:"deals" };
  if (tab !== "binders") showTab("binders");
  else renderBinders();
}
function closeDeals(){
  const from = dealsFrom;
  if (from === "wish") { binderView = { kind:"wish" }; flipPage = 0; }
  else binderView = null;
  renderBinders();
  const next = document.getElementById("openDeals") || document.getElementById("openWish");
  if (next) next.focus();
}
let moversAssets = null;
function ensureMovers(){
  if (window.BinderMoversUI && window.BinderMovers) return Promise.resolve(window.BinderMoversUI);
  if (moversAssets) return moversAssets;
  moversAssets = loadStyle("css/movers.css").then(() => loadScript("js/movers.js")).then(() => loadScript("js/movers-ui.js")).then(() => window.BinderMoversUI);
  moversAssets.catch(() => { moversAssets = null; });
  return moversAssets;
}
function moversHooks(){
  return {
    cards: () => (scrydex && scrydex.cards) || {},
    ready: () => !!(scrydex && scrydex.ready),
    load: () => (typeof loadScrydex === "function" ? loadScrydex() : Promise.resolve()),
    wishIds: () => (Array.isArray(wish) ? wish.map(card => card && card.id).filter(Boolean) : []),
    ownedIds: () => (ownedIds ? [...ownedIds] : []),
    storage: window.localStorage,
    setName: id => { try { return setName(id) || ""; } catch (e) { return ""; } },
    onBack: () => {
      binderView = null;
      renderBinders();
      const next = document.getElementById("openMovers") || document.getElementById("openWish");
      if (next) next.focus();
    },
    onOpen: stub => openMoverCard(stub),
    onSwipe: cards => swipeMovers(cards)
  };
}
function renderMovers(root){
  if (!root) return;
  root.classList.remove("reading");
  if (window.BinderMoversUI) {
    window.BinderMoversUI.open(root, moversHooks());
    paintContext();
    return;
  }
  root.innerHTML = `<div class="movers-wrap"><div class="booktools"><button class="chip" id="backMovers" type="button">All binders</button></div><h2 class="movers-title" id="moversTitle">Market movers</h2><p class="movers-lead" role="status">Opening market movers…</p></div>`;
  const back = document.getElementById("backMovers");
  if (back) back.onclick = () => { binderView = null; renderBinders(); };
  paintContext();
  ensureMovers().then(() => {
    if (!(tab === "binders" && binderView && binderView.kind === "movers")) return;
    if (window.BinderMoversUI) window.BinderMoversUI.open(root, moversHooks());
  }).catch(() => {
    if (root) root.innerHTML = `<div class="movers-wrap"><div class="booktools"><button class="chip" id="backMovers" type="button">All binders</button></div><p class="empty-state">Market movers didn't load. Open the shelf again in a moment.</p></div>`;
    const again = document.getElementById("backMovers");
    if (again) again.onclick = () => { binderView = null; renderBinders(); };
  });
}
function openMovers(){
  binderView = { kind:"movers" };
  if (tab !== "binders") showTab("binders");
  else renderBinders();
}
function secondLookHooks(){
  return {
    storage: window.localStorage,
    ready: () => !!(scrydex && scrydex.ready),
    load: () => (typeof loadScrydex === "function" ? loadScrydex() : Promise.resolve()),
    priceOf: id => secondLookPrice(id),
    onBack: () => {
      binderView = null;
      renderBinders();
      const next = document.getElementById("openSecondLook") || document.getElementById("openWish");
      if (next) next.focus();
    },
    onOpen: row => openSecondLookCard(row),
    onRescue: row => rescuePassed(row),
    onDismiss: row => dismissPassed(row),
    onClear: () => {
      queueSecondLook({ op:"clear" });
      announce("Second Look pile cleared.");
      if (window.BinderSecondLookUI) window.BinderSecondLookUI.refresh();
    }
  };
}
function renderSecondLook(root){
  if (!root) return;
  root.classList.remove("reading");
  if (window.BinderSecondLookUI && window.BinderSecondLook) {
    window.BinderSecondLookUI.open(root, secondLookHooks());
    paintContext();
    return;
  }
  root.innerHTML = `<div class="second-look-wrap"><div class="booktools"><button class="chip" id="backSecondLook" type="button">All binders</button></div><h2 class="second-look-title" id="secondLookTitle">Second Look</h2><p class="second-look-lead" role="status">Opening Second Look…</p></div>`;
  const back = document.getElementById("backSecondLook");
  if (back) back.onclick = () => { binderView = null; renderBinders(); };
  paintContext();
  ensureSecondLook().then(() => {
    if (!(tab === "binders" && binderView && binderView.kind === "secondlook")) return;
    flushSecondLookPending();
    if (window.BinderSecondLookUI) window.BinderSecondLookUI.open(root, secondLookHooks());
  }).catch(() => {
    if (root) root.innerHTML = `<div class="second-look-wrap"><div class="booktools"><button class="chip" id="backSecondLook" type="button">All binders</button></div><p class="empty-state">Second Look didn't load. Open the shelf again in a moment.</p></div>`;
    const again = document.getElementById("backSecondLook");
    if (again) again.onclick = () => { binderView = null; renderBinders(); };
  });
}
function openSecondLook(){
  binderView = { kind:"secondlook" };
  if (tab !== "binders") showTab("binders");
  else renderBinders();
}
function openSecondLookCard(row){
  if (!row || !row.id) return;
  const stub = { id: row.id, name: row.name || "Card", set: row.set || "", thumb: row.img || "", img: row.img || "" };
  const cached = cardCache.get(stub.id);
  openProfile(cached || stub);
  if (cached) return;
  hydrate(stub).then(full => {
    if (!full || !profilePinned || !profileCard || profileCard.id !== stub.id) return;
    renderProfile(full);
  }).catch(() => {});
}
function rescuePassed(row){
  if (!row || !row.id) return;
  const kept = { id: row.id, name: row.name || "Card", set: row.set || "", img: row.img || "", price: row.price, at: row.at };
  const card = cardCache.get(row.id) || { id: kept.id, name: kept.name, set: kept.set, thumb: kept.img, img: kept.img };
  const added = addWish(card);
  announce((added ? "Rescued " : "Already had ") + (card.name || "Card") + " on your wishlist.");
  showToast((added ? "Rescued " : "Already on wishlist: ") + (card.name || "Card"), () => {
    if (added) removeFromWish(card.id);
    queueSecondLook({ op:"remember", rec: kept });
    if (tab === "binders" && binderView && binderView.kind === "secondlook") renderBinders();
  });
  if (tab === "binders" && binderView && binderView.kind === "secondlook") renderBinders();
}
function dismissPassed(row){
  if (!row || !row.id) return;
  forgetPassed(row.id);
  announce("Dismissed " + (row.name || "Card") + " for good.");
  if (tab === "binders" && binderView && binderView.kind === "secondlook") renderBinders();
}
function openMoverCard(stub){
  if (!stub || !stub.id) return;
  const cached = cardCache.get(stub.id);
  openProfile(cached || stub);
  if (cached) return;
  hydrate(stub).then(full => {
    if (!full || !profilePinned || !profileCard || profileCard.id !== stub.id) return;
    renderProfile(full);
  }).catch(() => {});
}
function swipeMovers(cards){
  const ready = [];
  (Array.isArray(cards) ? cards : []).forEach(card => {
    if (!card || !card.id || isDigital(card) || !knownArt(card).length) return;
    card.mover = true;
    ready.push(card);
  });
  if (!ready.length) {
    moverQueue = [];
    moverHunt = false;
    if (tab !== "hunt") showTab("hunt");
    announce("No movers to swipe. The usual hunt is open.");
    return;
  }
  moverQueue = ready;
  moverHunt = true;
  restart({ keepMovers:true, skipFilterWrite:true });
  if (tab !== "hunt") showTab("hunt");
  else paintContext();
  announce("Swiping market movers. The usual hunt continues after this list.");
  if (deck) deck.focus();
}
function renderDeals(root){
  if (!root) return;
  const token = ++dealsToken;
  root.classList.remove("reading");
  const backLabel = dealsFrom === "wish" ? "Wishlist" : "All binders";
  root.innerHTML = `<div class="deals-wrap"><div class="booktools"><button class="chip" id="backDeals" type="button">${esc(backLabel)}</button></div><h2 class="deals-title" id="dealsTitle">Deals</h2><div id="dealsBody"><p class="deals-lead" role="status">Checking cached prices…</p></div></div>`;
  const back = document.getElementById("backDeals");
  if (back) back.onclick = () => closeDeals();
  paintContext();
  ensureTargets().then(() => {
    if (token !== dealsToken) return;
    if (!(tab === "binders" && binderView && binderView.kind === "deals")) return;
    fillDeals(root);
    if (wide() && !profilePinned) paintSide();
  }).catch(() => {
    const body = document.getElementById("dealsBody");
    if (token === dealsToken && body) body.innerHTML = `<p class="empty-state">Deals didn't load. Open the shelf again in a moment.</p>`;
  });
}
function dealEmpty(storedCount){
  if (!wish.length) {
    return `<div class="empty-state deals-empty"><h3>No deals yet</h3><p>Swipe right on a card in Hunt. Then open that card and set Alert me at a price. When the cached market hits it, the card shows up here.</p></div>`;
  }
  if (!storedCount) {
    return `<div class="empty-state deals-empty"><h3>No deals yet</h3><p>Set a target on a wishlisted card. A suggestion starts about 10% under the cached market, and you can change it or clear it.</p><ol><li>Open a card on your wishlist.</li><li>Under Price alert, set Alert me at a price.</li><li>Come back here when that price lands, or when the card drops since you saved it.</li></ol></div>`;
  }
  const alerts = storedCount === 1 ? "1 alert is set" : storedCount + " alerts are set";
  return `<div class="empty-state deals-empty"><h3>Nothing at your targets yet</h3><p>${esc(alerts)}. A card shows up here when the cached market hits its target, or drops at least 10% since you saved it. A card with no cached price can't join this shelf.</p></div>`;
}
function fillDeals(root){
  const body = root ? root.querySelector("#dealsBody") : null;
  const T = window.BinderTargets;
  if (!body || !T) return;
  if (!scrydex.ready) {
    body.innerHTML = `<p class="deals-lead" role="status">Checking cached prices…</p>`;
    if (typeof loadScrydex === "function") {
      const pending = loadScrydex();
      if (pending && pending.then) pending.then(() => { if (binderView && binderView.kind === "deals") fillDeals(root); });
    }
    return;
  }
  const stored = T.read(localStorage);
  let storedCount = 0;
  wish.forEach(card => { if (card && card.id && stored[card.id]) storedCount++; });
  const deals = currentDeals();
  if (!deals.length) {
    body.innerHTML = dealEmpty(storedCount);
    paintDealsBadge();
    return;
  }
  const status = deals.length === 1 ? "1 deal, best first." : deals.length + " deals, best first.";
  const rendered = deals.map(deal => {
    const card = wish.find(c => c && c.id === deal.id) || { id:deal.id, name:deal.name };
    const now = T.moneyText(deal.market);
    const goal = T.moneyText(deal.target.price);
    if (!now || !goal) return "";
    const lines = T.dealLines(deal).map(line => `<span class="fine">${esc(line)}</span>`).join("");
    const meta = [card.set, card.number ? "#" + card.number : ""].filter(Boolean).join(" · ");
    return `<li><button type="button" class="deal-row" data-deal="${esc(deal.id)}"><span class="deal-art" data-art="${esc(deal.id)}"></span><span class="deal-copy"><b>${esc(card.name || deal.name || "Card")}</b>${meta ? `<span class="fine">${esc(meta)}</span>` : ""}<span class="deal-prices"><span>Now ${esc(now)}</span><span>Target ${esc(goal)}</span></span>${lines}<span class="sr-only">Open profile</span></span></button></li>`;
  }).filter(Boolean);
  if (!rendered.length) {
    body.innerHTML = dealEmpty(storedCount);
    paintDealsBadge();
    return;
  }
  body.innerHTML = `<p class="deals-lead" role="status">${esc(status)} Cached raw prices, in US dollars.</p><ul class="deals-list">${rendered.join("")}</ul>`;
  body.querySelectorAll(".deal-row").forEach((btn, index) => {
    const card = wish.find(c => c && c.id === btn.dataset.deal);
    const art = btn.querySelector(".deal-art");
    if (art && card) {
      paintArt(art, card, { priority:index ? "low" : "auto", lazy:index > 0 });
      const img = art.querySelector("img");
      if (img) img.alt = "";
    }
    btn.onclick = () => {
      if (!card) return;
      popBtn(btn);
      openProfile(card);
    };
  });
  paintDealsBadge();
}
function mountTarget(card){
  if (!card || !document.getElementById("targetSlot")) return;
  const paint = () => {
    if (!profileCard || profileCard.id !== card.id || !document.getElementById("targetSlot")) return;
    paintTargetSlot(cardCache.get(card.id) || card);
  };
  paint();
  if (window.BinderTargets) return;
  ensureTargets().then(paint).catch(() => {});
}
function paintTargetSlot(card, focusId){
  const slot = document.getElementById("targetSlot");
  if (!slot || !card) return;
  const onWish = wish.some(w => w.id === card.id);
  if (!onWish) { slot.remove(); return; }
  const T = window.BinderTargets;
  if (!T || !scrydex.ready) {
    slot.innerHTML = `<section class="target-box" aria-labelledby="targetHeading"><h3 id="targetHeading">Price alert</h3><p class="fine" role="status">Checking the cached price…</p></section>`;
    return;
  }
  const market = targetMarket(card);
  const marketText = T.moneyText(market);
  if (!marketText) {
    slot.innerHTML = `<section class="target-box" aria-labelledby="targetHeading"><h3 id="targetHeading">Price alert</h3><p>No cached market price for this card yet, so a target can't be set. Alerts use the saved price file, not a live lookup.</p></section>`;
    return;
  }
  const stored = T.read(localStorage)[card.id] || null;
  const suggestion = T.suggest(market);
  const suggestionText = T.moneyText(suggestion);
  const savedText = stored ? T.moneyText(stored.price) : "";
  const field = stored ? stored.price.toFixed(2) : (suggestion != null ? suggestion.toFixed(2) : "");
  const hint = savedText ? "Change the amount, or clear the alert." : (suggestionText ? "Suggested " + suggestionText + ", about 10% under the cached market. You can change it." : "Enter a price above one cent.");
  slot.innerHTML = `<section class="target-box" id="targetBox" aria-labelledby="targetHeading"><h3 id="targetHeading">Price alert</h3><p class="fine">Cached raw market ${esc(marketText)}. Alerts stay in US dollars.</p>${savedText ? `<p class="fine">Alert set at ${esc(savedText)}.</p>` : ""}<form class="target-form" id="targetForm"><label class="target-label" for="targetPrice">Alert me at $</label><input id="targetPrice" name="price" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" spellcheck="false" maxlength="10" value="${esc(field)}" aria-describedby="targetHint"><div class="target-actions"><button class="chip" type="submit" id="saveTarget">${savedText ? "Update alert" : "Set alert"}</button>${savedText ? `<button class="chip" type="button" id="clearTarget" aria-label="Clear price alert">Clear</button>` : ""}</div></form><p class="fine" id="targetHint">${esc(hint)}</p><p class="target-error" id="targetError" hidden></p></section>`;
  const form = document.getElementById("targetForm");
  const showError = (text) => {
    const err = document.getElementById("targetError");
    if (!err) return;
    err.hidden = false;
    err.textContent = text;
    announce(text);
    const input = document.getElementById("targetPrice");
    if (input) { input.setAttribute("aria-invalid", "true"); input.focus(); }
  };
  if (form) form.onsubmit = (event) => {
    event.preventDefault();
    const input = document.getElementById("targetPrice");
    const price = T.parsePrice(input ? input.value : "");
    const liveMarket = targetMarket(card);
    if (price == null || !T.moneyText(price)) {
      showError("Enter a price above one cent. Zero and blank prices are not alerts.");
      return;
    }
    if (!T.moneyText(liveMarket)) {
      showError("No cached market price for this card yet, so a target can't be set.");
      return;
    }
    const rec = T.setTarget(localStorage, card.id, price, liveMarket, Date.now());
    if (!rec || !T.moneyText(rec.price)) { announce("The alert didn't save."); return; }
    const btn = document.getElementById("saveTarget");
    if (btn) popBtn(btn);
    announce("Alert set at " + T.moneyText(rec.price) + ".");
    refreshDeals();
    paintTargetSlot(cardCache.get(card.id) || card, "saveTarget");
  };
  const clear = document.getElementById("clearTarget");
  if (clear) clear.onclick = () => {
    popBtn(clear);
    T.clearTarget(localStorage, card.id);
    announce("Price alert cleared.");
    refreshDeals();
    paintTargetSlot(cardCache.get(card.id) || card, "targetPrice");
  };
  if (focusId) {
    const again = document.getElementById(focusId);
    if (again) again.focus();
  }
}
let budgetAssets = null;
let tradeAssets = null;
let importAssets = null;
let importPools = null;
function ensureImport(){
  if (window.BinderImportUI && window.BinderImport) return Promise.resolve(window.BinderImportUI);
  if (importAssets) return importAssets;
  importAssets = loadStyle("css/import.css").then(() => loadScript("js/import-csv.js")).then(() => loadScript("js/import-ui.js")).then(() => window.BinderImportUI);
  importAssets.catch(() => { importAssets = null; });
  return importAssets;
}
function loadImportPools(){
  if (importPools) return importPools;
  importPools = fetch("data/pack-pools.json", { cache:"no-cache" }).then(res => {
    if (!res.ok) throw new Error("pools");
    return res.json();
  });
  importPools.catch(() => { importPools = null; });
  return importPools;
}
function adoptImport(result){
  if (!result) return;
  if (result.undo) {
    if (result.destination === "wish" && result.wrote && result.wrote.wish) wish = loadWish();
    else if (result.destination === "owned" && result.wrote && result.wrote.owned) {
      (result.removed || []).forEach(id => {
        ownedIds.delete(id);
        ownedSetById.delete(id);
      });
    }
  } else if (result.destination === "wish" && result.wrote && result.wrote.wish) {
    wish = loadWish();
  } else if (result.destination === "owned" && result.wrote && result.wrote.owned) {
    (result.added || []).forEach(card => {
      if (!card || !card.id) return;
      ownedIds.add(card.id);
      if (card.setId) ownedSetById.set(card.id, card.setId);
    });
  }
  paintContext();
  paintCount();
  paintRail();
  if (tab === "binders") renderBinders();
  if (tab === "sets") renderSets();
  if (tab === "value" && window.BinderValueUI) window.BinderValueUI.refresh();
  if (tab === "dex" && window.BinderDexUI) window.BinderDexUI.refresh();
  noteMilestones();
}
function closeImport(){
  const sheet = document.getElementById("importSheet");
  if (sheet && !sheet.hidden) closeSheet("importSheet");
  const shelf = document.getElementById("openImportShelf");
  const gear = document.querySelector("[data-gear]");
  const next = shelf && shelf.getClientRects().length ? shelf : gear;
  if (next && typeof next.focus === "function") next.focus();
}
function openImport(){
  const settings = document.getElementById("settingsSheet");
  if (settings && !settings.hidden) closeSheet("settingsSheet");
  const body = document.getElementById("importBody");
  ensureImport().then(ui => {
    if (!ui || !body) { announce("Import didn't load."); return; }
    ui.open(body, {
      storage: () => localStorage,
      ownedIds: () => [...ownedIds],
      wishIds: () => wish.map(card => card && card.id).filter(Boolean),
      cards: () => (scrydex && scrydex.cards) || {},
      setNames: () => {
        const names = {};
        (meta.sets || []).forEach(set => { if (set && set.id && set.name) names[set.id] = set.name; });
        return names;
      },
      pools: () => loadImportPools(),
      afterWrite: adoptImport
    });
    openSheet("importSheet");
    const file = document.getElementById("importFile");
    if (file) file.focus();
  }).catch(() => announce("Import didn't load."));
}
function ensureBudget(){
  if (window.BinderBudgetUI && window.BinderBudget) return Promise.resolve(window.BinderBudgetUI);
  if (budgetAssets) return budgetAssets;
  budgetAssets = loadStyle("css/budget.css").then(() => loadScript("js/budget.js")).then(() => loadScript("js/budget-ui.js")).then(() => window.BinderBudgetUI);
  budgetAssets.catch(() => { budgetAssets = null; });
  return budgetAssets;
}
function budgetHooks(){
  return {
    storage: () => window.localStorage,
    now: () => new Date(),
    wish: () => (Array.isArray(wish) ? wish : []),
    owned: id => ownedIds.has(id),
    cards: () => (scrydex && scrydex.cards) || {},
    ready: () => !!(scrydex && scrydex.ready),
    load: () => (typeof loadScrydex === "function" ? loadScrydex() : Promise.resolve()),
    targets: () => (window.BinderTargets ? BinderTargets.read(localStorage) : {}),
    ensureTargets: () => (typeof ensureTargets === "function" ? ensureTargets() : Promise.resolve()),
    own: (card, on) => setOwned(card, !!on, "plan"),
    paintArt: (host, card) => paintArt(host, card, { priority:"low", lazy:true }),
    announce: text => announce(text),
    goHunt: () => showTab("hunt"),
    open: card => { if (card) openProfile(card); },
    openSheet: () => openSheet("budgetSheet"),
    closeSheet: () => closeSheet("budgetSheet"),
    pop: btn => popBtn(btn),
    onBack: () => {
      binderView = null;
      renderBinders();
      const next = document.getElementById("openPlan") || document.getElementById("openWish");
      if (next) next.focus();
    }
  };
}
function ensureTrade(){
  if (window.BinderTradeUI && window.BinderTrade) return Promise.resolve(window.BinderTradeUI);
  if (tradeAssets) return tradeAssets;
  tradeAssets = loadStyle("css/trade.css").then(() => loadScript("js/trade.js")).then(() => loadScript("js/trade-ui.js")).then(() => window.BinderTradeUI);
  tradeAssets.catch(() => { tradeAssets = null; });
  return tradeAssets;
}
function tradeHooks(){
  return {
    storage: () => window.localStorage,
    cards: () => (scrydex && scrydex.cards) || {},
    ready: () => !!(scrydex && scrydex.ready),
    load: () => (typeof loadScrydex === "function" ? loadScrydex() : Promise.resolve()),
    ownedIds: () => ownedIds,
    wishIds: () => (Array.isArray(wish) ? wish.map(card => card && card.id).filter(Boolean) : []),
    setName: id => (typeof setName === "function" ? setName(id) : id),
    announce: text => announce(text),
    close: () => {
      if (window.BinderTradeUI) window.BinderTradeUI.close();
      closeSheet("tradeSheet");
    }
  };
}
function openTradeCheck(seed){
  if (!wide() && profilePinned) closeProfile();
  const root = document.getElementById("tradeRoot");
  if (root && !window.BinderTradeUI) root.innerHTML = `<p class="trade-wait" role="status">Opening Trade Check…</p>`;
  openSheet("tradeSheet");
  ensureTrade().then(ui => {
    const host = document.getElementById("tradeRoot");
    if (ui && host) ui.open(host, tradeHooks(), seed || null);
  }).catch(() => {
    const host = document.getElementById("tradeRoot");
    if (host) host.innerHTML = `<p class="empty-state">Trade Check didn't load. Close and try again in a moment.</p>`;
  });
}
function renderPlan(root){
  if (!root) return;
  root.classList.remove("reading");
  if (window.BinderBudgetUI && window.BinderBudget) {
    window.BinderBudgetUI.open(root, budgetHooks());
    paintContext();
    return;
  }
  root.innerHTML = `<div class="plan-wrap"><div class="booktools"><button class="chip" id="planBack" type="button">All binders</button></div><h2 class="plan-title">Buy plan</h2><p class="plan-wait" role="status">Opening your buy plan…</p></div>`;
  const back = document.getElementById("planBack");
  if (back) back.onclick = () => { binderView = null; renderBinders(); };
  paintContext();
  ensureBudget().then(() => {
    if (!(tab === "binders" && binderView && binderView.kind === "plan")) return;
    if (window.BinderBudgetUI) window.BinderBudgetUI.open(root, budgetHooks());
  }).catch(() => {
    if (!(tab === "binders" && binderView && binderView.kind === "plan")) return;
    root.innerHTML = `<div class="plan-wrap"><div class="booktools"><button class="chip" id="planBack" type="button">All binders</button></div><p class="empty-state">The buy plan didn't load. Open it again in a moment.</p></div>`;
    const again = document.getElementById("planBack");
    if (again) again.onclick = () => { binderView = null; renderBinders(); };
  });
}
function openPlan(){
  binderView = { kind:"plan" };
  if (tab !== "binders") showTab("binders");
  else renderBinders();
}
function renderBinders(){
  const root = document.getElementById("bindersScroll");
  loadStyle("css/price-watch.css").catch(() => {});
  watchRendering = true;
  try { renderBindersBody(root); }
  finally { watchRendering = false; }
  ensurePriceWatch().catch(() => {});
}
function renderBindersBody(root){
  if (binderView && binderView.kind === "deals") { renderDeals(root); return; }
  if (binderView && binderView.kind === "movers") { renderMovers(root); return; }
  if (binderView && binderView.kind === "plan") { renderPlan(root); return; }
  if (binderView && binderView.kind === "secondlook") { renderSecondLook(root); return; }
  if (binderView) { renderCollection(root); return; }
  root.classList.remove("reading");
  const total = valueOf(wish);
  const ownedN = wish.filter(c => ownedIds.has(c.id)).length;
  const wantedN = Math.max(0, wish.length - ownedN);
  const dropped = droppedCount(wish);
  const cardsWord = n => n + (n === 1 ? " card" : " cards");
  const wishMeta = wish.length ? cardsWord(wish.length) + (total ? " · " + priceText(total, "USD") : "") : "Nothing saved yet";
  const watchLabel = watchCountText(wish);
  const wishSub = (wish.length ? (wantedN ? wantedN + " still to find" : "You have every card") + (ownedN ? " · " + ownedN + " got" : "") : "Swipe right on a card and it lands here.") + (watchLabel ? " · " + watchLabel : "");
  root.innerHTML = `<div class="wish-slot"><button class="wish-row" id="openWish" type="button">${peekMarkup(wish, "wish-peek")}<span class="wish-copy"><span class="eyebrow">All saved cards</span><b>Wishlist</b><span class="wish-meta">${esc(wishMeta)}</span><span class="fine">${esc(wishSub)}</span></span>${droppedCountMarkup(dropped)}<span class="wish-go" aria-hidden="true">Open →</span></button><button class="chip wish-share" id="shareWish" type="button" aria-haspopup="dialog" aria-label="Share wishlist">Share</button></div>
    <button class="deals-row" id="openDeals" type="button"><span class="deals-copy"><span class="eyebrow">Price alerts</span><b>Deals</b><span class="fine">Cards at your target, or down since you saved one.</span></span><span class="deals-badge" data-deals-count hidden aria-hidden="true"></span></button>
    <button class="movers-row second-look-row" id="openSecondLook" type="button"><span class="deals-copy"><span class="eyebrow">Passed cards</span><b>Second Look</b><span class="fine">Cards you passed. Come back if one got cheaper.</span></span></button>
    <button class="movers-row" id="openMovers" type="button"><span class="deals-copy"><span class="eyebrow">Cached market</span><b>Market movers</b><span class="fine">Risers and fallers over 7 and 30 days.</span></span></button>
    <button class="plan-shelf" id="openPlan" type="button"><span class="deals-copy"><span class="eyebrow">This month</span><b>Buy plan</b><span class="fine">Wishlist cards that fit the number you picked.</span></span></button>
    <button class="movers-row" id="openCompareShelf" type="button"><span class="deals-copy"><span class="eyebrow">Side by side</span><b>Compare</b><span class="fine">Up to 3 cards. Prices from the cached files.</span></span></button>
    <button class="import-row" id="openImportShelf" type="button"><span class="deals-copy"><span class="eyebrow">Collection</span><b>Import collection</b><span class="fine">Collectr, TCGplayer, or any CSV.</span></span></button>
    <div class="shelf-head"><h2 class="shelf-title">Your binders</h2><p class="fine">Right-swipe always lands on your wishlist. A themed binder is another home for the same card.</p></div>
    <div class="shelf-scene"><div class="shelf" id="shelf"></div></div>`;
  const shelf = document.getElementById("shelf");
  paintWatchShelf(root);
  binderState.binders.forEach(b => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cover";
    const cloth = coverColor(b.color);
    btn.style.setProperty("--cover", cloth);
    const p = progressOf(b.cards);
    if (p.total && p.owned >= p.total) btn.classList.add("complete");
    const hunting = binderState.discoveryId === b.id;
    if (hunting) btn.classList.add("is-hunting");
    const theme = themeOf(b);
    const countBits = [];
    if (hunting) countBits.push("Hunting");
    countBits.push(b.cards.length ? cardsWord(b.cards.length) : "Empty");
    if (theme.kind !== "none") countBits.push(themeLabel(theme));
    const charm = b.charm === "toad" ? `<span class="cover-charm">${toad()}</span>` : b.charm === "sticker" ? `<span class="cover-charm star" aria-hidden="true">★</span>` : "";
    btn.dataset.progress = p.owned + "/" + p.total;
    const countLine = countBits.join(" · ");
    const pct = b.cards.length ? ringShown(p.owned, p.total) : "";
    const coverBits = [b.name];
    if (pct) coverBits.push(pct);
    coverBits.push(countLine);
    if (b.charm === "sticker") coverBits.push("★");
    const coverName = coverBits.join(", ");
    btn.setAttribute("aria-label", coverName);
    btn.innerHTML = `<span class="binder-book" aria-hidden="true"><span class="binder-spine"></span><span class="binder-board">${peekMarkup(b.cards, "cover-peek")}<b class="binder-name">${esc(b.name)}</b> ${b.cards.length ? ringMarkup(p.owned, p.total) + " " : ""}<span class="binder-count">${esc(countLine)}</span></span><span class="binder-fore"></span></span>${charm ? " " + charm : ""}`;
    btn.onclick = () => { binderView = { kind:"binder", id:b.id }; flipPage = 0; binderOpenAnim = true; if (settings.haptics) haptic(10); renderBinders(); };
    const slot = document.createElement("div");
    slot.className = "cover-slot";
    const share = document.createElement("button");
    share.type = "button";
    share.className = "cover-share";
    share.setAttribute("aria-haspopup", "dialog");
    share.setAttribute("aria-label", "Share " + b.name);
    share.textContent = "Share";
    share.onclick = () => {
      if (window.BinderShare) BinderShare.openCollection({ kind:"binder", name:b.name, color:b.color, cards:b.cards, ownedIds });
    };
    slot.append(btn, share);
    shelf.append(slot);
  });
  const add = document.createElement("button");
  add.type = "button";
  add.className = "cover add";
  add.style.setProperty("--cover", "#F1F1E4");
  add.innerHTML = `<span class="binder-book"><span class="binder-spine" aria-hidden="true"></span><span class="binder-board"><span class="cover-add-label">+ New binder<small>${binderState.binders.length ? "Another set, Pokémon or theme" : "One for a set, a Pokémon, or anything you collect"}</small></span></span><span class="binder-fore" aria-hidden="true"></span></span>`;
  add.onclick = openBinderForm;
  const addSlot = document.createElement("div");
  addSlot.className = "cover-slot";
  const spacer = document.createElement("span");
  spacer.className = "cover-share-spacer";
  spacer.setAttribute("aria-hidden", "true");
  addSlot.append(add, spacer);
  shelf.append(addSlot);
  document.getElementById("openWish").onclick = () => { binderView = { kind:"wish" }; flipPage = 0; wishWatch = false; wishWanted = false; renderBinders(); };
  document.getElementById("openDeals").onclick = () => openDeals("shelf");
  const secondLookBtn = document.getElementById("openSecondLook");
  if (secondLookBtn) secondLookBtn.onclick = () => openSecondLook();
  paintSecondLookBadge();
  const moversBtn = document.getElementById("openMovers");
  if (moversBtn) moversBtn.onclick = () => openMovers();
  const planBtn = document.getElementById("openPlan");
  if (planBtn) planBtn.onclick = () => openPlan();
  const compareShelf = document.getElementById("openCompareShelf");
  if (compareShelf) compareShelf.onclick = () => openCompare(compareShelf);
  const importShelf = document.getElementById("openImportShelf");
  if (importShelf) importShelf.onclick = () => openImport();
  document.getElementById("shareWish").onclick = () => {
    if (window.BinderShare) BinderShare.openCollection({ kind:"wish", name:"Wishlist", color:"#E4E7DA", cards:wish, ownedIds });
  };
  paintContext();
  paintDealsBadge();
}
function pagesOf(list){ return Math.max(1, Math.ceil(list.length / 9) || 1); }
function isHolo(card){
  if (!card) return false;
  if (card.holo === true) return true;
  if (/holo|illustration|hyper|secret|shiny|radiant|amazing/i.test(card.rarity || "")) return true;
  const vars = card.variants;
  if (vars && typeof vars === "object" && !Array.isArray(vars) && vars.holo === true) return true;
  return Array.isArray(vars) && vars.some(v => {
    const key = String(v && v.key || "");
    return /holo/i.test(key) && !/reverse/i.test(key);
  });
}
function playPaper(){
  if (!settings.sound || reduceMotion()) return;
  playTone(150);
  setTimeout(() => { if (settings.sound) playTone(96); }, 70);
}
function showToast(text, undo){
  let toast = document.getElementById("binderToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "binderToast";
    toast.className = "toast";
    toast.hidden = true;
    toast.innerHTML = `<span role="status" aria-live="polite"></span><button type="button">Undo</button>`;
    document.body.append(toast);
  }
  const status = toast.querySelector("span");
  if (status && status.getAttribute("role") !== "status") {
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
  }
  if (status) status.textContent = text;
  toast.hidden = false;
  toast.querySelector("button").onclick = () => { toast.hidden = true; undo(); };
  clearTimeout(binderToastTimer);
  binderToastTimer = setTimeout(() => { toast.hidden = true; }, 5200);
}
function sparkBits(){
  const s = document.createElement("div");
  s.className = "spark";
  s.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement("i");
    dot.style.left = (12 + (i % 4) * 24) + "%";
    dot.style.top = (18 + Math.floor(i / 4) * 46) + "%";
    dot.style.background = ["#86DEFF","#F6C9C9","#F3EDC8","#ABB28D"][i % 4];
    s.append(dot);
  }
  return s;
}
function showConfetti(message){
  const text = message || "Complete.";
  announce(text);
  if (settings.sound && !reduceMotion()) {
    playTone(523);
    setTimeout(() => { if (settings.sound && !reduceMotion()) playTone(659); }, 110);
  }
  document.querySelectorAll(".confetti").forEach(n => n.remove());
  const el = document.createElement("div");
  el.className = "confetti" + (reduceMotion() ? " still" : "");
  el.setAttribute("aria-hidden", "true");
  const p = document.createElement("p");
  p.textContent = text;
  p.append(document.createRange().createContextualFragment(toad()));
  el.append(p);
  if (!reduceMotion()) {
    for (let i = 0; i < 16; i++) {
      const b = document.createElement("b");
      b.style.left = (4 + (i * 6) % 92) + "%";
      b.style.top = (8 + (i % 4) * 8) + "%";
      b.style.background = ["#86DEFF","#F6C9C9","#ABB28D","#F3EDC8","#E9D5C0"][i % 5];
      el.append(b);
    }
  }
  document.body.append(el);
  holdConfetti(el, reduceMotion() ? 2400 : 1600);
}
function coverPad(binder, list){
  const pad = document.createElement("div");
  const p = progressOf(list);
  pad.className = "pad" + (p.total && p.owned >= p.total ? " complete" : "");
  pad.style.setProperty("--cover", coverColor(binder.color));
  const charm = binder.charm === "toad" ? `<div class="charm">${toad()}</div>` : binder.charm === "sticker" ? `<div class="charm sticker" aria-hidden="true">★</div>` : "";
  pad.innerHTML = `<h2>${esc(binder.name)}</h2><div class="pad-ring">${ringMarkup(p.owned, p.total)}</div>${list.length ? "" : `<p class="fine">A fresh binder. These pockets are waiting.</p>`}${charm}`;
  return pad;
}
function endPaper(text){
  const wrap = document.createElement("div");
  wrap.className = "pad";
  wrap.style.setProperty("--cover", "#F3EDC8");
  wrap.innerHTML = `<p class="count">${esc(text)}</p>${toad()}`;
  return wrap;
}
let suppressGotClickUntil = 0;
function gotPressIgnored(press, now, x, y){
  if (now < suppressGotClickUntil) return true;
  if (!press || !press.t) return false;
  if (press.suppress) return true;
  const dt = now - press.t;
  const dist = Math.max(press.d || 0, Math.hypot((x || 0) - (press.x || 0), (y || 0) - (press.y || 0)));
  return dt > 450 || dist > 8;
}
function sleeveSlot(card, index, ctx){
  const slot = document.createElement("div");
  slot.className = "slot";
  const owned = ownedIds.has(card.id);
  const sleeve = document.createElement("div");
  sleeve.className = "sleeve " + (owned ? "owned" : "wanted") + (isHolo(card) ? " holo" : "");
  sleeve.dataset.index = String(index);
  const drop = priceDrop(card);
  const dropNote = drop ? ", down " + drop.shown + " percent" : "";
  const price = pocketPrice(card);
  sleeve.innerHTML = `<button type="button" class="cardhit" aria-label="${esc(altText(card) + (owned ? ", owned" : ", wanted") + (price ? ", " + price : "") + dropNote)}"></button>${dropBadgeMarkup(drop)}`;
  const hit = sleeve.querySelector(".cardhit");
  paintArt(hit, card, { large:true, missing:binderMissingArt });
  const glare = document.createElement("span");
  glare.className = "glare";
  glare.setAttribute("aria-hidden", "true");
  const shine = document.createElement("span");
  shine.className = "shine";
  shine.setAttribute("aria-hidden", "true");
  hit.append(glare, shine);
  if (price) {
    const pill = document.createElement("span");
    pill.className = "price-pill";
    pill.textContent = price;
    hit.append(pill);
  }
  const got = document.createElement("button");
  got.type = "button";
  got.className = "gotbtn";
  got.dataset.for = card.id;
  got.innerHTML = `<span class="mark" aria-hidden="true"><i></i></span>`;
  got.setAttribute("aria-pressed", owned ? "true" : "false");
  got.setAttribute("aria-label", owned ? "Undo got it for " + (card.name || "this card") : "Got it! Mark " + (card.name || "this card") + " as owned");
  got.addEventListener("pointerdown", e => {
    if (e.button) return;
    got._press = { t:Date.now(), x:e.clientX, y:e.clientY, d:0, suppress:false };
  });
  got.addEventListener("pointermove", e => {
    const p = got._press;
    if (!p) return;
    p.d = Math.max(p.d || 0, Math.hypot(e.clientX - p.x, e.clientY - p.y));
  });
  got.onclick = e => {
    e.stopPropagation();
    e.preventDefault();
    const press = got._press;
    got._press = null;
    if (gotPressIgnored(press, Date.now(), e.clientX, e.clientY)) return;
    setOwned(card, !ownedIds.has(card.id), "pocket");
  };
  const more = document.createElement("button");
  more.type = "button";
  more.className = "iconish more";
  more.setAttribute("aria-label", "Card menu");
  more.textContent = "⋯";
  more.onclick = e => { e.stopPropagation(); openMenu(more, card, ctx.binder); };
  sleeve.append(got, more);
  slot.append(sleeve);
  return slot;
}
function emptySlot(insertAt){
  const slot = document.createElement("div");
  slot.className = "slot";
  const sleeve = document.createElement("div");
  sleeve.className = "sleeve empty";
  if (insertAt != null) sleeve.dataset.insert = String(insertAt);
  sleeve.innerHTML = `<span class="sleeve-weld" aria-hidden="true"></span><span class="gloss" aria-hidden="true"></span><span class="glare" aria-hidden="true"></span>`;
  slot.append(sleeve);
  return slot;
}
function buildFace(sheet, ctx, spark){
  const face = document.createElement("div");
  face.className = "face";
  const page = ctx.withCover && sheet > 0 ? sheet - 1 : sheet;
  const past = sheet < 0 || (ctx.withCover ? sheet === 0 ? false : page < 0 : false) || sheet >= ctx.total;
  if (ctx.withCover && sheet === 0) {
    face.classList.add("cover-face");
    face.append(coverPad(ctx.binder, ctx.list));
    return face;
  }
  if (!past && !ctx.list.length && page === 0) {
    const note = document.createElement("p");
    note.className = "sr-only";
    note.textContent = ctx.withCover ? "Empty pockets. Swipe to discover, or fill from your wishlist." : "Nothing saved yet. Right-swipe a card and it lands here.";
    face.append(note);
  }
  const grid = document.createElement("div");
  grid.className = "sleeves";
  const slice = past ? [] : ctx.list.slice(page * 9, page * 9 + 9);
  for (let i = 0; i < 9; i++) {
    const card = slice[i];
    grid.append(card ? sleeveSlot(card, page * 9 + i, ctx) : emptySlot(past ? null : Math.min(ctx.list.length, page * 9 + i)));
  }
  face.append(grid);
  const num = document.createElement("span");
  num.className = "page-num";
  num.textContent = String((past ? sheet : page) + 1);
  face.append(num);
  if (spark && !past && pendingSparkle === page) {
    face.append(sparkBits());
    pendingSparkle = -1;
  }
  return face;
}
function binderSpread(root){
  if (!matchMedia("(min-width: 1024px)").matches) return false;
  if (!root) return true;
  const w = root.clientWidth;
  if (!w) return true;
  return w >= 640;
}
function paintWatchShelf(root){
  const rows = watchRows(wish);
  if (!rows.length || !root) return;
  const section = document.createElement("section");
  section.className = "watch-shelf";
  section.setAttribute("aria-labelledby", "watchShelfTitle");
  const head = document.createElement("div");
  head.className = "shelf-head";
  head.innerHTML = `<h2 class="shelf-title" id="watchShelfTitle">Price watch</h2><p class="fine">${esc(watchShelfBlurb(rows))}</p>`;
  section.append(head);
  paintWatchList(section, rows, watchListLabel(rows, false));
  const slot = root.querySelector(":scope > .wish-slot");
  if (slot && slot.nextSibling) root.insertBefore(section, slot.nextSibling);
  else if (slot) root.append(section);
  else root.prepend(section);
}
function renderWishWatch(root){
  root.classList.add("reading");
  const rows = window.BinderPriceWatch ? BinderPriceWatch.dropping(wish.map(card => ({ card, move: watchMove(card) }))) : [];
  root.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "watch-wrap";
  const tools = document.createElement("div");
  tools.className = "booktools";
  tools.innerHTML = `<button class="chip" id="backBinders" type="button">All binders</button><button class="chip" id="watchDrops" type="button" aria-pressed="true">Price drops</button><button class="chip" id="mostWanted" type="button" aria-pressed="false">Most Wanted</button><button class="chip" id="openDeals" type="button">Deals</button><button class="chip" id="copyList" type="button">Copy list</button><button class="chip" id="shareCollection" type="button" aria-haspopup="dialog" aria-label="Share wishlist">Share</button>`;
  const title = document.createElement("h2");
  title.id = "watchListTitle";
  title.textContent = "Price drops";
  const note = document.createElement("p");
  note.className = "fine";
  note.textContent = watchDropsBlurb(rows);
  wrap.append(tools, title, note);
  if (rows.length) paintWatchList(wrap, rows, watchListLabel(rows, true));
  else {
    const empty = document.createElement("p");
    empty.className = "empty-state watch-empty";
    empty.append(document.createTextNode("Nothing has dropped far enough to show. "));
    empty.insertAdjacentHTML("beforeend", toad());
    wrap.append(empty);
  }
  root.append(wrap);
  document.getElementById("backBinders").onclick = () => { binderView = null; wishWatch = false; wishWanted = false; renderBinders(); };
  document.getElementById("watchDrops").onclick = () => {
    wishWatch = false;
    wishWanted = false;
    renderBinders();
    const again = document.getElementById("watchDrops");
    if (again) again.focus();
  };
  const mostWantedWatch = document.getElementById("mostWanted");
  if (mostWantedWatch) mostWantedWatch.onclick = () => openMostWanted();
  document.getElementById("openDeals").onclick = () => openDeals("wish");
  document.getElementById("copyList").onclick = async () => {
    const text = "Wishlist\n" + wish.map(c => [c.name, c.set, c.number ? "#" + c.number : "", ownedIds.has(c.id) ? "owned" : "wanted", priceText(usdOf(c), "USD")].filter(Boolean).join(" — ")).join("\n");
    try { await navigator.clipboard.writeText(text); announce("List copied."); }
    catch (err) { announce("List ready. Clipboard was blocked."); }
  };
  const share = document.getElementById("shareCollection");
  if (share && window.BinderShare) share.onclick = () => BinderShare.openCollection({ kind:"wish", name:"Wishlist", color:"#E4E7DA", cards:wish, ownedIds });
  paintContext();
}
function renderMostWanted(root){
  if (window.BinderMostWantedUI) {
    mountMostWanted();
    BinderMostWantedUI.render(root);
    return;
  }
  root.classList.add("reading");
  root.innerHTML = `<div class="wanted-wrap"><div class="booktools"><button class="chip" id="backBinders" type="button">All binders</button></div><p class="fine">Loading Most Wanted…</p></div>`;
  const back = document.getElementById("backBinders");
  if (back) back.onclick = () => { binderView = null; wishWatch = false; wishWanted = false; renderBinders(); };
  ensureMostWanted().then(() => {
    if (binderView && binderView.kind === "wish" && wishWanted) renderBinders();
  }).catch(() => {});
}
function renderCollection(root){
  const wishMode = binderView.kind === "wish";
  if (wishMode && wishWanted) { renderMostWanted(root); return; }
  if (wishMode && wishWatch) { renderWishWatch(root); return; }
  const binder = wishMode ? null : binderState.binders.find(b => b.id === binderView.id);
  if (!wishMode && !binder) { binderView = null; renderBinders(); return; }
  root.classList.add("reading");
  const list = wishMode ? wish : binder.cards;
  const withCover = false;
  const cardPages = Math.max(1, Math.ceil(list.length / 9) || 1);
  const total = withCover ? cardPages + 1 : cardPages;
  if (flipPage < 0) flipPage = 0;
  if (flipPage >= total) flipPage = total - 1;
  const twoPage = binderSpread(root);
  if (twoPage && flipPage % 2 === 1) flipPage -= 1;
  const ctx = { list, binder, withCover, total };
  const val = valueOf(list);
  root.innerHTML = "";
  const tools = document.createElement("div");
  tools.className = "booktools";
  tools.innerHTML = `<button class="chip" id="backBinders" type="button">All binders</button>` +
    (wishMode ? `<button class="chip" id="watchDrops" type="button" aria-pressed="false">Price drops</button><button class="chip" id="mostWanted" type="button" aria-pressed="false">Most Wanted</button><button class="chip" id="openDeals" type="button">Deals</button><button class="chip" id="copyList" type="button">Copy list</button><button class="chip" id="shareCollection" type="button" aria-haspopup="dialog" aria-label="Share wishlist">Share</button>`
      : `<button class="chip" id="fillFrom" type="button">Fill from wishlist</button><button class="chip" id="discover" type="button">Swipe to discover</button><button class="chip" id="switchBinder" type="button">Switch</button><button class="chip" id="renameBinder" type="button">Rename</button><button class="chip" id="recolorBinder" type="button">Cover</button><button class="chip danger" id="deleteBinder" type="button">Delete</button><button class="chip" id="copyList" type="button">Copy list</button><button class="chip" id="shareCollection" type="button" aria-haspopup="dialog">Share</button>`);
  const stage = document.createElement("div");
  stage.className = "bookstage";
  const book = document.createElement("div");
  book.className = "book " + (twoPage ? "spread" : "solo") + (wishMode ? " folio" : " leather");
  book.dataset.layout = twoPage ? "spread" : "solo";
  book.dataset.flip = String(flipPage);
  book.style.setProperty("--cover", wishMode ? "#E4E7DA" : coverColor(binder.color));
  if (binderOpenAnim && !wishMode) {
    binderOpenAnim = false;
    if (!reduceMotion()) {
      book.classList.add("opening");
      book.addEventListener("animationend", e => { if (e.target === book) book.classList.remove("opening"); });
    }
  } else binderOpenAnim = false;
  book.setAttribute("aria-label", wishMode ? "Wishlist pages" : binder.name);
  const spread = document.createElement("div");
  spread.className = "book-spread";
  const underL = document.createElement("div");
  underL.className = "under left";
  const underR = document.createElement("div");
  underR.className = "under right";
  const rings = document.createElement("div");
  rings.className = "rings";
  rings.setAttribute("aria-hidden", "true");
  rings.innerHTML = "<i></i><i></i><i></i><i></i><i></i><i></i>";
  const spine = document.createElement("div");
  spine.className = "spine";
  spine.setAttribute("aria-hidden", "true");
  spine.innerHTML = "<i></i><i></i><i></i><i></i><i></i>";
  const leafL = document.createElement("section");
  leafL.className = "leaf left turn-prev";
  const leafR = document.createElement("section");
  leafR.className = "leaf right turn-next";
  /* After a turn lands, the pages it uncovered are already built and their
     images decoded, so the new spread takes them over instead of rebuilding. */
  const faceKey = (wishMode ? "wish" : binder.id) + ":" + list.length + ":" + total + ":" + (twoPage ? 2 : 1);
  const handed = reuseFaces && reuseFaces.key === faceKey ? reuseFaces.faces : null;
  reuseFaces = null;
  const adoptFace = sheet => {
    const face = handed && handed[sheet];
    if (!face) return null;
    delete handed[sheet];
    face.classList.remove("back", "front", "page-left", "page-right", "blank");
    face.style.removeProperty("transform");
    face.inert = false;
    face.removeAttribute("aria-hidden");
    return face;
  };
  const put = (leaf, sheet, side, spark) => {
    const face = adoptFace(sheet) || buildFace(sheet, ctx, spark);
    face.classList.add("front", "page-" + side);
    const back = document.createElement("div");
    back.className = "face back";
    leaf.append(face, back);
  };
  if (twoPage) put(leafL, flipPage, "left", true);
  put(leafR, twoPage ? Math.min(total, flipPage + 1) : flipPage, "right", true);
  if (twoPage && flipPage + 1 >= total) {
    leafR.replaceChildren();
    const face = buildFace(total, ctx, false);
    face.classList.add("front", "page-right");
    const back = document.createElement("div");
    back.className = "face back";
    leafR.append(face, back);
  }
  spread.append(leafL, leafR, underL, underR, spine, rings);
  const prevEar = document.createElement("button");
  prevEar.type = "button";
  prevEar.className = "dogear prev";
  prevEar.id = "pagePrev";
  prevEar.setAttribute("aria-label", "Previous page");
  const nextEar = document.createElement("button");
  nextEar.type = "button";
  nextEar.className = "dogear next";
  nextEar.id = "pageCorner";
  nextEar.setAttribute("aria-label", "Drag to turn the page");
  book.append(spread, prevEar, nextEar);
  const nav = document.createElement("div");
  nav.className = "booknav";
  const prevBtn = document.createElement("button");
  prevBtn.type = "button";
  prevBtn.className = "iconish";
  prevBtn.id = "pagePrevBtn";
  prevBtn.setAttribute("aria-label", "Previous page");
  prevBtn.textContent = "←";
  const dots = document.createElement("div");
  dots.className = "dots";
  dots.setAttribute("role", "group");
  dots.setAttribute("aria-label", "Pages");
  const jump = document.createElement("label");
  jump.className = "jump";
  jump.textContent = "Jump to page";
  const select = document.createElement("select");
  select.id = "jumpPage";
  select.setAttribute("aria-label", "Jump to page");
  const sheetLabel = (index, spread) => {
    if (!spread) return withCover && index === 0 ? "Cover" : "Page " + (withCover ? index : index + 1);
    const left = withCover ? index : index + 1;
    const right = left + 1;
    if (withCover && index === 0) return "Cover–Page " + right;
    return "Page " + left + "–" + right;
  };
  const starts = [];
  if (twoPage) { for (let i = 0; i < total; i += 2) starts.push(i); }
  else { for (let i = 0; i < total; i++) starts.push(i); }
  starts.forEach(i => {
    const label = sheetLabel(i, twoPage);
    const dot = document.createElement("button");
    dot.type = "button";
    dot.dataset.sheet = String(i);
    dot.title = label;
    dot.setAttribute("aria-label", label);
    dot.setAttribute("aria-current", i === flipPage ? "true" : "false");
    dots.append(dot);
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = label;
    if (i === flipPage) opt.selected = true;
    select.append(opt);
  });
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.className = "iconish";
  nextBtn.id = "pageNext";
  nextBtn.setAttribute("aria-label", "Next page");
  nextBtn.textContent = "→";
  jump.append(select);
  nav.append(prevBtn, dots, jump, nextBtn);
  const foot = document.createElement("p");
  foot.className = "pagefoot";
  const ownedHere = list.filter(c => ownedIds.has(c.id)).length;
  const ownBit = list.length ? " · " + ownedHere + " owned · " + (list.length - ownedHere) + " wanted" : "";
  const droppedN = wishMode ? droppedCount(list) : 0;
  const dropBit = droppedN ? " · " + droppedN + " dropped" : "";
  foot.textContent = (wishMode ? "Wishlist · " : "") + sheetLabel(flipPage, twoPage) + " · " + list.length + (list.length === 1 ? " card" : " cards") + ownBit + dropBit + " · " + (val ? priceText(val, "USD") : "—");
  /* One control bar under the binder on a desktop; on a phone the bar
     dissolves and the tools sit above the binder (see css/binder.css). */
  const bar = document.createElement("div");
  bar.className = "bookbar";
  bar.append(tools, foot, nav);
  stage.append(book, bar);
  root.append(stage);

  const step = twoPage ? 2 : 1;
  const landed = dir => {
    const dest = Math.max(0, Math.min(total - 1, flipPage + dir * step));
    return twoPage ? dest - (dest % 2) : dest;
  };
  const canTurn = dir => landed(dir) !== flipPage;
  const kindFor = dir => twoPage ? (dir > 0 ? "forward" : "backward") : (dir > 0 ? "solo-forward" : "solo-backward");
  const leafFor = dir => book.querySelector(twoPage ? (dir > 0 ? ".leaf.right" : ".leaf.left") : ".leaf.right");
  /* Pages built ahead of a turn sit hidden under or behind the visible ones;
     they stay out of the tab order and away from screen readers. */
  const sideFace = (sheet, side, extra) => {
    const face = buildFace(sheet, ctx, false);
    face.classList.add("page-" + side);
    if (extra) face.classList.add(extra);
    face.inert = true;
    face.setAttribute("aria-hidden", "true");
    return face;
  };
  const blankBack = side => {
    const face = document.createElement("div");
    face.className = "face back blank page-" + side;
    face.setAttribute("aria-hidden", "true");
    return face;
  };
  const setUnder = (side, face, sheet) => {
    const under = book.querySelector(".under." + side);
    if (!under) return;
    under.replaceChildren(face);
    under.dataset.sheet = String(sheet);
  };
  /* Lay out what the turning sheet carries on its back and what it uncovers,
     the way a real binder sheet holds a page on each side. */
  const prepareTurn = (kind, leaf) => {
    const saved = {};
    const back = leaf.querySelector(":scope > .face.back");
    if (kind === "forward") {
      if (back) back.replaceWith(sideFace(flipPage + 2, "left", "back"));
      setUnder("right", sideFace(flipPage + 3, "right"), flipPage + 3);
    } else if (kind === "backward") {
      if (back) back.replaceWith(sideFace(flipPage - 1, "right", "back"));
      setUnder("left", sideFace(flipPage - 2, "left"), flipPage - 2);
    } else if (kind === "solo-forward") {
      if (back) back.replaceWith(blankBack("left"));
      setUnder("right", sideFace(flipPage + 1, "right"), flipPage + 1);
    } else {
      /* One page on screen: the previous page swings in from the spine and
         lands on top of the current one. */
      const front = leaf.querySelector(":scope > .face.front");
      saved.front = front;
      setUnder("right", sideFace(flipPage, "right"), flipPage);
      const incoming = sideFace(flipPage - 1, "right", "front");
      if (front) front.replaceWith(incoming);
      else leaf.prepend(incoming);
      if (back) back.replaceWith(blankBack("left"));
    }
    return saved;
  };
  let turn = null;
  let prepared = {};
  const endTurn = (t, restore) => {
    if (!t) return;
    t.ctl.destroy();
    t.leaf.classList.remove("hot");
    if (restore && t.saved.front) {
      const shown = t.leaf.querySelector(":scope > .face.front");
      if (shown) shown.replaceWith(t.saved.front);
    }
    if (t.timer) clearTimeout(t.timer);
    if (turn === t) {
      turn = null;
      delete book.dataset.curling;
    }
    if (restore) {
      prepared = {};
      prebuild();
    }
  };
  /* Build the hidden pages a turn will need while the binder sits idle, so
     grabbing a sheet costs nothing. */
  const prebuild = () => {
    const run = () => {
      if (turn || !book.isConnected) return;
      const kinds = twoPage ? [1, -1] : [1];
      kinds.forEach(dir => {
        const kind = kindFor(dir);
        if (prepared[kind] || !canTurn(dir)) return;
        const leaf = leafFor(dir);
        if (leaf) prepared[kind] = prepareTurn(kind, leaf);
      });
    };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 900 });
    else setTimeout(run, 200);
  };
  const startTurn = dir => {
    if (!canTurn(dir) || !window.BinderTurn) return null;
    if (turn) {
      if (turn.dir === dir) return turn;
      return null;
    }
    const leaf = leafFor(dir);
    if (!leaf) return null;
    const kind = kindFor(dir);
    const saved = prepared[kind] || prepareTurn(kind, leaf);
    prepared = {};
    leaf.classList.add("hot");
    book.dataset.curling = "1";
    book.querySelectorAll(".sleeve.tilting").forEach(node => node.classList.remove("tilting"));
    const ctl = BinderTurn.arm({ spread, leaf, kind, reduce: reduceMotion() });
    turn = { ctl, dir, leaf, saved, kind, timer: 0 };
    return turn;
  };
  const noteFlip = () => { if (!wishMode) countEvent("page-flip"); };
  const commitTurn = t => {
    const dest = landed(t.dir);
    const faces = {};
    const take = (node, sheet) => { if (node && node.classList.contains("face")) faces[sheet] = node; };
    const back = t.leaf.querySelector(":scope > .face.back");
    const underFace = side => { const u = book.querySelector(".under." + side); return u ? u.querySelector(":scope > .face") : null; };
    if (t.kind === "forward") { take(back, flipPage + 2); take(underFace("right"), flipPage + 3); }
    else if (t.kind === "backward") { take(back, flipPage - 1); take(underFace("left"), flipPage - 2); }
    else if (t.kind === "solo-forward") take(underFace("right"), flipPage + 1);
    else take(t.leaf.querySelector(":scope > .face.front"), flipPage - 1);
    endTurn(t, false);
    Object.values(faces).forEach(face => face.remove());
    reuseFaces = { key: faceKey, faces };
    flipPage = dest;
    renderBinders();
  };
  const settleTurn = (t, to, speed) => {
    if (t.timer) clearTimeout(t.timer);
    const going = to >= 90;
    if (going) {
      noteFlip();
      playPaper();
      if (settings.haptics) haptic(8);
    }
    /* A hidden tab pauses animation frames; never leave a sheet mid-air. */
    t.timer = setTimeout(() => {
      if (turn !== t) return;
      if (going) commitTurn(t);
      else endTurn(t, true);
    }, 2400);
    t.ctl.settle(going ? 180 : 0, speed).then(done => {
      if (done === null || turn !== t) return;
      if (done) commitTurn(t);
      else endTurn(t, true);
    });
  };
  const goSheet = dest => {
    const next = twoPage ? Math.max(0, dest - (dest % 2)) : dest;
    if (next === flipPage || next < 0 || next >= total) return;
    if (turn) endTurn(turn, true);
    noteFlip();
    flipPage = next;
    renderBinders();
  };
  const finishFlip = dir => {
    const dest = landed(dir);
    if (dest === flipPage) return;
    if (reduceMotion()) {
      if (turn) endTurn(turn, true);
      noteFlip();
      playPaper();
      flipPage = dest;
      renderBinders();
      return;
    }
    const t = startTurn(dir);
    if (!t) {
      if (turn) return;
      noteFlip();
      flipPage = dest;
      renderBinders();
      return;
    }
    settleTurn(t, 180, 520);
  };
  /* Dragging a sheet: the grabbed point of the page stays under the finger,
     and the sheet's weight shows as a little lag behind it. */
  let drag = null;
  const beginDrag = (dir, x) => {
    const t = startTurn(dir);
    if (!t) return false;
    const r = t.leaf.getBoundingClientRect();
    let reach;
    if (!twoPage) reach = r.width * 0.95;
    else {
      const hinge = dir > 0 ? r.left : r.right;
      reach = 2 * Math.max(r.width * 0.35, Math.min(r.width, Math.abs(x - hinge)));
    }
    drag = { t, reach, base: BinderTurn.travelFor(t.ctl.theta, reach), sx: x, samples: [] };
    return true;
  };
  const dragTo = x => {
    if (!drag) return;
    const raw = x - drag.sx;
    const travel = drag.base + (drag.t.dir > 0 ? -raw : raw);
    const th = BinderTurn.dragAngle(travel, drag.reach);
    drag.t.ctl.follow(th);
    const now = performance.now();
    drag.samples.push({ at: now, th });
    while (drag.samples.length > 2 && now - drag.samples[0].at > 110) drag.samples.shift();
  };
  const releaseDrag = (cancelled, tap) => {
    const d = drag;
    drag = null;
    if (!d || turn !== d.t) return;
    /* Speed comes from the last ~100ms of real movement; a lone jump of the
       pointer is not a flick. */
    let speed = 0;
    const s = d.samples;
    const now = performance.now();
    if (s.length > 2) {
      const a = s[0], b = s[s.length - 1];
      if (now - b.at < 90 && b.at - a.at >= 24) speed = (b.th - a.th) / (b.at - a.at) * 1000;
    }
    /* A flick carries the sheet: judge where it would coast to. */
    const coast = d.t.ctl.target + speed * 0.16;
    const go = !cancelled && canTurn(d.t.dir) && (tap || coast > 90);
    settleTurn(d.t, go ? 180 : 0, speed);
  };
  prevBtn.onclick = () => finishFlip(-1);
  nextBtn.onclick = () => finishFlip(1);
  dots.querySelectorAll("button").forEach(btn => btn.onclick = () => {
    const n = Number(btn.dataset.sheet);
    const dest = twoPage ? n - (n % 2) : n;
    if (dest === flipPage) return;
    if (Math.abs(dest - flipPage) === step) finishFlip(dest > flipPage ? 1 : -1);
    else goSheet(dest);
  });
  select.onchange = () => {
    const n = Number(select.value);
    const dest = twoPage ? n - (n % 2) : n;
    if (Math.abs(dest - flipPage) === step) finishFlip(dest > flipPage ? 1 : -1);
    else goSheet(dest);
  };
  let mode = "", pid = null, sx = 0, sy = 0, timer = 0, ghost = null, dragIndex = -1, fromPointer = false, pressBtn = null, peak = 0;
  const clearTimer = () => { if (timer) { clearTimeout(timer); timer = 0; } };
  const endGhost = () => { if (ghost) { ghost.remove(); ghost = null; } book.querySelectorAll(".sleeve").forEach(s => { s.style.opacity = ""; }); };
  const onMove = e => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    peak = Math.max(peak, Math.hypot(dx, dy));
    if (pressBtn && pressBtn._press) pressBtn._press.d = Math.max(pressBtn._press.d || 0, Math.hypot(dx, dy));
    if (mode === "curl") {
      dragTo(e.clientX);
      return;
    }
    if (mode === "card") {
      if (ghost) { ghost.style.left = e.clientX + "px"; ghost.style.top = e.clientY + "px"; }
      const box = book.getBoundingClientRect();
      book.classList.toggle("out", e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
      return;
    }
    if (!mode && Math.hypot(dx, dy) > 10) {
      clearTimer();
      book.querySelectorAll(".sleeve.sunk").forEach(s => s.classList.remove("sunk"));
      if (Math.abs(dx) > Math.abs(dy) && !pressBtn) {
        const dir = dx < 0 ? 1 : -1;
        if (canTurn(dir) && beginDrag(dir, sx)) {
          mode = "curl";
          dragTo(e.clientX);
          return;
        }
      }
      if (Math.abs(dx) > Math.abs(dy)) mode = dx < 0 ? "swipe-next" : "swipe-prev";
      else mode = "scroll";
    }
  };
  const onUp = e => {
    if (e.pointerId !== pid) return;
    const cancelled = e.type === "pointercancel";
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    clearTimer();
    const dx = cancelled ? 0 : e.clientX - sx, dy = cancelled ? 0 : e.clientY - sy;
    if (mode === "curl") {
      fromPointer = true;
      releaseDrag(cancelled, peak < 8);
    } else if (mode === "card") {
      if (pressBtn) suppressGotClickUntil = Date.now() + 500;
      endGhost();
      book.classList.remove("out");
      if (!cancelled) {
        const box = book.getBoundingClientRect();
        const outside = e.clientX < box.left - 8 || e.clientX > box.right + 8 || e.clientY < box.top - 8 || e.clientY > box.bottom + 24;
        if (outside) removeAt(dragIndex);
        else {
          const hit = document.elementFromPoint(e.clientX, e.clientY);
          const sleeve = hit && hit.closest(".sleeve[data-index]");
          const blank = hit && hit.closest(".sleeve[data-insert]");
          const dot = hit && hit.closest(".dots button[data-sheet]");
          if (sleeve) moveIndex(dragIndex, Number(sleeve.dataset.index));
          else if (blank) moveIndex(dragIndex, Number(blank.dataset.insert));
          else if (dot) {
            const sheet = Number(dot.dataset.sheet);
            const page = withCover ? Math.max(0, sheet - 1) : sheet;
            if (!(withCover && sheet === 0)) moveIndex(dragIndex, Math.min(list.length - 1, page * 9));
          }
        }
      }
    } else if (!cancelled && mode === "swipe-next" && dx < -48) finishFlip(1);
    else if (!cancelled && mode === "swipe-prev" && dx > 48) finishFlip(-1);
    else if (!cancelled && !mode && Math.hypot(dx, dy) < 8 && !turn) {
      const origin = e.target instanceof Element ? e.target : document.elementFromPoint(e.clientX, e.clientY);
      if (origin) {
        const hit = origin.closest(".sleeve[data-index] .cardhit, .sleeve[data-index]");
        const sleeve = hit && hit.closest(".sleeve[data-index]");
        if (sleeve && !origin.closest(".iconish, .gotbtn")) liftCard(list[Number(sleeve.dataset.index)]);
      }
    }
    book.querySelectorAll(".sleeve.sunk").forEach(s => s.classList.remove("sunk"));
    mode = ""; pid = null; pressBtn = null;
  };
  function liftCard(card){
    if (!card) return;
    const sleeve = book.querySelector('.sleeve[data-index="' + list.indexOf(card) + '"]');
    openShowcase(card, sleeve ? sleeve.querySelector(".cardhit") : null);
  }
  function commit(){ if (binder) saveBinders(); else saveWish(); }
  function removeAt(index){
    const card = list[index];
    if (!card) return;
    list.splice(index, 1);
    const kept = card;
    showToast("Removed " + (card.name || "card") + ".", () => {
      list.splice(Math.min(index, list.length), 0, kept);
      commit();
    });
    commit();
  }
  function moveIndex(from, to){
    if (from === to || from < 0 || to < 0 || from >= list.length) return;
    const [card] = list.splice(from, 1);
    const dest = Math.max(0, Math.min(to, list.length));
    list.splice(dest, 0, card);
    const page = Math.floor(dest / 9);
    if (list.slice(page * 9, page * 9 + 9).length === 9) pendingSparkle = page;
    commit();
  }
  book.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const hit = e.target.closest(".cardhit");
    if (!hit) return;
    const sleeve = hit.closest(".sleeve[data-index]");
    if (!sleeve) return;
    e.preventDefault();
    liftCard(list[Number(sleeve.dataset.index)]);
  });
  book.addEventListener("pointerdown", e => {
    if (e.button) return;
    if (e.target.closest(".iconish")) return;
    const onGot = e.target.closest(".gotbtn");
    pressBtn = onGot || null;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; mode = ""; peak = 0;
    const dog = e.target.closest(".dogear");
    const sleeveHit = e.target.closest(".sleeve");
    if ((dog || sleeveHit) && !onGot && e.cancelable) e.preventDefault();
    if (dog) {
      const dir = dog.classList.contains("prev") ? -1 : 1;
      if (!canTurn(dir)) return;
      if (!beginDrag(dir, e.clientX)) return;
      mode = "curl";
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
      return;
    }
    const sleeve = e.target.closest(".sleeve[data-index]");
    if (sleeve) {
      if (!onGot) sleeve.classList.add("sunk");
      dragIndex = Number(sleeve.dataset.index);
      timer = setTimeout(() => {
        mode = "card";
        if (pressBtn && pressBtn._press) pressBtn._press.suppress = true;
        if (settings.haptics) haptic(6);
        const img = sleeve.querySelector("img");
        ghost = document.createElement("img");
        ghost.className = "ghost";
        ghost.alt = "";
        ghost.src = img ? img.src : "";
        ghost.style.left = sx + "px";
        ghost.style.top = sy + "px";
        document.body.append(ghost);
        sleeve.style.opacity = ".35";
      }, 420);
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  prevEar.addEventListener("click", () => { if (fromPointer) { fromPointer = false; return; } finishFlip(-1); });
  nextEar.addEventListener("click", () => { if (fromPointer) { fromPointer = false; return; } finishFlip(1); });
  book.addEventListener("pointermove", e => {
    if (mode || turn) return;
    const sleeve = e.target.closest(".sleeve:not(.empty)");
    book.querySelectorAll(".sleeve.tilting").forEach(node => { if (node !== sleeve) node.classList.remove("tilting"); });
    if (!sleeve || reduceMotion() || e.pointerType === "touch") return;
    const r = sleeve.getBoundingClientRect();
    const px = (e.clientX - r.left) / Math.max(1, r.width);
    const py = (e.clientY - r.top) / Math.max(1, r.height);
    sleeve.classList.add("tilting");
    sleeve.style.setProperty("--sx", (px * 100).toFixed(0) + "%");
    sleeve.style.setProperty("--sy", (py * 100).toFixed(0) + "%");
    sleeve.style.setProperty("--tx", ((px - 0.5) * 22).toFixed(2) + "deg");
    sleeve.style.setProperty("--ty", ((0.5 - py) * 16).toFixed(2) + "deg");
  });
  book.addEventListener("pointerleave", () => {
    book.querySelectorAll(".sleeve.tilting").forEach(node => node.classList.remove("tilting"));
  });
  document.getElementById("backBinders").onclick = () => { binderView = null; wishWatch = false; wishWanted = false; renderBinders(); };
  const watchDrops = document.getElementById("watchDrops");
  if (watchDrops) watchDrops.onclick = () => { wishWanted = false; wishWatch = true; renderBinders(); const again = document.getElementById("watchDrops"); if (again) again.focus(); };
  const mostWantedBtn = document.getElementById("mostWanted");
  if (mostWantedBtn) mostWantedBtn.onclick = () => openMostWanted();
  const openDealsBtn = document.getElementById("openDeals");
  if (openDealsBtn) openDealsBtn.onclick = () => openDeals("wish");
  document.getElementById("copyList").onclick = async () => {
    const text = (wishMode ? "Wishlist" : binder.name) + "\n" + list.map(c => [c.name, c.set, c.number ? "#" + c.number : "", ownedIds.has(c.id) ? "owned" : "wanted", priceText(usdOf(c), "USD")].filter(Boolean).join(" — ")).join("\n");
    try { await navigator.clipboard.writeText(text); announce("List copied."); }
    catch (err) { announce("List ready. Clipboard was blocked."); }
  };
  const shareCollection = document.getElementById("shareCollection");
  if (shareCollection && window.BinderShare) {
    if (!wishMode) shareCollection.setAttribute("aria-label", "Share " + binder.name);
    shareCollection.onclick = () => BinderShare.openCollection(wishMode
      ? { kind:"wish", name:"Wishlist", color:"#E4E7DA", cards:wish, ownedIds }
      : { kind:"binder", name:binder.name, color:binder.color, cards:binder.cards, ownedIds });
  }
  if (!wishMode) {
    document.getElementById("fillFrom").onclick = () => openFill(binder.id);
    document.getElementById("discover").onclick = () => startDiscovery(binder.id);
    document.getElementById("renameBinder").onclick = () => {
      document.getElementById("binderSheetTitle").textContent = "Rename binder";
      document.getElementById("binderSheetBody").innerHTML = `<label class="field">Name<input id="renameInput" value="${esc(binder.name)}" maxlength="40"></label><button class="chip" id="saveRename" type="button">Save</button>`;
      openSheet("binderSheet");
      document.getElementById("saveRename").onclick = () => {
        const next = document.getElementById("renameInput").value.trim();
        if (!next) return;
        if (window.BinderThemes) {
          if (!BinderThemes.renameBinder(binderState, binder.id, next)) return;
        } else binder.name = next;
        saveBinders();
        closeSheet("binderSheet");
        renderBinders();
      };
    };
    document.getElementById("recolorBinder").onclick = () => {
      const current = coverColor(binder.color);
      document.getElementById("binderSheetTitle").textContent = "Cover color";
      document.getElementById("binderSheetBody").innerHTML = `<p class="fine">Pick a cloth. The cards in this binder stay where they are.</p><div class="swatches" id="swatches">${COLORS.map((c, i) => `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="Cover ${i + 1}" aria-pressed="${current.toLowerCase() === c.toLowerCase() ? "true" : "false"}"></button>`).join("")}</div>`;
      openSheet("binderSheet");
      document.querySelectorAll("#binderSheet .swatch").forEach(btn => btn.onclick = () => {
        if (window.BinderThemes) BinderThemes.recolorBinder(binderState, binder.id, btn.dataset.color);
        else binder.color = btn.dataset.color;
        closeSheet("binderSheet");
        saveBinders();
        if (settings.haptics) haptic(8);
      });
    };
    const deleteBtn = document.getElementById("deleteBinder");
    deleteBtn.setAttribute("aria-label", "Delete " + binder.name + ". Cards stay on your wishlist.");
    deleteBtn.onclick = () => openDeleteBinder(binder);
    document.getElementById("switchBinder").onclick = () => openBinderSwitch("view");
  }
  warmPages(list, flipPage, step, total);
  prebuild();
  paintContext();
  if (wishMode) paintDealsBadge();
}
let reuseFaces = null;
/* Fetch the art for the pages on either side, so a turn uncovers cards that
   are already loaded. */
const warmedArt = new Set();
function warmPages(list, at, step, total){
  const run = () => {
    const sheets = [at + step, at + step + 1, at - 1, at - 2, at + step * 2, at + step * 2 + 1];
    sheets.forEach(sheet => {
      if (sheet < 0 || sheet >= total) return;
      list.slice(sheet * 9, sheet * 9 + 9).forEach(card => {
        const url = artUrls(card, true)[0];
        if (!url || warmedArt.has(url)) return;
        if (warmedArt.size > 600) warmedArt.clear();
        warmedArt.add(url);
        const img = new Image();
        img.decoding = "async";
        img.src = url;
      });
    });
  };
  if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 1200 });
  else setTimeout(run, 250);
}

let showcaseCardRef = null;
/* The back of an inspected card: the facts a collector checks, in plain words. */
function inspectBack(card, sealed){
  const price = pocketPrice(card);
  const owned = ownedIds.has(card.id);
  const rows = [
    ["Set", card.set],
    ["Number", card.number ? "#" + card.number : ""],
    ["Rarity", card.rarity && card.rarity !== "—" ? card.rarity : ""],
    ["Artist", card.artist],
    ["Market", sealed ? "" : price],
    ["Status", sealed ? "" : owned ? "Got it" : "Still hunting"]
  ].filter(row => row[1]);
  return `<div class="iback"><p class="iback-kicker">BinderHunt</p><h3 class="iback-name">${esc(card.name || "Card")}</h3><dl class="iback-rows">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${sealed ? `<p class="iback-foot">The price stays sealed until you guess.</p>` : `<p class="iback-foot">Details has the price history.</p>`}</div>`;
}
/* Lift a card out of its pocket into the 3D inspect view. */
function openShowcase(card, from, opts){
  const sealed = !!(opts && opts.sealed);
  if (!card) return;
  if (!window.CardInspect) { openProfile(card); return; }
  const shown = from && from.querySelector("img");
  const quick = shown && shown.complete && shown.naturalWidth ? (shown.currentSrc || shown.src) : "";
  const ok = CardInspect.open({
    from: from || null,
    urls: artUrls(card, true),
    upgrade: sealed ? null : hdArt(card),
    quick,
    alt: altText(card),
    title: card.name || "Card",
    holo: isHolo(card),
    reduce: reduceMotion(),
    missing: () => binderMissingArt(card),
    backHtml: inspectBack(card, sealed),
    onDetails: sealed ? null : () => openProfile(card),
    onClose: () => { if (showcaseCardRef === card) showcaseCardRef = null; syncInert(); }
  });
  if (!ok) { openProfile(card); return; }
  showcaseCardRef = card;
  syncInert();
  if (settings.haptics) haptic(8);
}
function closeShowcase(){
  if (window.CardInspect && CardInspect.isOpen()) CardInspect.close("return");
}
/* Inspect input lives in js/card-inspect.js. */
function bindShowcase(){}
let menuOpener = null;
function closeMenu(){
  const menu = document.getElementById("menu");
  if (!menu || menu.hidden) return;
  menu.hidden = true;
  const back = menuOpener;
  menuOpener = null;
  if (back && back.isConnected && typeof back.focus === "function") back.focus();
}
function openMenu(anchor, card, binder){
  menuCard = { card, binder };
  const menu = document.getElementById("menu");
  menuOpener = anchor && anchor.focus ? anchor : document.activeElement;
  const r = anchor.getBoundingClientRect();
  menu.hidden = false;
  menu.setAttribute("aria-label", (card && card.name) ? card.name + " actions" : "Card actions");
  menu.style.left = Math.min(r.left, window.innerWidth - 200) + "px";
  menu.style.top = Math.min(r.bottom + 4, window.innerHeight - 230) + "px";
  const owned = ownedIds.has(card.id);
  const ownText = owned ? "Undo got it" : "Got it!";
  const wished = !binder && wish.some(item => item && item.id === card.id);
  const wantedOn = wished && mostWantedOn(card.id);
  menu.innerHTML = `<button type="button" role="menuitem" id="menuOwn">${ownText}</button>` + (binder
    ? `<button type="button" role="menuitem" id="menuRemove">Remove from ${esc(binder.name)}</button>`
    : `<button type="button" role="menuitem" id="menuRemove">Remove from wishlist</button>`) +
    (wished ? `<button type="button" role="menuitem" id="menuWanted">${wantedOn ? "Remove from Most Wanted" : "Mark as Most Wanted"}</button>` : "") +
    `<button type="button" role="menuitem" id="menuBinders">In binders</button>`;
  const ownBtn = document.getElementById("menuOwn");
  ownBtn.setAttribute("aria-label", ownText + (owned ? " for " + (card.name || "this card") : ". Mark " + (card.name || "this card") + " as owned"));
  ownBtn.onclick = () => {
    closeMenu();
    setOwned(card, !ownedIds.has(card.id), "menu");
  };
  document.getElementById("menuRemove").onclick = () => {
    if (binder) removeFromBinder(binder, card.id);
    else removeFromWish(card.id);
    closeMenu();
    renderBinders();
  };
  const menuWanted = document.getElementById("menuWanted");
  if (menuWanted) menuWanted.onclick = () => {
    closeMenu();
    ensureMostWanted().then(ui => {
      if (ui) ui.toggleCard(card);
      if (tab === "binders") renderBinders();
    }).catch(() => {});
  };
  document.getElementById("menuBinders").onclick = () => {
    closeMenu();
    openMembership(card);
  };
  menu.querySelector("button").focus();
}
const THEME_PRESETS = {
  jungle: { name:"Jungle", color:"#ABB28D", kind:"set", setId:"base2", setLabel:"Jungle" },
  water: { name:"Water", color:"#86DEFF", kind:"type", type:"Water" },
  iono: { name:"Iono", color:"#F6C9C9", kind:"pokemon", mon:"Iono" }
};
function binderChoiceMarkup(activeId){
  return binderState.binders.map(b => {
    const on = b.id === activeId;
    const theme = themeOf(b);
    const sub = theme.kind !== "none" ? themeLabel(theme) : (b.cards.length === 1 ? "1 card" : b.cards.length + " cards");
    return `<button type="button" class="binder-choice${on ? " on" : ""}" data-id="${esc(b.id)}" aria-pressed="${on ? "true" : "false"}"><i style="background:${coverColor(b.color)}"></i><span><b>${esc(b.name)}</b><small>${esc(sub)}</small></span></button>`;
  }).join("");
}
function openBinderSwitch(mode){
  const hunting = mode === "hunt";
  document.getElementById("binderSheetTitle").textContent = hunting ? "Hunt into a binder" : "Switch binder";
  const active = hunting ? binderState.discoveryId : (binderView && binderView.kind === "binder" ? binderView.id : "");
  const choices = binderState.binders.length ? `<div class="binder-choices">${binderChoiceMarkup(active)}</div>` : `<p class="fine">No themed binders yet.</p>`;
  const extra = hunting
    ? `<button class="chip" id="huntWishlistOnly" type="button">Wishlist only</button>`
    : `<button type="button" class="binder-choice" data-kind="wish"><i style="background:#E4E7DA"></i><span><b>Wishlist</b><small>Every saved card</small></span></button>`;
  document.getElementById("binderSheetBody").innerHTML = `<p class="fine">${hunting ? "Right-swipes still join your wishlist, and also this binder." : "Opening another binder leaves your wishlist where it is."}</p>${extra}${choices}`;
  document.querySelectorAll("#binderSheetBody .binder-choice").forEach(btn => btn.onclick = () => {
    if (btn.dataset.kind === "wish") {
      closeSheet("binderSheet");
      binderView = { kind:"wish" };
      flipPage = 0;
      showTab("binders");
      return;
    }
    const id = btn.dataset.id;
    if (!id) return;
    closeSheet("binderSheet");
    if (hunting) {
      if (id !== binderState.discoveryId) startDiscovery(id);
      return;
    }
    binderView = { kind:"binder", id };
    flipPage = 0;
    binderOpenAnim = true;
    showTab("binders");
  });
  const only = document.getElementById("huntWishlistOnly");
  if (only) only.onclick = () => { closeSheet("binderSheet"); stopDiscoveryHunt(); };
  openSheet("binderSheet");
}
function openDeleteBinder(binder){
  if (!binder) return;
  document.getElementById("binderSheetTitle").textContent = "Delete " + binder.name + "?";
  document.getElementById("binderSheetBody").innerHTML = `<p class="fine">This removes the ${esc(binder.name)} binder only. Every card stays on your wishlist, and any other binder that has it keeps it.</p><button class="chip" id="cancelDelete" type="button">Keep it</button><button class="chip danger" id="confirmDelete" type="button">Delete binder</button>`;
  document.getElementById("cancelDelete").onclick = () => closeSheet("binderSheet");
  document.getElementById("confirmDelete").onclick = () => {
    const wasHunt = binderState.discoveryId === binder.id;
    if (window.BinderThemes) BinderThemes.deleteBinder(binderState, binder.id);
    else {
      binderState.binders = binderState.binders.filter(b => b.id !== binder.id);
      if (wasHunt) binderState.discoveryId = "";
    }
    if (binderView && binderView.kind === "binder" && binderView.id === binder.id) binderView = null;
    if (wasHunt) {
      const patch = themePatch(binder);
      if (patch.set) filters.set = "";
      if (patch.type) filters.type = "";
      if (patch.names.length) filters.names = [];
      saveFilters();
    }
    closeSheet("binderSheet");
    saveBinders();
    if (wasHunt && tab === "hunt") restart();
    announce(binder.name + " was deleted. Your wishlist still has every card.");
  };
  openSheet("binderSheet");
}
function openMembership(card){
  if (!card) return;
  document.getElementById("binderSheetTitle").textContent = card.name ? card.name : "Binders";
  const rows = binderState.binders.map(b => {
    const on = (b.cards || []).some(c => c && c.id === card.id);
    return `<label class="choice binder-member"><input type="checkbox" data-binder="${esc(b.id)}" ${on ? "checked" : ""}><i class="swatch-dot" style="background:${coverColor(b.color)}"></i><span>${esc(b.name)}</span></label>`;
  }).join("");
  const empty = binderState.binders.length ? "" : `<p class="fine">No themed binders yet.</p><button class="chip" id="membershipCreate" type="button">New binder</button>`;
  document.getElementById("binderSheetBody").innerHTML = `<p class="fine">A card can sit in more than one binder. Taking it out of a binder leaves it on your wishlist.</p>${rows}${empty}<button class="chip" id="membershipDone" type="button">Done</button>`;
  document.querySelectorAll("#binderSheetBody input[data-binder]").forEach(input => {
    input.onchange = () => {
      const target = binderState.binders.find(b => b.id === input.dataset.binder);
      if (!target) return;
      if (input.checked) addToBinder(target, card);
      else removeFromBinder(target, card.id);
    };
  });
  const create = document.getElementById("membershipCreate");
  if (create) create.onclick = () => { closeSheet("binderSheet"); openBinderForm(); };
  document.getElementById("membershipDone").onclick = () => closeSheet("binderSheet");
  openSheet("binderSheet");
}
async function openBinderForm(){
  await loadMeta();
  document.getElementById("binderSheetTitle").textContent = "New binder";
  const setList = Array.isArray(meta.sets) ? meta.sets : [];
  const typeList = (Array.isArray(meta.types) && meta.types.length ? meta.types : CARD_TYPES).filter(t => typeof t === "string");
  const sets = setList.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("");
  const types = typeList.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
  document.getElementById("binderSheetBody").innerHTML = `<p class="fine">Name a theme and a pastel cover. Jungle can be a set, Water a type, Iono a card name. Right-swipes still land on your wishlist.</p>
    <div class="preset-row" id="binderPresets"><button type="button" class="chip" data-preset="jungle">Jungle</button><button type="button" class="chip" data-preset="water">Water</button><button type="button" class="chip" data-preset="iono">Iono</button></div>
    <label class="field">Name<input id="bName" maxlength="40" placeholder="Jungle"></label>
    <fieldset><legend>Theme</legend>
      <label class="choice"><input type="radio" name="theme" value="none" checked> Any card</label>
      <label class="choice"><input type="radio" name="theme" value="set"> A set</label>
      <label class="choice"><input type="radio" name="theme" value="type"> A type</label>
      <label class="choice"><input type="radio" name="theme" value="pokemon"> A name</label>
    </fieldset>
    <label class="field" id="setField" hidden>Set<select id="bSet">${sets}</select></label>
    <label class="field" id="typeField" hidden>Type<select id="bType">${types}</select></label>
    <label class="field" id="monField" hidden>Card name<input id="bMon" maxlength="24" placeholder="Iono"></label>
    <p class="fine">Cover</p>
    <div class="swatches" id="swatches">${COLORS.map((c, i) => `<button type="button" class="swatch" data-color="${c}" style="background:${c}" aria-label="Cover ${i + 1}" aria-pressed="${i === 0 ? "true" : "false"}"></button>`).join("")}</div>
    <fieldset><legend>Charm</legend>
      <label class="choice"><input type="radio" name="charm" value="none" checked> Plain cover</label>
      <label class="choice"><input type="radio" name="charm" value="toad"> Toad charm</label>
      <label class="choice"><input type="radio" name="charm" value="sticker"> Star sticker</label>
    </fieldset>
    <button class="chip" id="createBinder" type="button">Create binder</button>`;
  let color = COLORS[0];
  const syncThemeFields = () => {
    const kind = (document.querySelector("#binderSheet input[name=theme]:checked") || {}).value || "none";
    document.getElementById("setField").hidden = kind !== "set";
    document.getElementById("typeField").hidden = kind !== "type";
    document.getElementById("monField").hidden = kind !== "pokemon";
  };
  document.querySelectorAll("input[name=theme]").forEach(input => input.onchange = syncThemeFields);
  const paintSwatch = () => {
    document.querySelectorAll("#binderSheet .swatch").forEach(s => s.setAttribute("aria-pressed", s.dataset.color === color ? "true" : "false"));
  };
  document.querySelectorAll("#binderSheet .swatch").forEach(btn => btn.onclick = () => { color = btn.dataset.color; paintSwatch(); });
  document.querySelectorAll("#binderPresets [data-preset]").forEach(btn => btn.onclick = () => {
    const preset = THEME_PRESETS[btn.dataset.preset];
    if (!preset) return;
    document.getElementById("bName").value = preset.name;
    color = preset.color;
    paintSwatch();
    const radio = document.querySelector(`#binderSheet input[name=theme][value="${preset.kind}"]`);
    if (radio) radio.checked = true;
    syncThemeFields();
    if (preset.kind === "set") {
      const sel = document.getElementById("bSet");
      if (![...sel.options].some(o => o.value === preset.setId)) {
        const opt = document.createElement("option");
        opt.value = preset.setId;
        opt.textContent = preset.setLabel || preset.setId;
        sel.append(opt);
      }
      sel.value = preset.setId;
    }
    if (preset.kind === "type") {
      const sel = document.getElementById("bType");
      if (![...sel.options].some(o => o.value === preset.type)) {
        const opt = document.createElement("option");
        opt.value = preset.type;
        opt.textContent = preset.type;
        sel.append(opt);
      }
      sel.value = preset.type;
    }
    if (preset.kind === "pokemon") document.getElementById("bMon").value = preset.mon || "";
  });
  document.getElementById("createBinder").onclick = () => {
    const name = document.getElementById("bName").value.trim();
    if (!name) { announce("Name the binder first."); return; }
    const kind = (document.querySelector("#binderSheet input[name=theme]:checked") || {}).value || "none";
    const setId = kind === "set" ? document.getElementById("bSet").value : "";
    const type = kind === "type" ? document.getElementById("bType").value : "";
    const mon = kind === "pokemon" ? cleanMon(document.getElementById("bMon").value) : "";
    if (kind === "set" && !setId) { announce("Pick a set for this theme."); return; }
    if (kind === "type" && !type) { announce("Pick a type for this theme."); return; }
    if (kind === "pokemon" && !mon) { announce("Name the card for this theme."); return; }
    const theme = { kind, setId, type, name: mon };
    const charm = (document.querySelector("#binderSheet input[name=charm]:checked") || {}).value || "none";
    const binder = window.BinderThemes
      ? BinderThemes.createBinder(binderState, { name, color, theme, charm })
      : { id:"b" + Date.now().toString(36), name, color, theme, cards:[], charm };
    if (!binder) { announce("Name the binder first."); return; }
    if (!window.BinderThemes) binderState.binders.push(binder);
    saveBinders();
    countEvent("binder-created");
    noteBinderEngagement();
    closeSheet("binderSheet");
    binderView = { kind:"binder", id:binder.id };
    flipPage = 0;
    binderOpenAnim = true;
    if (settings.haptics) haptic(10);
    renderBinders();
    announce(name + " is ready.");
  };
  openSheet("binderSheet");
}
function openFill(id){
  fillBinderId = id;
  fillSelected = new Set();
  const binder = binderState.binders.find(b => b.id === id);
  if (!binder) return;
  document.getElementById("fillTitle").textContent = "Fill " + binder.name;
  drawFill();
  openSheet("fillSheet");
}
function drawFill(){
  const binder = binderState.binders.find(b => b.id === fillBinderId);
  const body = document.getElementById("fillBody");
  if (!binder) return;
  const theme = themeOf(binder);
  const cards = wish.filter(c => matchesTheme(c, theme));
  if (!cards.length) {
    body.innerHTML = `<p class="empty-state">No wishlist cards match this theme yet. Swipe to discover some. ${toad()}</p><button class="chip" id="fillDiscover" type="button">Swipe to discover</button>`;
    document.getElementById("fillDiscover").onclick = () => { closeSheet("fillSheet"); startDiscovery(binder.id); };
    return;
  }
  body.innerHTML = `<p class="fine">${theme.kind && theme.kind !== "none" ? "Showing wishlist cards that match " + themeLabel(theme) + "." : "Every wishlist card."} Select any you want in this binder.</p><div class="pick-grid" id="pickGrid"></div><button class="chip" id="addSelected" type="button">Add selected</button>`;
  const grid = document.getElementById("pickGrid");
  cards.forEach(card => {
    const already = binder.cards.some(c => c.id === card.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick";
    btn.setAttribute("aria-pressed", already ? "true" : "false");
    btn.disabled = already;
    btn.innerHTML = `<span class="art"></span><b>${esc(card.name)}</b><span class="fine">${ownedIds.has(card.id) ? "Owned" : "Wanted"}</span>`;
    const art = document.createElement("div");
    paintArt(art, card);
    btn.querySelector(".art").replaceWith(art);
    btn.onclick = () => {
      if (fillSelected.has(card.id)) fillSelected.delete(card.id); else fillSelected.add(card.id);
      btn.setAttribute("aria-pressed", fillSelected.has(card.id) ? "true" : "false");
    };
    grid.append(btn);
  });
  document.getElementById("addSelected").onclick = () => {
    let n = 0;
    cards.forEach(card => { if (fillSelected.has(card.id) && addToBinder(binder, card)) n++; });
    closeSheet("fillSheet");
    renderBinders();
    announce(n ? "Added " + n + " to " + binder.name + "." : "Those cards are already in " + binder.name + ".");
  };
}
function startDiscovery(id){
  const binder = binderState.binders.find(b => b.id === id);
  if (!binder) return;
  if (window.BinderThemes) {
    if (!BinderThemes.switchActive(binderState, id)) return;
  } else binderState.discoveryId = id;
  saveBinders();
  const patch = themePatch(binder);
  dropHeldFilters();
  filters = blankFilters();
  filters.set = patch.set;
  filters.type = patch.type;
  filters.names = patch.names.slice();
  saveFilters();
  binderView = null;
  showTab("hunt");
  restart();
  const theme = themeOf(binder);
  const extra = theme.kind !== "none" ? " Hunting " + themeLabel(theme) + "." : "";
  announce("Adding to " + binder.name + ". Right-swipes also join your wishlist." + extra);
}

function parseDay(s){
  const m = String(s || "").match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}
function scryHistory(card){
  const rec = scryRecord(card);
  const variant = selectedVariant(card);
  if (!rec || rec.missing || !variant) return [];
  const names = [...new Set((rec.history || []).map(row => row && row.v).filter(Boolean))];
  const name = chosenVariant(names, variant.key);
  if (!name) return [];
  return (rec.history || []).filter(row => row && row.v === name && pos(row.m)).map(row => ({ t:parseDay(row.d), label:String(row.d).slice(0, 10), value:pos(row.m) })).filter(p => p.t && p.value).sort((a, b) => a.t - b.t);
}
let watchAssets = null;
function ensurePriceWatch(){
  if (window.BinderPriceWatch && priceHistoryReady) return Promise.resolve();
  if (watchAssets) return watchAssets;
  const had = !!window.BinderPriceWatch;
  watchAssets = (had ? Promise.resolve() : loadScript("js/price-watch.js")).then(() => {
    return typeof ensurePriceHistory === "function" ? ensurePriceHistory() : null;
  }).then(() => {
    if (!had) refreshWatchSurfaces();
  }).catch(err => {
    watchAssets = null;
    throw err;
  });
  return watchAssets;
}
function watchPointsFor(card){
  if (!card || !card.id || !priceHistoryReady || !priceHistoryFile || !window.BinderPriceHistory) return [];
  const cards = priceHistoryFile.cards;
  if (!cards || !Object.prototype.hasOwnProperty.call(cards, card.id)) return [];
  const entry = cards[card.id];
  const name = historyVariantName(card, entry);
  const packed = entry && name ? entry[name] : null;
  return packed ? BinderPriceHistory.unpack(packed) : [];
}
function saveStamp(id){
  const events = (logState && logState.events) || [];
  for (let i = events.length - 1; i >= 0; i--) {
    const row = events[i];
    if (!row || row.k !== "save" || row.id !== id || !/^\d{4}-\d{2}-\d{2}$/.test(row.t || "")) continue;
    const t = Date.parse(row.t + "T00:00:00Z");
    if (Number.isFinite(t) && t > 0) return t;
  }
  return 0;
}
function watchRecord(id){
  if (!id || !window.BinderPriceWatch) return null;
  try { return BinderPriceWatch.read(localStorage)[id] || null; }
  catch (e) { return null; }
}
function watchMove(card){
  if (!card || !card.id || !window.BinderPriceWatch || !window.BinderPriceHistory) return null;
  const points = watchPointsFor(card);
  let rec = null;
  try { rec = BinderPriceWatch.anchor(localStorage, card.id, points); }
  catch (e) { rec = null; }
  if (!rec) rec = watchRecord(card.id);
  const savedAt = rec && rec.at ? rec.at : saveStamp(card.id);
  try {
    return BinderPriceWatch.move({
      points,
      savedPrice: rec && rec.price != null ? rec.price : null,
      savedAt,
      windowMove: BinderPriceHistory.windowMove
    });
  } catch (e) { return null; }
}
function watchRows(list){
  if (!window.BinderPriceWatch) return [];
  const rows = (list || []).map(card => ({ card, move: watchMove(card) }));
  return BinderPriceWatch.ordered(rows);
}
function watchDropCount(list){
  if (!window.BinderPriceWatch) return 0;
  return BinderPriceWatch.dropping((list || []).map(card => ({ card, move: watchMove(card) }))).length;
}
function watchCountText(list){
  if (!window.BinderPriceWatch) return "";
  return BinderPriceWatch.countLabel(watchDropCount(list));
}
function moveIs7d(move){
  return !!(move && move.basis === "7d");
}
function rowsUse7d(rows){
  return (rows || []).some(row => moveIs7d(row && row.move));
}
function watchDropRows(list){
  if (!window.BinderPriceWatch) return [];
  return BinderPriceWatch.dropping((list || []).map(card => ({ card, move: watchMove(card) })));
}
function watchSinceLine(list){
  const label = watchCountText(list);
  if (!label) return "";
  const drops = watchDropRows(list);
  const week = drops.filter(row => moveIs7d(row.move)).length;
  if (!week) return label + " since you saved them.";
  if (week === drops.length) return label + " over the last 7 days.";
  return label + ".";
}
function watchShelfBlurb(rows){
  if (!rowsUse7d(rows)) return "Since you saved them. Biggest drops first.";
  const week = rows.filter(row => moveIs7d(row.move)).length;
  if (week === rows.length) return "Over the last 7 days, because the save day isn't on this device. Biggest drops first.";
  return "Biggest drops first. Last 7 days is used when the save day isn't on this device.";
}
function watchDropsBlurb(rows){
  if (!rows || !rows.length) return "No wishlist cards have dropped enough to show.";
  if (!rowsUse7d(rows)) return "Biggest drops since you saved them.";
  if (rows.every(row => moveIs7d(row.move))) return "Biggest drops over the last 7 days. The save day isn't on this device.";
  return "Biggest drops first. Last 7 days is used when the save day isn't on this device.";
}
function watchListLabel(rows, dropsOnly){
  const week = rowsUse7d(rows);
  if (dropsOnly) {
    return week
      ? "Wishlist price drops, biggest first. Last 7 days is used when the save day isn't on this device."
      : "Wishlist price drops, biggest first";
  }
  return week
    ? "Wishlist price changes, biggest drops first. Last 7 days is used when the save day isn't on this device."
    : "Wishlist price changes since you saved, biggest drops first";
}
function forgetWatch(id){
  const clean = cleanId(String(id || ""));
  if (!clean) return;
  try {
    if (window.BinderPriceWatch && typeof BinderPriceWatch.forget === "function") {
      BinderPriceWatch.forget(localStorage, clean);
      return;
    }
    const raw = JSON.parse(localStorage.getItem("bh.pricewatch.v1") || "null");
    if (!raw || !raw.cards || typeof raw.cards !== "object" || Array.isArray(raw.cards)) return;
    if (!Object.prototype.hasOwnProperty.call(raw.cards, clean)) return;
    if (!/^[a-z0-9._-]+$/i.test(clean)) return;
    delete raw.cards[clean];
    localStorage.setItem("bh.pricewatch.v1", JSON.stringify({ v: 1, cards: raw.cards }));
  } catch (e) {}
}
function rememberWatch(card){
  const id = card && cleanId(String(card.id || ""));
  if (!id) return;
  ensurePriceWatch().then(() => {
    if (!window.BinderPriceWatch || !wish.some(c => c && c.id === id)) return;
    const points = watchPointsFor(card);
    const last = points.length ? points[points.length - 1] : null;
    BinderPriceWatch.remember(localStorage, id, { price: last ? last.value : null, at: Date.now() });
    refreshWatchSurfaces();
    noteMilestones();
  }).catch(() => {});
}
function refreshWatchSurfaces(){
  if (typeof paintRail === "function") paintRail();
  if (tab !== "binders" || watchRendering) return;
  if (binderView && !(binderView.kind === "wish" && (wishWatch || wishWanted))) return;
  sideKey = "";
  renderBinders();
}
function watchRow(card, move){
  const li = document.createElement("li");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "watch-row";
  const meta = [card.set, card.number ? "#" + card.number : "", move && move.basis === "7d" ? "Last 7 days" : ""].filter(Boolean).join(" · ");
  const name = card.name || "Card";
  const art = document.createElement("span");
  art.className = "watch-art";
  art.setAttribute("aria-hidden", "true");
  btn.innerHTML = `<span class="watch-copy"><b>${esc(name)}</b>${meta ? `<span class="fine">${esc(meta)}</span>` : ""}</span>${BinderPriceWatch.badgeHtml(move)}`;
  btn.prepend(art);
  paintArt(art, card, { priority:"low", lazy:true });
  const img = art.querySelector("img");
  if (img) img.alt = "";
  btn.onclick = () => openProfile(card);
  li.append(btn);
  return li;
}
function paintWatchList(host, rows, label){
  const list = document.createElement("ul");
  list.className = "watch-list";
  list.setAttribute("aria-label", label);
  rows.forEach(row => { if (row && row.card && row.move) list.append(watchRow(row.card, row.move)); });
  host.append(list);
  return list;
}
// Price-drop badge. Uses only the cached Scrydex raw near-mint USD history
// already stored for the card (data/scrydex.json keeps about 90 days). This
// does not call Scrydex.
// Window: newest cached day for the printing on screen, compared with the
// newest point on or before 30 days earlier. That baseline has to fall
// between 30 and 45 days before the newest day, so a short series, or a lone
// older point, does not pretend to be a 30-day move. The window is measured
// from the newest cached day, not from today's calendar date.
// Threshold: the newest market is at least 10% below that baseline. Both
// prices have to be finite and greater than zero. Missing history, no
// matching printing, or a non-finite percent shows no badge.
const DROP_MIN_PCT = 10;
const DROP_WINDOW_DAYS = 30;
const DROP_MAX_LAG_DAYS = 45;
function priceDrop(card){
  if (!card || !card.id) return null;
  const points = scryHistory(card);
  if (!points || points.length < 2) return null;
  const last = points[points.length - 1];
  if (!last || !(last.value > 0) || !(last.t > 0)) return null;
  const target = last.t - DROP_WINDOW_DAYS * 86400000;
  let prev = null;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (point && point.t <= target && point.value > 0) prev = point;
  }
  if (!prev || !(prev.t > 0) || !(prev.value > 0)) return null;
  const lag = (last.t - prev.t) / 86400000;
  if (!(lag >= DROP_WINDOW_DAYS && lag <= DROP_MAX_LAG_DAYS)) return null;
  const pct = (prev.value - last.value) / prev.value * 100;
  if (!Number.isFinite(pct) || pct < DROP_MIN_PCT) return null;
  const shown = Math.round(pct);
  if (!Number.isFinite(shown) || shown < DROP_MIN_PCT) return null;
  const days = Math.round(lag);
  if (!Number.isFinite(days) || days < DROP_WINDOW_DAYS) return null;
  return { pct, shown, days };
}
function dropBadgeMarkup(drop){
  if (!drop || !Number.isFinite(drop.shown) || drop.shown < DROP_MIN_PCT) return "";
  const quiet = "Down " + drop.shown + "% versus about " + drop.days + " days ago";
  return `<span class="drop-badge" data-pct="${drop.shown}"><span aria-hidden="true">↓${drop.shown}%</span><span class="sr-only">${esc(quiet)}</span></span>`;
}
function droppedCount(list){
  let n = 0;
  (list || []).forEach(card => { if (priceDrop(card)) n++; });
  return n;
}
function droppedCountMarkup(n){
  if (!Number.isFinite(n) || n < 1) return "";
  const label = n === 1 ? "1 wishlisted card dropped" : n + " wishlisted cards dropped";
  return `<span class="drop-badge drop-count"><span aria-hidden="true">Dropped ${n}</span><span class="sr-only">${esc(label)}</span></span>`;
}
function priceUpdatedLabel(card){
  const rec = scryRecord(card);
  if (!rec || rec.missing) return "";
  const raw = rec.fetched_at;
  if (typeof raw !== "string" || !raw.trim()) return "";
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return "";
  const elapsed = Date.now() - parsed;
  if (!Number.isFinite(elapsed) || elapsed < 0) return "";
  const days = Math.floor(elapsed / 86400000);
  if (!Number.isFinite(days) || days < 0 || days > 3650) return "";
  const label = days === 0 ? "Price updated today" : "Price updated " + days + "d ago";
  if (/NaN|undefined|\$0(?:\.00)?\b/.test(label)) return "";
  return label;
}
function marketBlock(card, variant, shown){
  const badge = dropBadgeMarkup(priceDrop(card));
  const price = shown ? priceText(shown.amount, shown.currency) : "—";
  const caption = settings.currency === "EUR" ? "Cardmarket average" : "Raw · ungraded";
  const printing = marketCaption(card, variant);
  const tag = shownVariantTag(variant);
  const detail = settings.currency === "EUR"
    ? (variant && variant.label ? variant.label : "European average")
    : (tag ? tag + " · near mint" : (printing && printing !== "Market (raw NM)" ? printing + " · near mint" : "Near mint · TCGplayer"));
  const updated = priceUpdatedLabel(card);
  const fresh = updated ? `<p class="price-fresh">${esc(updated)}</p>` : "";
  const tagHtml = tag ? `<span class="variant-tag">${esc(tag)}</span>` : "";
  return `<div class="market"><div class="market-copy"><p class="eyebrow">${esc(caption)}</p><div class="price-row"><p class="market-price">${esc(price)}</p>${tagHtml}${badge}</div>${detail ? `<p class="fine">${esc(detail)}</p>` : ""}${fresh}</div></div>`;
}
function trendHistory(card){
  const variant = selectedVariant(card);
  const list = (card.printings || []).filter(p => p && ((p.points && p.points.length) || pos(p.avg)));
  const printing = variant ? list.find(p => samePrinting(p.label, variant.key)) : null;
  const source = printing || null;
  const pts = (source && source.points && source.points.length) ? source.points : ((card.cm && card.cm.points) || []);
  const avg = source ? pos(source.avg) : pos(card.cm && card.cm.avg);
  if (!pts.length && avg == null) return [];
  const anchor = parseDay(source && source.updated) || Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  const day = 86400000;
  const back = { "30-day avg":30, "7-day avg":7, "1-day avg":1 };
  const points = pts.filter(p => p && p.value).map(p => ({ t:anchor - (back[p.label] || 0) * day, label:p.label, value:p.value }));
  if (avg) points.push({ t:anchor, label:"Latest average", value:avg });
  const seen = new Set();
  return points.filter(p => p.t && p.value && !seen.has(p.t) && seen.add(p.t)).sort((a, b) => a.t - b.t);
}
const FX_KEY = "bh.fx.v1";
const FX_FALLBACK = 1.1253;
let fxRate = FX_FALLBACK;
let fxPending = null;
function readFx(){
  try {
    const raw = JSON.parse(localStorage.getItem(FX_KEY) || "null");
    if (raw && raw.date === localDay() && raw.eurUsd > 0.2 && raw.eurUsd < 5) return raw.eurUsd;
  } catch (e) {}
  return null;
}
function useFx(rate){
  if (!(rate > 0.2 && rate < 5)) return fxRate;
  const changed = rate !== fxRate;
  fxRate = rate;
  if (changed && profilePinned && profileCard && !profileEl.hidden) renderProfile(cardCache.get(profileCard.id) || profileCard);
  if (changed) { summaryId = ""; paintDeckSummary(currentTop()); }
  return fxRate;
}
function ensureFx(){
  if (fxPending) return fxPending;
  fxPending = (async () => {
    try {
      const res = await fetch("data/fx.json", { cache:"no-cache", signal:AbortSignal.timeout(3000) });
      if (res.ok) {
        const file = await res.json();
        const filed = file && pos(file.eurUsd);
        if (filed) return useFx(filed);
      }
    } catch (e) {}
    const cached = readFx();
    if (cached) return useFx(cached);
    if (navigator.onLine === false) return useFx(fxRate);
    try {
      const res = await fetch("https://api.frankfurter.dev/v1/latest?from=EUR&to=USD", { signal:AbortSignal.timeout(3000) });
      if (res.ok) {
        const live = await res.json();
        const rate = live && live.rates ? pos(live.rates.USD) : null;
        if (rate) {
          try { localStorage.setItem(FX_KEY, JSON.stringify({ date:localDay(), eurUsd:rate })); } catch (e) {}
          return useFx(rate);
        }
      }
    } catch (e) {}
    return useFx(FX_FALLBACK);
  })().catch(() => useFx(FX_FALLBACK)).finally(() => { fxPending = null; });
  return fxPending;
}
function priceSeries(card){
  const sales = scryHistory(card);
  if (sales.length >= 2) return { points:sales, source:"sales", currency:"USD", note:"Drag the line, or focus it and use the arrow keys, for a day." };
  const trend = trendHistory(card);
  if (trend.length >= 2) {
    if (settings.currency === "EUR") return { points:trend, source:"trend", currency:"EUR", note:"Cardmarket 30-day, 7-day, and 1-day averages, in euros. Not a daily sales history." };
    const rate = fxRate || FX_FALLBACK;
    const points = trend.map(p => ({ t:p.t, label:p.label, value:Math.round(p.value * rate * 100) / 100 }));
    return { points, source:"trend", currency:"USD", note:"approx. USD from Cardmarket. 30-day, 7-day, and 1-day averages, not a daily sales history." };
  }
  return { points:[], source:"", currency:"USD", note:"" };
}
function trendIsThin(points){
  const vals = points.map(p => p.value).filter(v => typeof v === "number" && v > 0);
  if (vals.length < 2) return true;
  const min = Math.min(...vals), max = Math.max(...vals);
  if (max < 1) return true;
  if (max - min < 0.05) return true;
  if (min > 0 && (max - min) / min < 0.005) return true;
  return false;
}
function ranged(points){
  if (!points.length) return [];
  const last = points[points.length - 1].t;
  const days = chartRange === "1M" ? 30 : chartRange === "3M" ? 90 : chartRange === "1Y" ? 365 : 100000;
  return points.filter(p => last - p.t <= days * 86400000);
}
function change30(points){
  if (points.length < 2) return null;
  const last = points[points.length - 1];
  const target = last.t - 30 * 86400000;
  let prev = null;
  points.forEach(p => { if (p.t <= target) prev = p; });
  if (!prev || prev.value <= 0 || last.value <= 0) return null;
  const pct = (last.value - prev.value) / prev.value * 100;
  return Number.isFinite(pct) ? pct : null;
}
function seriesWindow(points, days){
  if (!points || !points.length) return [];
  const last = points[points.length - 1].t;
  if (!(last > 0)) return [];
  const span = days * 86400000;
  return points.filter(p => p && p.t > 0 && p.value > 0 && last - p.t <= span);
}
function covered(points, minSpan){
  if (!points || points.length < 2) return false;
  const span = (points[points.length - 1].t - points[0].t) / 86400000;
  return Number.isFinite(span) && span + 1e-6 >= minSpan;
}
// 30-day and 90-day moves use the cached series only. The baseline is the
// newest point on or before the window, and it has to sit close to that
// window so a short series is not labelled as a 90-day change.
function windowMove(points, days, minLag, maxLag){
  if (!points || points.length < 2) return null;
  const last = points[points.length - 1];
  if (!last || !(last.value > 0) || !(last.t > 0)) return null;
  const target = last.t - days * 86400000;
  let prev = null;
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (point && point.t <= target && point.value > 0) prev = point;
  }
  if (!prev && points[0] && points[0].value > 0) {
    const lag0 = (last.t - points[0].t) / 86400000;
    if (lag0 >= minLag && lag0 <= maxLag) prev = points[0];
  }
  if (!prev || !(prev.t > 0) || !(prev.value > 0)) return null;
  const lag = (last.t - prev.t) / 86400000;
  if (!(lag >= minLag && lag <= maxLag)) return null;
  const pct = (last.value - prev.value) / prev.value * 100;
  if (!Number.isFinite(pct)) return null;
  const dir = pct >= 0.05 ? "up" : pct <= -0.05 ? "down" : "flat";
  const shown = dir === "flat" ? 0 : Math.round(Math.abs(pct) * 10) / 10;
  if (!Number.isFinite(shown) || (dir !== "flat" && shown <= 0)) return null;
  return { pct, shown, dir, days:Math.round(lag) };
}
function historyView(points){
  const pack = days => {
    const windowed = seriesWindow(points, days);
    const minSpan = days === 90 ? 75 : 30;
    return { days, points:windowed, ok:covered(windowed, minSpan) };
  };
  const choice = chartRange === "30d" || chartRange === "1M" ? 30 : 90;
  if (historyPicked) return pack(choice);
  const quarter = pack(90);
  if (quarter.ok) return quarter;
  const month = pack(30);
  if (month.ok) return month;
  return quarter;
}
function moveWord(move){
  const word = move.dir === "down" ? "down" : move.dir === "up" ? "up" : "unchanged";
  return word + " " + move.shown.toFixed(1) + " percent";
}
function lineStroke(move){
  if (!move || move.dir === "flat") return "#146f96";
  return move.dir === "down" ? "#8d4a4a" : "#737863";
}
function historyAria(view, currency, move30, move90){
  const pts = view.points || [];
  const bits = ["Raw price history"];
  if (pts.length >= 2) {
    const from = priceText(pts[0].value, currency);
    const to = priceText(pts[pts.length - 1].value, currency);
    if (from !== "—" && to !== "—") bits.push("from " + from + " to " + to);
  }
  if (move30) bits.push("30 day " + moveWord(move30));
  if (move90) bits.push("90 day " + moveWord(move90));
  return bits.join(", ");
}
function historyCaption(view){
  const pts = view.points || [];
  if (pts.length < 2 || !/^\d{4}/.test(String(pts[0].label || ""))) return "";
  const day = label => String(label || "").slice(5).replace("-", "/");
  const span = Math.round((pts[pts.length - 1].t - pts[0].t) / 86400000);
  const length = Number.isFinite(span) && span > 0 ? span + " days · " : "";
  return length + day(pts[0].label) + " – " + day(pts[pts.length - 1].label);
}
function rangeButton(days, move, pressed){
  const id = days + "d";
  const arrow = !move ? "" : move.dir === "down" ? "▼" : move.dir === "up" ? "▲" : "–";
  const face = move ? id + " " + arrow + " " + move.shown.toFixed(1) + "%" : id;
  const spoken = (move ? days + " day change, " + moveWord(move) : days + " day change unavailable");
  const name = face + ". " + spoken;
  const tone = move ? "move " + move.dir : "";
  return `<button type="button" class="${tone}" data-range="${id}" aria-pressed="${pressed ? "true" : "false"}" aria-label="${esc(name)}">${esc(face)}</button>`;
}
function gradeRank(grade){
  const n = Number(grade);
  return Number.isFinite(n) ? n : -1;
}
function rowsForCompany(facts, company){
  return (facts.prices || []).filter(p => {
    if (!p || p.company !== company) return false;
    const market = pos(p.market);
    if (!market) return false;
    try { return !!money(market, p.currency || "USD"); }
    catch (e) { return !!money(market, "USD"); }
  });
}
function pickGrade(rows, grade){
  return rows.find(p => String(p.grade) === String(grade)) || null;
}
function highestGrade(rows){
  if (!rows.length) return null;
  return rows.slice().sort((a, b) => gradeRank(b.grade) - gradeRank(a.grade) || String(a.grade).localeCompare(String(b.grade)))[0];
}
function gradeSlot(facts, row){
  if (!row) return null;
  const market = pos(row.market);
  if (!market) return null;
  let text = null;
  try { text = money(market, row.currency || "USD"); }
  catch (e) { text = money(market, "USD"); }
  if (!text) return null;
  const popReport = (facts.pops || []).find(p => p.company === row.company);
  const pop = popReport && (popReport.grades || []).find(g => String(g.grade) === String(row.grade));
  const count = pop && typeof pop.count === "number" && Number.isFinite(pop.count) && pop.count >= 0 ? pop.count : null;
  return { company:row.company, grade:String(row.grade), text, count, market, currency:row.currency || "USD" };
}
function headlineGrades(facts){
  const out = [];
  const push = row => {
    const slot = gradeSlot(facts, row);
    if (!slot) return;
    if (out.some(s => s.company === slot.company && s.grade === slot.grade)) return;
    out.push(slot);
  };
  const psa = rowsForCompany(facts, "PSA");
  const psa10 = pickGrade(psa, "10");
  const psa9 = pickGrade(psa, "9");
  if (psa10) push(psa10);
  if (psa9) push(psa9);
  if (!psa10 && !psa9) push(highestGrade(psa));
  ["BGS", "CGC"].forEach(company => {
    const rows = rowsForCompany(facts, company);
    push(pickGrade(rows, "10") || pickGrade(rows, "9.5") || pickGrade(rows, "9") || highestGrade(rows));
  });
  return out;
}
// Graded ladder and the worth-grading guess read the committed Scrydex cache
// only. A graded row is {variant, company, grade, market, low, mid, high,
// currency}. History rows are raw near-mint {d, v, m} — no graded series —
// so the top-grade trend stays hidden unless a row actually carries a company
// and a grade. Nothing here calls Scrydex.
const GRADING_KEY = "bh.grading.v1";
const GRADING_DEFAULT = 25;
const LADDER_PLAN = [["PSA", "10"], ["PSA", "9"], ["BGS", "10"], ["BGS", "9.5"], ["CGC", "10"], ["CGC", "9.5"], ["BGS", "9"], ["CGC", "9"]];
const LADDER_CAP = 6;
const LADDER_COMPANIES = ["PSA", "BGS", "CGC"];
function companyRank(company){
  const i = LADDER_COMPANIES.indexOf(company);
  return i === -1 ? 50 : i;
}
function cleanMoneyText(text){
  if (!text || /NaN|undefined/.test(text)) return "";
  if (/^[^0-9]*0(?:\.00)?$/.test(String(text).trim())) return "";
  return text;
}
function ladderSlots(facts){
  const out = [];
  const push = row => {
    if (out.length >= LADDER_CAP) return;
    const slot = gradeSlot(facts, row);
    if (!slot || slot.currency !== "USD" || !(slot.market > 0) || !cleanMoneyText(slot.text)) return;
    if (out.some(s => s.company === slot.company && s.grade === slot.grade)) return;
    out.push(slot);
  };
  LADDER_PLAN.forEach(([company, grade]) => push(pickGrade(rowsForCompany(facts, company), grade)));
  LADDER_COMPANIES.forEach(company => {
    if (out.some(s => s.company === company)) return;
    push(highestGrade(rowsForCompany(facts, company)));
  });
  const bare = !out.length;
  const extras = [...new Set((facts.prices || []).map(p => p && p.company).filter(c => c && !out.some(s => s.company === c)))];
  extras.sort((a, b) => companyRank(a) - companyRank(b) || String(a).localeCompare(String(b)));
  extras.forEach(company => {
    const top = highestGrade(rowsForCompany(facts, company));
    if (bare || (top && gradeRank(top.grade) >= 9)) push(top);
  });
  out.sort((a, b) => companyRank(a.company) - companyRank(b.company) || gradeRank(b.grade) - gradeRank(a.grade) || String(a.grade).localeCompare(String(b.grade)));
  return out;
}
function topLadderSlot(slots){
  let best = null;
  (slots || []).forEach(slot => {
    if (!best) { best = slot; return; }
    const diff = gradeRank(slot.grade) - gradeRank(best.grade);
    if (diff > 0 || (diff === 0 && companyRank(slot.company) < companyRank(best.company))) best = slot;
  });
  return best;
}
function gradedTrendPoints(card, slot){
  const rec = scryRecord(card);
  const variant = selectedVariant(card);
  if (!rec || rec.missing || !variant || !slot) return [];
  const names = [...new Set((rec.history || []).map(row => row && row.v).filter(Boolean))];
  const name = chosenVariant(names, variant.key);
  if (!name) return [];
  return (rec.history || []).filter(row => {
    if (!row || row.v !== name || !pos(row.m)) return false;
    if (row.company == null || row.grade == null || row.type === "raw") return false;
    return String(row.company) === String(slot.company) && String(row.grade) === String(slot.grade);
  }).map(row => ({ t:parseDay(row.d), label:String(row.d).slice(0, 10), value:pos(row.m) })).filter(p => p.t && p.value).sort((a, b) => a.t - b.t);
}
function gradedTrendMarkup(card, slot){
  const points = gradedTrendPoints(card, slot);
  if (points.length < 2 || !slot) return "";
  const first = cleanMoneyText(priceText(points[0].value, "USD"));
  const last = cleanMoneyText(priceText(points[points.length - 1].value, "USD"));
  if (!first || !last || first === "—" || last === "—") return "";
  const aria = slot.company + " " + slot.grade + " trend, from " + first + " to " + last;
  const svg = chartSvg(points, null, "USD", aria, lineStroke(windowMove(points, 30, 20, 50)), { w:320, h:92, padL:48, padR:8, padT:14, padB:20, interactive:false });
  if (!svg) return "";
  return `<div class="grade-trend"><p class="fine">${esc(slot.company + " " + slot.grade)} over the cached days</p>${svg}</div>`;
}
function rungMarkup(slot, fresh){
  const price = cleanMoneyText(slot && slot.text);
  if (!price) return "";
  const meta = [];
  if (slot.count != null) meta.push("Pop " + groupNum(slot.count));
  if (fresh) meta.push(fresh);
  const metaHtml = meta.length ? `<span class="rung-meta">${esc(meta.join(" · "))}</span>` : "";
  return `<li class="grade-rung"><span class="rung-name">${esc(slot.company + " " + slot.grade)}</span><b class="rung-price">${esc(price)}</b>${metaHtml}</li>`;
}
function readGradingCost(){
  try {
    const raw = JSON.parse(localStorage.getItem(GRADING_KEY) || "null");
    const cost = raw && typeof raw === "object" && !Array.isArray(raw) ? Number(raw.cost) : null;
    if (cost != null && Number.isFinite(cost) && cost >= 0 && cost <= 5000) return Math.round(cost * 100) / 100;
  } catch (e) {}
  return GRADING_DEFAULT;
}
function saveGradingCost(cost){
  try { localStorage.setItem(GRADING_KEY, JSON.stringify({ cost:Math.round(cost * 100) / 100 })); } catch (e) {}
}
function formatCostInput(cost){
  const rounded = Math.round(Number(cost) * 100) / 100;
  return Number.isFinite(rounded) ? String(rounded) : String(GRADING_DEFAULT);
}
function parseGradingCost(value){
  const text = String(value == null ? "" : value).trim();
  if (!text || text === "." || /nan|infinity|undefined/i.test(text)) return { ok:false };
  const normalized = text.startsWith(".") ? "0" + text : text;
  if (!/^\d+(\.\d+)?$/.test(normalized)) return { ok:false };
  const cost = Math.round(Number(normalized) * 100) / 100;
  if (!Number.isFinite(cost) || cost < 0 || cost > 5000) return { ok:false };
  return { ok:true, cost };
}
function gradingRawAmount(card, variant){
  if (settings.currency !== "EUR") {
    const shown = printingMoney(card, variant);
    if (shown && shown.currency === "USD" && pos(shown.amount)) return shown.amount;
    return null;
  }
  const v = variant || selectedVariant(card);
  if (v && pos(v.market)) return v.market;
  return pos(card && card.price);
}
function gradeWord(grade){
  const n = Number(grade);
  if (!Number.isFinite(n)) return String(grade || "").trim();
  return String(Math.round(n * 10) / 10).replace(/\.0$/, "");
}
function spreadSentence(name, spread){
  if (!name || typeof spread !== "number" || !Number.isFinite(spread)) return "";
  const text = cleanMoneyText(money(Math.abs(spread), "USD"));
  const line = !text
    ? name + " is about even with raw after fees"
    : spread > 0
      ? name + " is +" + text + " over raw after fees"
      : name + " is " + text + " under raw after fees";
  return /NaN|undefined/.test(line) ? "" : line;
}
function verdictFor(rows){
  const usable = (rows || []).filter(row => row && typeof row.spread === "number" && Number.isFinite(row.spread));
  const pays = usable.filter(row => row.spread >= 0.01);
  if (!pays.length) return { label:"Keep raw", tone:"keep" };
  let top = -Infinity;
  usable.forEach(row => { const rank = gradeRank(row.grade); if (rank > top) top = rank; });
  const lower = usable.some(row => gradeRank(row.grade) < top - 0.001);
  const lowerPays = pays.some(row => gradeRank(row.grade) < top - 0.001);
  const onlyTop = pays.every(row => Math.abs(gradeRank(row.grade) - top) < 0.001);
  if (lower && !lowerPays && onlyTop) return { label:"Only a " + gradeWord(top) + " pays", tone:"only" };
  return { label:"Grade-worthy", tone:"worth-go" };
}
function worthBody(slots, raw, cost){
  if (!(raw > 0) || !Number.isFinite(raw)) {
    return { lines:"", verdict:`<p class="quiet">No raw price for this printing, so the spread stays blank.</p>` };
  }
  if (cost == null || !Number.isFinite(cost)) {
    return { lines:"", verdict:`<p class="quiet">Enter a grading cost up to $5,000.</p>` };
  }
  const rows = (slots || []).map(slot => ({
    name:slot.company + " " + slot.grade,
    grade:slot.grade,
    spread:slot.market - raw - cost
  })).filter(row => Number.isFinite(row.spread));
  const lines = rows.map(row => {
    const sentence = spreadSentence(row.name, row.spread);
    return sentence ? `<li>${esc(sentence)}</li>` : "";
  }).join("");
  const verdict = verdictFor(rows);
  const chip = verdict && verdict.label ? `<span class="verdict-chip ${esc(verdict.tone)}">${esc(verdict.label)}</span>` : "";
  return { lines, verdict:chip };
}
function worthSection(worth){
  const cost = readGradingCost();
  const body = worthBody(worth.slots, worth.raw, cost);
  const rawText = worth.raw > 0 ? cleanMoneyText(money(worth.raw, "USD")) : "";
  const basis = rawText ? `<p class="fine">Subtracts this printing's raw price, ${esc(rawText)}, then the fee.</p>` : "";
  const euro = settings.currency === "EUR" ? `<p class="fine">The headline is the Cardmarket average. This panel stays in US dollars, same as the cached graded sales.</p>` : "";
  return `<section class="price-block worth" aria-label="Worth grading"><p class="eyebrow">Worth grading?</p><div class="worth-field"><label for="gradeCost">Grading cost (USD)</label><input id="gradeCost" type="number" inputmode="decimal" min="0" max="5000" step="0.01" value="${esc(formatCostInput(cost))}" aria-describedby="gradeCostHint" autocomplete="off"></div><p class="fine" id="gradeCostHint">Starts at $25, a stand-in for one low-tier grading fee. Shipping is extra, and the grade is never guaranteed. Change it. This is an estimate, not a quote.</p>${basis}${euro}<ul class="worth-spreads" id="worthSpreads" aria-label="Spread after the grading cost">${body.lines}</ul><div id="worthLive" class="worth-live" aria-live="polite" aria-atomic="true">${body.verdict}</div><p class="fine worth-disclaimer">Estimate, not advice.</p></section>`;
}
function buildGraded(card, facts, queued){
  const head = `<section class="price-block" aria-label="Raw versus graded"><p class="eyebrow">Raw vs graded</p>`;
  if (!scrydex.ready) return { html:head + `<p class="fine">Checking graded prices…</p></section>`, worth:null };
  const slots = ladderSlots(facts);
  if (!slots.length) {
    return { html:head + `<p class="quiet">No graded sales cached yet</p>${queued ? `<p class="fine">Queued for the next price batch.</p>` : ""}</section>`, worth:null };
  }
  const cells = slots.map(slot => rungMarkup(slot, priceUpdatedLabel(card))).join("");
  if (!cells) {
    return { html:head + `<p class="quiet">No graded sales cached yet</p></section>`, worth:null };
  }
  const trend = gradedTrendMarkup(card, topLadderSlot(slots));
  const variant = selectedVariant(card);
  const worth = { slots, raw:gradingRawAmount(card, variant) };
  return { html:head + `<ul class="grade-ladder">${cells}</ul>${trend}</section>` + worthSection(worth), worth };
}
function bindWorth(story){
  const input = profileEl.querySelector("#gradeCost");
  if (!input || !story || !story.worth) return;
  const paint = () => {
    const parsed = parseGradingCost(input.value);
    if (parsed.ok) saveGradingCost(parsed.cost);
    const body = worthBody(story.worth.slots, story.worth.raw, parsed.ok ? parsed.cost : null);
    const spreads = document.getElementById("worthSpreads");
    const live = document.getElementById("worthLive");
    if (spreads) spreads.innerHTML = body.lines;
    if (live) live.innerHTML = body.verdict;
  };
  input.addEventListener("input", paint);
  input.addEventListener("change", paint);
  input.addEventListener("wheel", event => { if (document.activeElement === input) event.preventDefault(); }, { passive:false });
}
function loadPriceHistory(){
  const script = window.BinderPriceHistory ? Promise.resolve() : loadScript("js/price-history.js");
  return script.then(() => fetch("data/price-history.json", { cache:"no-cache", priority:"low" })).then(res => {
    if (!res || !res.ok) return null;
    return res.json();
  }).then(file => {
    priceHistoryFile = file && file.cards ? file : null;
    priceHistoryReady = true;
    refreshHistorySlot();
    refreshWatchSurfaces();
    return priceHistoryFile;
  }).catch(() => {
    priceHistoryReady = true;
    priceHistoryFile = null;
    refreshHistorySlot();
    refreshWatchSurfaces();
    return null;
  });
}
function ensurePriceHistory(){
  if (historyGate) return historyGate;
  historyGate = new Promise(resolve => {
    const go = () => resolve(loadPriceHistory());
    const img = deck && deck.querySelector(".card img");
    if (!profilePinned && img && !img.complete) {
      img.addEventListener("load", go, { once:true });
      img.addEventListener("error", go, { once:true });
      return;
    }
    go();
  });
  return historyGate;
}
function cardForHistory(id){
  if (!id) return null;
  if (profileCard && profileCard.id === id) return cardCache.get(id) || profileCard;
  const top = typeof currentTop === "function" ? currentTop() : null;
  if (top && top.id === id) return top;
  return cardCache.get(id) || null;
}
function historyVariantName(card, entry){
  const names = entry && typeof entry === "object" ? Object.keys(entry) : [];
  if (!names.length || !card) return "";
  const variant = selectedVariant(card);
  if (variant) {
    const name = chosenVariant(names, variant.key);
    return name && entry[name] ? name : "";
  }
  if (names.length === 1) return names[0];
  return "";
}
function historyModel(card){
  const moves = { "7d":null, "30d":null, "90d":null };
  const blank = { status:"none", tracking:false, drawn:[], points:[], moves, active:"", low:null, high:null, since:0, summary:"" };
  if (!card) return blank;
  if (!priceHistoryReady || !window.BinderPriceHistory) return Object.assign({}, blank, { status:"pending" });
  if (!priceHistoryFile) return Object.assign({}, blank, { status:"error" });
  const entry = Object.prototype.hasOwnProperty.call(priceHistoryFile.cards, card.id) ? priceHistoryFile.cards[card.id] : null;
  const name = historyVariantName(card, entry);
  const packed = entry && name ? entry[name] : null;
  const points = packed ? BinderPriceHistory.unpack(packed) : [];
  return BinderPriceHistory.present(points, {
    picked:historyPicked,
    range:chartRange,
    money:n => money(n, "USD") || ""
  });
}
function chipFace(id, move){
  if (!move) return id;
  if (move.dir === "flat") return id + " – 0%";
  const arrow = move.dir === "down" ? "↓" : "↑";
  return id + " " + arrow + " " + move.shown.toFixed(1) + "%";
}
function chipLabel(id, move){
  const days = id === "90d" ? "90 day" : id === "30d" ? "30 day" : "7 day";
  if (!move) return days + " change unavailable";
  if (move.dir === "flat") return days + " change, unchanged";
  const word = move.dir === "down" ? "down" : "up";
  return days + " change, " + word + " " + move.shown.toFixed(1) + " percent";
}
function historyChips(model){
  const buttons = ["7d", "30d", "90d"].map(id => {
    const move = model.moves ? model.moves[id] : null;
    const tone = move ? "move " + move.dir : "";
    const pressed = model.active === id;
    const face = chipFace(id, move);
    const spoken = chipLabel(id, move);
    return `<button type="button" class="${tone}" data-range="${id}" aria-pressed="${pressed ? "true" : "false"}" aria-label="${esc(face + ". " + spoken)}">${esc(face)}</button>`;
  }).join("");
  return `<div class="rangebar"><div class="ranges history-chips" role="group" aria-label="7 day, 30 day, and 90 day change">${buttons}</div></div>`;
}
function sparkStroke(model){
  const move = model.active && model.moves ? model.moves[model.active] : null;
  if (!move || move.dir === "flat") return "#146f96";
  return move.dir === "down" ? "#8d4a4a" : "#5d6b45";
}
function sparkSvg(points, label, stroke){
  if (!points || points.length < 2) return "";
  if (!points.every(p => p && typeof p.value === "number" && p.value >= 0.01 && p.t > 0 && Number.isFinite(p.value))) return "";
  const vals = points.map(p => p.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0.01 || max < 0.01) return "";
  const realMin = min, realMax = max;
  if (max === min) { min = min * 0.92; max = max * 1.08; }
  if (!(max > min)) return "";
  const w = 360, h = 96, padL = 52, padR = 10, padT = 16, padB = 22;
  const t0 = points[0].t, t1 = points[points.length - 1].t;
  if (!(t1 > t0)) return "";
  const xOf = t => padL + (t - t0) / (t1 - t0) * (w - padL - padR);
  const yOf = v => padT + (1 - (v - min) / (max - min)) * (h - padT - padB);
  const baseY = (h - padB).toFixed(1);
  let d = "";
  let guides = "";
  const fills = [];
  let run = [];
  const flush = () => {
    if (run.length < 2) { run = []; return; }
    const top = run.map((p, i) => (i ? "L" : "M") + p.x + "," + p.y).join("");
    const last = run[run.length - 1], first = run[0];
    fills.push(top + "L" + last.x + "," + baseY + "L" + first.x + "," + baseY + "Z");
    run = [];
  };
  points.forEach((p, i) => {
    const x = xOf(p.t).toFixed(1);
    const y = yOf(p.value).toFixed(1);
    if (!Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return;
    if (i === 0 || p.bridge === "gap") {
      flush();
      if (i > 0 && p.bridge === "gap") {
        const prev = points[i - 1];
        const x0 = xOf(prev.t).toFixed(1);
        const y0 = yOf(prev.value).toFixed(1);
        guides += `<line x1="${x0}" y1="${y0}" x2="${x}" y2="${y}" stroke="#8a9184" stroke-width="1.5" stroke-dasharray="3 4"/>`;
      }
      d += "M" + x + "," + y;
      run.push({ x, y });
      return;
    }
    const prev = points[i - 1];
    const yPrev = yOf(prev.value).toFixed(1);
    d += "H" + x + "V" + y;
    run.push({ x, y:yPrev });
    if (y !== yPrev) run.push({ x, y });
  });
  flush();
  if (!d || d.indexOf("NaN") !== -1) return "";
  const line = stroke || "#146f96";
  const fill = fills.length ? `<path d="${fills.join("")}" fill="#E4E7DA" stroke="none"/>` : "";
  const dots = points.filter((p, i) => points.length <= 8 || i === points.length - 1 || p.bridge === "gap" || (points[i + 1] && points[i + 1].bridge === "gap"));
  const circles = dots.map(p => {
    const cx = xOf(p.t).toFixed(1), cy = yOf(p.value).toFixed(1);
    if (cx === "NaN" || cy === "NaN") return "";
    return `<circle cx="${cx}" cy="${cy}" r="${p === points[points.length - 1] ? "4" : "3"}" fill="${line}"/>`;
  }).join("");
  const hi = compactMoney(realMax, "USD");
  const lo = realMin === realMax ? "" : compactMoney(realMin, "USD");
  const leftLabel = window.BinderPriceHistory ? BinderPriceHistory.shortDate(t0) : "";
  const rightLabel = window.BinderPriceHistory ? BinderPriceHistory.shortDate(t1) : "";
  const axis = `${leftLabel ? `<text x="${padL}" y="${h - 6}" text-anchor="start" fill="#404241" font-size="11">${esc(leftLabel)}</text>` : ""}${rightLabel ? `<text x="${w - padR}" y="${h - 6}" text-anchor="end" fill="#404241" font-size="11">${esc(rightLabel)}</text>` : ""}`;
  const aria = label || "Price history";
  return `<svg class="chart sparkline" tabindex="0" role="img" aria-label="${esc(aria)}" viewBox="0 0 ${w} ${h}" data-t0="${t0}" data-t1="${t1}" data-pad-l="${padL}" data-pad-r="${padR}" data-w="${w}"><line x1="${padL}" x2="${w - padR}" y1="${baseY}" y2="${baseY}" stroke="#C4C8BE" stroke-width="1.5"/>${fill}${guides}<path d="${d}" fill="none" stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${circles}${hi ? `<text x="4" y="13" fill="#404241" font-size="11">${esc(hi)}</text>` : ""}${lo ? `<text x="4" y="${h - padB}" fill="#404241" font-size="11">${esc(lo)}</text>` : ""}${axis}</svg>`;
}
function historyMarkup(card, model){
  const scrubId = model.scrubId || "scrub";
  const euro = settings.currency === "EUR" ? `<p class="fine">This chart stays in US dollars.</p>` : "";
  if (!model || model.status === "pending") {
    return `<section class="price-block history" aria-busy="true" aria-label="Price history"><p class="eyebrow">Price history</p><p class="quiet" role="status">Checking saved prices…</p></section>`;
  }
  if (model.status === "error") {
    return `<section class="price-block history" aria-label="Price history"><p class="eyebrow">Price history</p><p class="quiet">Saved prices didn't load.</p></section>`;
  }
  const chips = historyChips(model);
  if (model.status === "none" || !model.drawn.length) {
    return `<section class="price-block history" aria-label="Price history"><p class="eyebrow">Price history</p>${chips}<p class="history-note">No saved prices for this printing yet.</p>${euro}</section>`;
  }
  const since = model.since && window.BinderPriceHistory ? BinderPriceHistory.pretty(model.since) : "";
  const tracking = model.tracking && since && model.drawn.length >= 2 ? `<p class="history-note">Tracking since ${esc(since)}</p>` : "";
  const low = model.low ? money(model.low, "USD") : "";
  const high = model.high ? money(model.high, "USD") : "";
  let range = "";
  if (low && high && model.drawn.length >= 2) {
    range = low === high ? `<p class="history-range">Flat at ${esc(low)}</p>` : `<p class="history-range">Low ${esc(low)} · High ${esc(high)}</p>`;
  }
  const summary = model.summary || (since ? "Tracking since " + since : "Price history");
  const first = model.drawn[0];
  const last = model.drawn[model.drawn.length - 1];
  const spanText = first && last && window.BinderPriceHistory
    ? BinderPriceHistory.shortDate(first.t) + " – " + BinderPriceHistory.shortDate(last.t)
    : "";
  let figure = "";
  if (model.drawn.length >= 2) {
    const svg = sparkSvg(model.drawn, summary, sparkStroke(model));
    if (svg) {
      figure = `<div class="chart-wrap history-chart">${svg}<p class="sr-only">${esc(summary)}. Focus the chart and use the arrow keys for one day.</p><p class="scrub" id="${scrubId}" aria-live="polite">${esc(spanText || summary)}</p></div>`;
    }
  }
  if (!figure && since) {
    const price = model.drawn[0] ? money(model.drawn[0].value, "USD") : "";
    const line = price ? "Tracking since " + since + " · " + price : "Tracking since " + since;
    figure = `<div class="chart-wrap history-chart tracking-only"><p class="history-callout">${esc(line)}</p><p class="scrub" id="${scrubId}" aria-live="polite">${esc(summary || line)}</p></div>`;
  }
  return `<section class="price-block history" aria-label="Price history"><p class="eyebrow">Price history</p>${chips}${tracking}${range}${figure}${euro}</section>`;
}
function bindHistory(slot){
  if (!slot) return;
  const cardId = slot.getAttribute("data-card");
  const card = cardForHistory(cardId);
  const model = card ? historyModel(card) : { drawn:[] };
  slot.querySelectorAll("[data-range]").forEach(btn => btn.onclick = () => {
    historyPicked = true;
    chartRange = btn.dataset.range;
    const againCard = cardForHistory(cardId) || card;
    if (profilePinned && againCard) renderProfile(cardCache.get(cardId) || againCard);
    else if (againCard) { summaryId = ""; renderSummary(againCard); summaryId = cardId; }
    const again = profileEl.querySelector('[data-range="' + chartRange + '"]');
    if (again) again.focus();
  });
  const svg = slot.querySelector(".chart");
  const scrub = slot.querySelector(".scrub");
  if (svg) bindChart(svg, model.drawn, "USD", scrub);
}
function refreshHistorySlot(){
  ["historySlot", "summaryHistory"].forEach(id => {
    const slot = document.getElementById(id);
    if (!slot) return;
    const cardId = slot.getAttribute("data-card");
    const card = cardForHistory(cardId);
    if (!card) return;
    const focusRange = document.activeElement && slot.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.range : "";
    const model = historyModel(card);
    model.scrubId = id === "summaryHistory" ? "summaryScrub" : "scrub";
    slot.innerHTML = historyMarkup(card, model);
    bindHistory(slot);
    if (focusRange) {
      const again = slot.querySelector('[data-range="' + focusRange + '"]');
      if (again) again.focus();
    }
  });
}
function historyBlock(card, slotId, scrubId){
  const model = historyModel(card);
  model.scrubId = scrubId;
  const drawn = model.drawn && model.drawn.length >= 2 ? model.drawn : [];
  return {
    html:`<div id="${slotId}" data-card="${esc(card.id)}">${historyMarkup(card, model)}</div>`,
    series:{ points:drawn, currency:"USD", note:model.summary || "" },
    drawn
  };
}
function priceStory(card, opts){
  const queued = !!(opts && opts.queued);
  const summary = !!(opts && opts.summary);
  const variant = selectedVariant(card);
  const shown = printingMoney(card, variant);
  const facts = gradeFacts(card);
  const graded = buildGraded(card, facts, queued);
  const banner = scanBanner(card);
  const scrubId = summary ? "summaryScrub" : "scrub";
  const slotId = summary ? "summaryHistory" : "historySlot";
  const history = historyBlock(card, slotId, scrubId);
  const thumbId = opts && opts.thumbId;
  const thumb = thumbId ? `<button class="thumb" id="${thumbId}" type="button" aria-label="Look at ${esc(card.name || "this card")} up close"></button>` : "";
  const html = `<section class="price-hero" aria-label="Raw ungraded market price"><div class="phead hero-row">${marketBlock(card, variant, shown)}${thumb}</div></section>${banner ? `<p class="note">${esc(banner)}</p>` : ""}${history.html}${graded.html}`;
  return { html, series:history.series, windowed:history.drawn, scrubId, variant, worth:graded.worth };
}
function chartIndex(svgEl, points, clientX){
  const rect = svgEl.getBoundingClientRect();
  if (!(rect.width > 0) || !points || points.length < 2) return 0;
  const ratio = (clientX - rect.left) / rect.width;
  const t0 = Number(svgEl.dataset.t0);
  const t1 = Number(svgEl.dataset.t1);
  const padL = Number(svgEl.dataset.padL);
  const padR = Number(svgEl.dataset.padR);
  const width = Number(svgEl.dataset.w);
  if (!(t1 > t0) || !(width > 0)) return Math.round(Math.max(0, Math.min(1, ratio)) * (points.length - 1));
  const plotL = padL / width;
  const plotR = (width - padR) / width;
  let local = (ratio - plotL) / ((plotR - plotL) || 1);
  if (!Number.isFinite(local)) local = 0;
  local = Math.max(0, Math.min(1, local));
  const t = t0 + local * (t1 - t0);
  let best = 0;
  let dist = Infinity;
  for (let i = 0; i < points.length; i++) {
    const gap = Math.abs(points[i].t - t);
    if (gap < dist) { dist = gap; best = i; }
  }
  return best;
}
function bindChart(svgEl, points, currency, scrub){
  if (!svgEl || !points || points.length < 2) return;
  const show = index => {
    if (!scrub) return;
    const i = Math.max(0, Math.min(points.length - 1, index));
    const point = points[i];
    if (!point || !(point.value > 0)) return;
    const text = priceText(point.value, currency);
    if (!text || text === "—") return;
    const when = window.BinderPriceHistory && point.t ? BinderPriceHistory.pretty(point.t) : (point.label || "");
    if (!when) return;
    scrub.textContent = when + " · " + text;
    svgEl.dataset.index = String(i);
  };
  svgEl.addEventListener("pointermove", e => {
    show(chartIndex(svgEl, points, e.clientX));
  });
  svgEl.addEventListener("keydown", e => {
    const current = Number(svgEl.dataset.index || points.length - 1);
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "ArrowRight") show((Number.isFinite(current) ? current : points.length - 1) + 1);
    if (e.key === "ArrowLeft") show((Number.isFinite(current) ? current : points.length - 1) - 1);
    if (e.key === "Home") show(0);
    if (e.key === "End") show(points.length - 1);
  });
}
function bindPriceStory(story, rerender){
  const slot = document.getElementById(story.scrubId === "summaryScrub" ? "summaryHistory" : "historySlot");
  if (slot) bindHistory(slot);
  const ranges = profileEl.querySelector(".ranges");
  if (ranges) {
    const fade = () => {
      const wrap = ranges.parentElement;
      if (!wrap) return;
      wrap.classList.toggle("more", ranges.scrollWidth > ranges.clientWidth + 2 && ranges.scrollLeft + ranges.clientWidth < ranges.scrollWidth - 2);
    };
    ranges.addEventListener("scroll", fade, { passive:true });
    requestAnimationFrame(fade);
  }
  bindWorth(story);
}
function coreFacts(card){
  return [
    fact("Set", card.set),
    fact("Number", card.number),
    fact("Rarity", card.rarity),
    artistFact(card)
  ].join("");
}
function variantToggle(card, variant){
  const variants = (card.variants || []).filter(v => pos(v.market));
  const shown = variants.slice();
  if (variant && pos(variant.market) && !shown.some(v => v.key === variant.key)) shown.unshift(variant);
  if (shown.length < 2) return "";
  return `<div class="vtoggle" role="group" aria-label="Printings">${shown.map(v => `<button type="button" data-variant="${esc(v.key)}" aria-pressed="${variant && variant.key === v.key ? "true" : "false"}">${esc(v.label)}</button>`).join("")}</div>`;
}
function focusVariant(key){
  const again = [...profileEl.querySelectorAll("[data-variant]")].find(btn => btn.dataset.variant === key);
  if (again) again.focus();
}
function gradeFacts(card){
  const rec = scryRecord(card);
  const variant = selectedVariant(card);
  if (!rec || rec.missing || !variant) return { prices:[], pops:[] };
  const names = [...new Set((rec.graded || []).map(p => p.variant).concat((rec.pop || []).map(p => p.variant)).filter(Boolean))];
  const name = chosenVariant(names, variant.key);
  return {
    name,
    prices: name ? (rec.graded || []).filter(p => p.variant === name) : [],
    pops: name ? (rec.pop || []).filter(p => p.variant === name) : []
  };
}
function chartSvg(points, guide, currency, label, stroke, box){
  if (!points || points.length < 2) return "";
  const vals = points.map(p => p.value);
  if (!vals.every(v => typeof v === "number" && Number.isFinite(v) && v > 0)) return "";
  let min = Math.min(...vals), max = Math.max(...vals);
  if (guide && typeof guide.value === "number" && Number.isFinite(guide.value) && guide.value > 0) {
    min = Math.min(min, guide.value);
    max = Math.max(max, guide.value);
  }
  if (!(max > 0) || !Number.isFinite(min) || !Number.isFinite(max)) return "";
  if (min === max) { min *= 0.9; max *= 1.1; }
  if (!(max > min)) return "";
  const w = box && box.w || 360, h = box && box.h || 124, padL = box && box.padL || 56, padR = box && box.padR || 10, padT = box && box.padT || 16, padB = box && box.padB || 24;
  const interactive = !box || box.interactive !== false;
  const xOf = i => padL + i * (w - padL - padR) / (points.length - 1);
  const yOf = v => padT + (1 - (v - min) / (max - min)) * (h - padT - padB);
  const d = points.map((p, i) => `${i ? "L" : "M"}${xOf(i).toFixed(1)},${yOf(p.value).toFixed(1)}`).join(" ");
  const ticks = [0, Math.round((points.length - 1) / 2), points.length - 1];
  const axis = [...new Set(ticks)].map(i => {
    const anchor = i === 0 ? "start" : i === points.length - 1 ? "end" : "middle";
    const raw = points[i].label || "";
    const text = /^\d{4}/.test(raw) ? raw.slice(5).replace("-", "/") : raw.replace(" average", "").replace("-day avg", "d");
    return `<text x="${i === 0 ? padL : i === points.length - 1 ? w - padR : xOf(i)}" y="${h - 6}" text-anchor="${anchor}" fill="#404241" font-size="11">${esc(text)}</text>`;
  }).join("");
  const guideLine = guide && guide.value > 0 ? `<line x1="${padL}" x2="${w - padR}" y1="${yOf(guide.value).toFixed(1)}" y2="${yOf(guide.value).toFixed(1)}" stroke="#737863" stroke-dasharray="5 4" stroke-width="2"/>` : "";
  const moneyCur = currency || "USD";
  const hi = compactMoney(max, moneyCur);
  const lo = compactMoney(min, moneyCur);
  const line = stroke || "#146f96";
  const lastX = xOf(points.length - 1).toFixed(1);
  const lastY = yOf(points[points.length - 1].value).toFixed(1);
  const aria = label || "Price history";
  const cls = interactive ? "chart" : "grade-chart";
  const tab = interactive ? " tabindex=\"0\"" : "";
  return `<svg class="${cls}"${tab} viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(aria)}"><path d="${d}" fill="none" stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${lastX}" cy="${lastY}" r="4" fill="${line}"/>${guideLine}${hi ? `<text x="4" y="14" fill="#404241" font-size="11">${esc(hi)}</text>` : ""}${lo ? `<text x="4" y="${h - padB}" fill="#404241" font-size="11">${esc(lo)}</text>` : ""}${axis}</svg>`;
}
function currentTop(){
  const top = [...deck.querySelectorAll(".card")].reverse().find(el => el.card && !el.classList.contains("leaving"));
  return top ? top.card : null;
}
function paintDeckSummary(card){
  if (!wide()) return;
  const id = card && card.id ? card.id : "";
  const changed = deckTopSeen && id !== deckTopId;
  deckTopId = id;
  deckTopSeen = true;
  if (tab !== "hunt") return;
  if (profilePinned) {
    if (!pinnedTopId) {
      if (id) pinnedTopId = id;
      return;
    }
    if (id === pinnedTopId || !changed) return;
    profilePinned = false;
    profileCard = null;
    pinnedTopId = "";
    summaryId = "";
  }
  if (id && id === summaryId && profileEl.querySelector("[data-summary='1']")) return;
  if (!id && summaryId === "" && profileEl.querySelector("[data-summary-empty]")) return;
  summaryId = id;
  sideKey = "";
  if (!card) paintSummaryEmpty();
  else renderSummary(card);
}
function paintSummaryEmpty(){
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  profileEl.innerHTML = `<div class="profile-scroll" data-summary-empty="1"><h2 class="sr-only" id="profileTitle">On the table</h2><p class="eyebrow">On the table</p><p class="empty-state">The next card's price lands here. ${toad()}</p></div>`;
}
function renderSummary(card){
  profileEl.hidden = false;
  shell.classList.remove("no-profile");
  markProfile(false);
  const story = priceStory(card, { summary:true });
  const gemLine = card.gemHint ? `<p class="gem-note"><b>Why it's a gem.</b> ${esc(card.gemWhy || card.gemHint)}</p>` : "";
  profileEl.innerHTML = `<div class="profile-scroll profile-summary" data-summary="1">
    <p class="eyebrow">On the table</p>
    ${gemLine}
    ${story.html}
    <div class="profile-rest">
      <div class="phead">
        <div class="thumb" id="summaryThumb"></div>
        <div class="phead-copy">${nameHeading(card)}</div>
      </div>
      <div class="facts">${coreFacts(card)}</div>
      ${variantToggle(card, story.variant)}
      <div class="summary-actions">
        <button class="chip" id="openFullProfile" type="button">Full profile</button>
        <p class="fine summary-note">Tap the card, or swipe it up, for links and the rest.</p>
      </div>
    </div>
  </div>`;
  const thumb = document.getElementById("summaryThumb");
  if (thumb) paintArt(thumb, card);
  profileEl.querySelectorAll("[data-variant]").forEach(btn => btn.onclick = () => {
    const key = btn.dataset.variant;
    variantChoice.set(card.id, key);
    summaryId = "";
    renderSummary(card);
    summaryId = card.id;
    paintCaption();
    refreshPocketPrice(card);
    focusVariant(key);
  });
  bindPriceStory(story, () => { summaryId = ""; renderSummary(card); summaryId = card.id; });
  ensurePriceHistory();
  bindProfileBrowse(card);
  const full = document.getElementById("openFullProfile");
  if (full) full.onclick = () => openProfile(card);
  if (story.series.pendingFx) ensureFx().then(rate => { if (rate && !profilePinned) { summaryId = ""; paintDeckSummary(currentTop()); } });
}
function openProfile(card){
  ensureLabelFont();
  const dialog = !wide();
  const already = dialog && profilePinned && profileEl && !profileEl.hidden;
  const opener = document.activeElement;
  if (dialog && !already && opener && opener !== document.body && !profileEl.contains(opener)) profileOpener = opener;
  if (card && card.id && (!card.variants || card.gemReady)) {
    const hint = card.gemHint || "";
    const why = card.gemWhy || "";
    const repaintGem = full => {
      if (!(profilePinned && profileCard && profileCard.id === card.id)) return;
      const closeWasFocused = !!(document.activeElement && document.activeElement.id === "closeProfile");
      if (full) {
        if (hint) { full.gemHint = hint; full.gemWhy = why; }
        renderProfile(full);
      } else renderProfile(card);
      if (closeWasFocused && !wide()) {
        const close = document.getElementById("closeProfile");
        if (close) close.focus();
      }
    };
    hydrate(card).then(repaintGem).catch(() => repaintGem(null));
  }
  profilePinned = true;
  ensurePriceHistory();
  syncReadingWide();
  pinnedTopId = (currentTop() && currentTop().id) || "";
  summaryId = "";
  profileCard = card;
  profileEl.hidden = false;
  shell.classList.toggle("no-profile", false);
  markProfile(!wide());
  renderProfile(card);
  noteDemand(card.id);
  queuePrice(card.id);
  profileEl.scrollTop = 0;
  const scroller = profileEl.querySelector(".profile-scroll");
  if (scroller) scroller.scrollTop = 0;
  const close = document.getElementById("closeProfile");
  if (close && dialog) close.focus();
  syncInert();
  syncActs();
}
function closeProfile(){
  const dialog = !wide();
  const back = profileOpener;
  profileOpener = null;
  profilePinned = false;
  profileCard = null;
  pinnedTopId = "";
  summaryId = "";
  sideKey = "";
  if (wide()) paintSide();
  else { profileEl.hidden = true; shell.classList.add("no-profile"); }
  syncInert();
  if (dialog) {
    if (back && back.isConnected && back !== document.body && typeof back.focus === "function") back.focus();
    else if (deck) deck.focus();
  }
  syncActs();
}
function paintEmptyProfile(){
  paintSummaryEmpty();
}
function syncProfilePane(){
  if (wide()) {
    if (profilePinned && profileCard) {
      profileEl.hidden = false;
      shell.classList.remove("no-profile");
      markProfile(false);
    } else {
      summaryId = "";
      sideKey = "";
      paintSide();
    }
  } else if (!(profilePinned && profileCard)) {
    profileEl.hidden = true;
    shell.classList.add("no-profile");
  } else {
    profileEl.hidden = false;
    shell.classList.remove("no-profile");
    markProfile(true);
  }
  syncInert();
}
function releaseForFake(card){
  const direct = card && card.releaseDate;
  if (direct && direct !== "—" && direct !== "…") return direct;
  const bag = card && card.setId && setLists ? setLists.get(card.setId) : null;
  if (bag && bag.release) return bag.release;
  return "";
}
function fakeContext(card, variant){
  const set = (meta.sets || []).find(s => s && s.id === (card && card.setId || ""));
  const official = set && set.cardCount ? Number(set.cardCount.official) : NaN;
  const printing = variant === undefined ? selectedVariant(card) : variant;
  const shown = printingMoney(card, printing);
  const priceLabel = shown ? (money(shown.amount, shown.currency) || "") : "";
  return {
    releaseDate: releaseForFake(card),
    setName: (card && card.set) || (set && set.name) || "",
    printedTotal: Number.isFinite(official) && official > 0 ? Math.round(official) : null,
    priceLabel: priceLabel,
    variantKey: printing && printing.key || ""
  };
}
function fakeOpenNow(){
  const btn = document.getElementById("fakeToggle");
  return !!(btn && btn.getAttribute("aria-expanded") === "true");
}
function fakeCheckHtml(card, variant, open){
  const model = BinderFakeCheck.checklist(card, fakeContext(card, variant));
  const state = BinderFakeCheck.read(localStorage);
  const items = model.items.map(item => {
    const on = BinderFakeCheck.isChecked(state, card.id, item.id);
    return `<li class="fake-row${item.flag ? " fake-flag" : ""}"><label class="fake-item"><input type="checkbox" data-fake="${esc(item.id)}"${on ? " checked" : ""}><span>${esc(item.text)}</span></label></li>`;
  }).join("");
  return `<section class="fake-check" aria-labelledby="fakeTitle"><button class="fake-toggle" id="fakeToggle" type="button" aria-expanded="${open ? "true" : "false"}" aria-controls="fakePanel"><span class="fake-title" id="fakeTitle">Spot a fake</span><span class="fake-chev" aria-hidden="true">${open ? "−" : "+"}</span></button><div class="fake-panel" id="fakePanel"${open ? "" : " hidden"}><ul class="fake-list">${items}</ul><p class="fine fake-note">${esc(model.disclaimer)}</p></div></section>`;
}
function bindFakeCheck(card){
  const btn = document.getElementById("fakeToggle");
  const panel = document.getElementById("fakePanel");
  if (btn && panel) btn.onclick = () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    panel.hidden = !open;
    const chev = btn.querySelector(".fake-chev");
    if (chev) chev.textContent = open ? "−" : "+";
    if (!open && panel.contains(document.activeElement)) btn.focus();
  };
  const host = document.getElementById("fakeSlot");
  if (!host) return;
  host.querySelectorAll("[data-fake]").forEach(input => {
    input.addEventListener("change", () => {
      if (!window.BinderFakeCheck) return;
      BinderFakeCheck.setChecked(localStorage, card.id, input.getAttribute("data-fake"), input.checked);
    });
  });
}
function mountFakeCheck(card, variant, forceOpen){
  const host = document.getElementById("fakeSlot");
  if (!host) return;
  if (!card || !card.id || card.digital || isDigital(card) || !window.BinderFakeCheck) {
    host.innerHTML = "";
    return;
  }
  const active = document.activeElement;
  let focusKind = "";
  let focusItem = "";
  if (active && host.contains(active)) {
    if (active.id === "fakeToggle") focusKind = "toggle";
    else if (active.getAttribute && /^[a-z]+$/.test(active.getAttribute("data-fake") || "")) {
      focusKind = "item";
      focusItem = active.getAttribute("data-fake");
    }
  }
  host.innerHTML = fakeCheckHtml(card, variant, forceOpen === true);
  bindFakeCheck(card);
  if (focusKind === "toggle") {
    const again = document.getElementById("fakeToggle");
    if (again) again.focus();
  } else if (focusKind === "item" && focusItem) {
    const again = host.querySelector('[data-fake="' + focusItem + '"]');
    if (again) again.focus();
  }
}
function renderProfile(card){
  const marker = profileEl.querySelector("[data-profile-id]");
  const sameCard = !!(marker && card && marker.getAttribute("data-profile-id") === card.id);
  const keepFakeOpen = sameCard && fakeOpenNow();
  const prevPrice = sameCard ? ((profileEl.querySelector(".market-price") || {}).textContent || "").trim() : "";
  profileCard = card;
  const priceQueued = scrydex.ready && needsPriceFetch(card.id) && !!priceProxyUrl();
  const story = priceStory(card, { thumbId:"profileThumb", queued:priceQueued });
  const onWish = wish.some(w => w.id === card.id);
  const owned = ownedIds.has(card.id);
  const ownLabel = owned ? "Got it · undo" : "Got it!";
  const ownAria = owned ? "Undo got it for " + (card.name || "this card") : "Got it! Mark " + (card.name || "this card") + " as owned";
  const wishFace = onWish ? "♥ On wishlist" : "♡ Add to wishlist";
  const wishAria = onWish ? wishFace + ". Remove " + (card.name || "this card") + " from the wishlist" : wishFace + ". Save " + (card.name || "this card") + " to the wishlist";
  const binder = discoveryBinder();
  const inBinder = binder && binder.cards.some(c => c.id === card.id);
  const legal = card.legal ? [card.legal.standard ? "Standard" : "", card.legal.expanded ? "Expanded" : ""].filter(Boolean).join(", ") || "Not legal" : "";
  const gemLine = card.gemHint ? `<p class="gem-note"><b>Why it's a gem.</b> ${esc(card.gemWhy || card.gemHint)}</p>` : "";
  profileEl.innerHTML = `<div class="profile-scroll" data-profile-id="${esc(card.id)}">
    <div class="phead profile-tools">
      <button class="iconbtn" id="closeProfile" type="button" aria-label="Close profile">✕</button>
    </div>
    ${story.html}
    <div id="fakeSlot"></div>
    <div class="profile-rest">
      ${nameHeading(card)}
      ${gemLine}
      ${onWish ? `<div id="targetSlot"></div>` : ""}
      <div class="facts">
        ${coreFacts(card)}
        ${fact("HP", card.hp)}
        ${fact("Type", (card.types || []).join(", "))}
        ${fact("Release", card.releaseDate || "…")}
        ${fact("Legality", legal)}
      </div>
      ${variantToggle(card, story.variant)}
      <div class="ownrow mine">
        <button class="chip ownchip" id="profileOwn" type="button" aria-pressed="${owned ? "true" : "false"}" aria-label="${esc(ownAria)}">${esc(ownLabel)}</button>
        <button class="chip wishchip" id="profileWish" type="button" aria-pressed="${onWish ? "true" : "false"}" aria-label="${esc(wishAria)}">${esc(wishFace)}</button>
        ${onWish ? `<button class="chip profile-wanted" id="profileWanted" type="button" aria-pressed="${mostWantedOn(card.id) ? "true" : "false"}" aria-label="${esc((mostWantedOn(card.id) ? "Remove " : "Mark ") + (card.name || "this card") + (mostWantedOn(card.id) ? " from Most Wanted" : " as Most Wanted"))}">${mostWantedOn(card.id) ? "★ Most Wanted" : "☆ Most Wanted"}</button>` : ""}
        <button class="chip" id="profileCompare" type="button" aria-pressed="${compareCount() && (() => { try { const raw = JSON.parse(localStorage.getItem("bh.compare.v1") || "null"); return !!(raw && raw.cards && raw.cards.some(item => item && item.id === card.id)); } catch (e) { return false; } })() ? "true" : "false"}" aria-label="${esc("Add to Compare. " + (card.name || "This card"))}">Add to Compare</button>
        ${binder ? `<button class="chip" id="profileBinder" type="button">${inBinder ? "In " + esc(binder.name) : "Add to " + esc(binder.name)}</button>` : ""}
        <p class="fine">${owned ? "You have it. Every binder shows it as owned." : "Tap Got it! once it's in your hands. Every binder updates."}</p>
      </div>
      <div class="trade-add" role="group" aria-label="Add to Trade Check">
        <p class="fine">Add to Trade</p>
        <button class="chip" id="profileTradeGive" type="button" aria-label="Add ${esc(card.name || "this card")} to You Give">Give</button>
        <button class="chip" id="profileTradeGet" type="button" aria-label="Add ${esc(card.name || "this card")} to You Get">Get</button>
      </div>
      <div class="shoplinks"><p class="eyebrow">Check prices on</p><div class="links">${buyLinks(card).map(l => `<a class="buy-btn" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer">${esc(l.label.replace(/^View on /, ""))} ↗</a>`).join("")}</div></div>
      ${card.flavor ? `<p class="fine">${esc(card.flavor)}</p>` : ""}
      <p class="fine">The big price is today's raw TCGplayer market. The chart and the 7-day, 30-day, and 90-day changes use saved near-mint prices for this printing. Worth grading? subtracts a fee you can edit. Prices are estimates, not advice. Buy links are not affiliate links yet.</p>
      <button class="chip" id="copyLink" type="button">Copy link</button>
    </div>
  </div>`;
  const thumb = document.getElementById("profileThumb");
  if (thumb) {
    paintArt(thumb, card, { large:true });
    thumb.onclick = () => openShowcase(card, thumb);
  }
  mountFakeCheck(card, story.variant, keepFakeOpen);
  document.getElementById("closeProfile").onclick = closeProfile;
  profileEl.querySelectorAll("[data-variant]").forEach(btn => btn.onclick = () => {
    const key = btn.dataset.variant;
    variantChoice.set(card.id, key);
    renderProfile(card);
    paintCaption();
    refreshPocketPrice(card);
    focusVariant(key);
  });
  bindPriceStory(story, () => renderProfile(cardCache.get(card.id) || card));
  bindProfileBrowse(card);
  if (story.series.pendingFx) ensureFx().then(rate => { if (rate && profileCard && profileCard.id === card.id) renderProfile(cardCache.get(card.id) || card); });
  mountTarget(card);
  document.getElementById("profileOwn").onclick = () => setOwned(card, !ownedIds.has(card.id), "profile");
  document.getElementById("profileWish").onclick = () => {
    if (onWish) removeFromWish(card.id); else addWish(card);
    renderProfile(cardCache.get(card.id) || card);
  };
  const profileWanted = document.getElementById("profileWanted");
  if (profileWanted) profileWanted.onclick = () => {
    ensureMostWanted().then(ui => {
      if (ui) ui.toggleCard(cardCache.get(card.id) || card);
      renderProfile(cardCache.get(card.id) || card);
    }).catch(() => {});
  };
  const compareBtn = document.getElementById("profileCompare");
  if (compareBtn) compareBtn.onclick = () => addToCompare(cardCache.get(card.id) || card);
  const pb = document.getElementById("profileBinder");
  if (pb && binder) pb.onclick = () => { if (!inBinder) addToBinder(binder, card); renderProfile(card); };
  const tradeGive = document.getElementById("profileTradeGive");
  const tradeGet = document.getElementById("profileTradeGet");
  if (tradeGive) tradeGive.onclick = () => openTradeCheck({ id: card.id, name: card.name, side: "give" });
  if (tradeGet) tradeGet.onclick = () => openTradeCheck({ id: card.id, name: card.name, side: "get" });
  const copy = document.getElementById("copyLink");
  if (copy) copy.onclick = async () => {
    const u = new URL(location.href); u.searchParams.set("card", card.id);
    try { await navigator.clipboard.writeText(u.toString()); announce("Link copied."); }
    catch (e) { announce("Link ready."); }
  };
  if (!card.releaseDate && card.setId) {
    getJson(TCGDEX + "/sets/" + encodeURIComponent(card.setId)).then(set => {
      card.releaseDate = set.releaseDate || "—";
      if (profileCard && profileCard.id === card.id) {
        const node = [...profileEl.querySelectorAll(".fact")].find(n => (n.querySelector("span") || {}).textContent === "Release");
        if (node) node.querySelector("b").textContent = card.releaseDate;
        if (card.releaseDate && card.releaseDate !== "—") mountFakeCheck(card, selectedVariant(card), fakeOpenNow());
      }
    }).catch(() => {});
  }
  const nextPrice = ((profileEl.querySelector(".market-price") || {}).textContent || "").trim();
  const fresh = profileEl.querySelector(".price-fresh");
  const freshText = fresh ? fresh.textContent.trim() : "";
  if (sameCard && nextPrice && nextPrice !== "—" && nextPrice !== prevPrice) {
    announce((card.name || "Card") + ", " + nextPrice + (freshText ? ", " + freshText : "") + ".");
  }
  ensureRelated().catch(() => {});
}
function fact(label, value){
  if (value == null || value === "" || value === "—") return "";
  return `<div class="fact"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
}
function gradePrice(facts, label){
  const [company, grade] = label.split(" ");
  const row = (facts.prices || []).find(p => p.company === company && String(p.grade) === grade && pos(p.market));
  return row ? { label, value:pos(row.market) } : null;
}
function gradesAvailable(facts){
  return GRADES.some(([company, grade]) => {
    const price = (facts.prices || []).find(p => p.company === company && String(p.grade) === String(grade));
    const popReport = (facts.pops || []).find(p => p.company === company);
    const pop = popReport && (popReport.grades || []).find(g => String(g.grade) === String(grade));
    return !!(price && pos(price.market)) || !!(pop && typeof pop.count === "number");
  });
}
function gradeCell(facts, company, grade){
  const price = (facts.prices || []).find(p => p.company === company && String(p.grade) === String(grade));
  const popReport = (facts.pops || []).find(p => p.company === company);
  const pop = popReport && (popReport.grades || []).find(g => String(g.grade) === String(grade));
  const market = price ? pos(price.market) : null;
  const title = market ? company + " " + grade : "no recent sales";
  return `<div class="grade" title="${esc(title)}"><span>${esc(company + " " + grade)}</span><b>${esc(market ? priceText(market, price.currency || "USD") : "—")}</b><small class="fine">Pop ${esc(pop && typeof pop.count === "number" ? groupNum(pop.count) : "—")}</small></div>`;
}

document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => showTab(btn.dataset.tab));
function openSettingsPanel(){
  document.getElementById("settingsBody").innerHTML = `
    <label class="choice"><input type="checkbox" id="setSound" ${settings.sound ? "checked" : ""}> Sound</label>
    <label class="choice"><input type="checkbox" id="setHaptic" ${settings.haptics ? "checked" : ""}> Haptics</label>
    <label class="field">Reduce motion<select id="setMotion"><option value="auto">Follow system</option><option value="on">On</option><option value="off">Off</option></select></label>
    <label class="field">Currency<select id="setCur"><option value="USD">US dollars</option><option value="EUR">Cardmarket euros</option></select></label>
    <button class="chip" id="openImport" type="button">Import collection</button>
    <p class="fine">Bring in a Collectr, TCGplayer, or other CSV. Nothing is saved until you confirm.</p>
    <button class="chip" id="retakeOnboard" type="button">Retune my hunt</button>
    <h2>About</h2>
    <p class="fine">BinderHunt is not affiliated with Pokémon, Nintendo, Creatures, or GAME FREAK. There is no account. Wishlists, binders, price alerts, the monthly budget, owned marks, filters, settings, and the daily streak stay in this browser.</p>
    <p class="fine">A public hit counter records page views, one visit a day, and a few actions, including playing the daily drop. It sets no cookies and sends no identifier, and it stays off when Do Not Track is on.</p>
    <p class="fine">Card text and images come from TCGdex. US prices come from TCGplayer. European prices come from Cardmarket. Commons and cards under $10 use those catalog prices. Graded prices and population come from a Scrydex cache for chase cards and cards you open or save often, and only for the printing on screen. Prices are estimates, not financial advice. TCGplayer, eBay, and Cardmarket links are not affiliate links yet.</p>
    <p class="fine"><img src="assets/brand/two-toads-logo.png" width="32" height="32" alt="Two Toads" decoding="async" fetchpriority="low"> BinderHunt · made with 🐸 by Two Toads</p>`;
  document.getElementById("setMotion").value = settings.reduce;
  document.getElementById("setCur").value = settings.currency;
  document.getElementById("setSound").onchange = e => { settings.sound = e.target.checked; saveSettings(); if (settings.sound) playTone(520); };
  document.getElementById("setHaptic").onchange = e => { settings.haptics = e.target.checked; saveSettings(); };
  document.getElementById("setMotion").onchange = e => { settings.reduce = e.target.value; saveSettings(); };
  document.getElementById("setCur").onchange = e => { settings.currency = e.target.value; saveSettings(); summaryId = ""; renderDeck(); if (profilePinned && profileCard && !profileEl.hidden) renderProfile(profileCard); };
  document.getElementById("retakeOnboard").onclick = () => { closeSheet("settingsSheet"); openOnboard("retake"); };
  const openImportBtn = document.getElementById("openImport");
  if (openImportBtn) openImportBtn.onclick = () => openImport();
  openSheet("settingsSheet");
  const firstSetting = document.getElementById("setSound");
  if (firstSetting) firstSetting.focus();
}
document.querySelectorAll("[data-gear]").forEach(btn => btn.onclick = openSettingsPanel);
document.getElementById("railWish").onclick = () => { binderView = { kind:"wish" }; flipPage = 0; showTab("binders"); };
document.querySelectorAll(".backdrop").forEach(btn => btn.onclick = () => {
  const sheet = btn.parentElement;
  if (sheet && sheet.id === "importSheet") { closeImport(); return; }
  if (sheet && sheet.id) closeSheet(sheet.id);
});
const importDone = document.getElementById("importDone");
if (importDone) importDone.onclick = () => closeImport();
document.getElementById("openFilters").onclick = () => openFilter("all", document.getElementById("openFilters"));
document.getElementById("filterDone").onclick = () => closeSheet("filterSheet");
document.getElementById("settingsDone").onclick = () => closeSheet("settingsSheet");
const budgetDone = document.getElementById("budgetDone");
if (budgetDone) budgetDone.onclick = () => closeSheet("budgetSheet");
document.getElementById("resetFilters").onclick = () => clearAllFilters();
document.getElementById("stopDiscovery").onclick = () => stopDiscoveryHunt();
document.getElementById("switchDiscovery").onclick = () => openBinderSwitch("hunt");
document.getElementById("shareDiscovery").onclick = () => {
  const b = discoveryBinder();
  if (b && window.BinderShare) BinderShare.openCollection({ kind:"binder", name:b.name, color:b.color, cards:b.cards || [], ownedIds });
};
document.getElementById("context").onclick = () => {
  if (tab === "hunt") openFilter("all", document.getElementById("openFilters"));
  else if (tab === "sets" && browseMode && browseMode.name) { browseMode = { kind: browseMode.kind }; renderSets(); }
  else if (tab === "sets" && browseMode) { browseMode = null; renderSets(); }
  else if (tab === "sets" && setView) { setView = null; renderSets(); }
  else if (tab === "binders" && binderView) { binderView = null; renderBinders(); }
  else if (tab === "rips" && window.BinderRipsUI && BinderRipsUI.back) BinderRipsUI.back();
};
document.getElementById("skip").onclick = () => fly(-1);
document.getElementById("save").onclick = () => fly(1);
document.getElementById("undo").onclick = undo;
function typingTarget(el){
  if (!el || el.nodeType !== 1) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = String(el.getAttribute("type") || "text").toLowerCase();
  return type === "text" || type === "search" || type === "number";
}
function focusableIn(root){
  if (!root) return [];
  return [...root.querySelectorAll("button, a[href], input, select, textarea, [tabindex='0']")].filter(el => {
    if (el.disabled || el.getAttribute("aria-hidden") === "true" || el.tabIndex < 0) return false;
    const style = getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden" && el.getClientRects().length > 0;
  });
}
function trapTab(event, root){
  if (!root || event.key !== "Tab") return false;
  const items = focusableIn(root);
  const toastBtn = document.querySelector("#binderToast:not([hidden]) button");
  if (toastBtn && !items.includes(toastBtn) && toastBtn.getClientRects().length) items.push(toastBtn);
  if (!items.length) { event.preventDefault(); return true; }
  const first = items[0], last = items[items.length - 1];
  const active = document.activeElement;
  const inside = items.includes(active);
  if (!inside) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
  else if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
  return true;
}
function moveShelf(event){
  if (event.altKey || event.metaKey || event.ctrlKey) return false;
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") return false;
  const current = event.target;
  if (!current || !current.closest) return false;
  if (current.closest("[role='tablist'], [role='radiogroup'], [role='slider'], input, textarea, select")) return false;
  const scroller = current.closest(".active-scroll, .dex-gens, .booktools");
  if (!scroller) return false;
  if (scroller.classList.contains("booktools") && document.querySelector("#pagePrev, #pageNext, #setPrev, #setNext")) return false;
  const items = focusableIn(scroller);
  const index = items.indexOf(current);
  if (index < 0) return false;
  let next = index;
  if (event.key === "ArrowRight") next = index + 1;
  else if (event.key === "ArrowLeft") next = index - 1;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = items.length - 1;
  if (next === index || next < 0 || next >= items.length) {
    event.preventDefault();
    event.stopPropagation();
    return true;
  }
  event.preventDefault();
  event.stopPropagation();
  items[next].focus();
  return true;
}
document.addEventListener("keydown", e => {
  if (moveShelf(e)) return;
  const menu = document.getElementById("menu");
  if (menu && !menu.hidden && e.key === "Tab") { trapTab(e, menu); return; }
  const open = ["pageIdeasSheet","importSheet","fillSheet","binderSheet","settingsSheet","filterSheet","budgetSheet","tradeSheet","dropPrompt"].map(id => document.getElementById(id)).find(el => el && !el.hidden);
  const onboardLayer = document.getElementById("onboard");
  const showcaseLayer = document.getElementById("showcase");
  const layer = !open && onboardLayer && !onboardLayer.hidden ? onboardLayer : (!open && showcaseLayer && !showcaseLayer.hidden ? showcaseLayer : null);
  if (layer && e.key === "Tab") { trapTab(e, layer.querySelector(".onboard-card, .inspect-stage") ? layer : layer); return; }
  if (open && e.key === "Tab") {
    trapTab(e, open.querySelector(".sheet-card, .drop-card") || open);
    return;
  }
  if (!open && !wide() && profilePinned && profileEl && !profileEl.hidden && e.key === "Tab") { trapTab(e, profileEl); return; }
  if (e.key === "Escape") {
    const showcase = document.getElementById("showcase");
    if (showcase && !showcase.hidden) { closeShowcase(); return; }
    if (window.BinderCompareUI && BinderCompareUI.isOpen && BinderCompareUI.isOpen()) { BinderCompareUI.close(); return; }
    if (window.BinderGoalsUI && BinderGoalsUI.isOpen && BinderGoalsUI.isOpen()) { BinderGoalsUI.closeSheet(); return; }
    if (menu && !menu.hidden) { closeMenu(); return; }
    const onboardLayer = document.getElementById("onboard");
    if (onboardLayer && !onboardLayer.hidden) { skipOnboard(); return; }
    const budgetSheet = document.getElementById("budgetSheet");
    const budgetWasOpen = budgetSheet && !budgetSheet.hidden;
    const tradeSheet = document.getElementById("tradeSheet");
    const tradeWasOpen = tradeSheet && !tradeSheet.hidden;
    const importSheet = document.getElementById("importSheet");
    const importWasOpen = importSheet && !importSheet.hidden;
    const ideas = document.getElementById("pageIdeasSheet");
    if (ideas && !ideas.hidden && window.BinderPageIdeasUI) {
      window.BinderPageIdeasUI.close();
      return;
    }
    ["fillSheet","binderSheet","settingsSheet","filterSheet","budgetSheet","tradeSheet"].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.hidden) closeSheet(id);
    });
    if (importWasOpen) { closeImport(); return; }
    if (budgetWasOpen) return;
    if (tradeWasOpen) {
      if (window.BinderTradeUI) window.BinderTradeUI.close();
      return;
    }
    const prompt = document.getElementById("dropPrompt");
    if (prompt && !prompt.hidden) {
      const back = prompt._opener;
      prompt._opener = null;
      prompt.hidden = true;
      const shell = document.getElementById("shell");
      if (shell) shell.removeAttribute("inert");
      syncActs();
      if (back && back.isConnected && typeof back.focus === "function") back.focus();
      else if (deck) deck.focus();
    }
    if (!profileEl.hidden && !wide()) { closeProfile(); return; }
    if (tab === "binders" && binderView && binderView.kind === "plan" && !profilePinned) {
      binderView = null;
      renderBinders();
      const next = document.getElementById("openPlan") || document.getElementById("openWish");
      if (next) next.focus();
      return;
    }
    if (tab === "binders" && binderView && binderView.kind === "deals" && !profilePinned) { closeDeals(); return; }
    if (tab === "rips" && window.BinderRipsUI && BinderRipsUI.back && BinderRipsUI.back()) return;
    return;
  }
  if (typingTarget(e.target) || blocking()) return;
  if (document.getElementById("showcase") && !document.getElementById("showcase").hidden) return;
  if ((e.key === "f" || e.key === "F") && tab === "hunt") { e.preventDefault(); openFilter("all", document.getElementById("openFilters")); return; }
  if (e.key === "z" || e.key === "Z") { if (tab === "hunt") undo(); return; }
  if (tab === "hunt" && !blocking()) {
    if (e.key === "ArrowLeft") fly(-1);
    if (e.key === "ArrowRight") fly(1);
    if (e.key === "ArrowUp") { const el = topCard(); if (el) openProfile(el.card); }
  }
  if ((tab === "binders" && binderView) || (tab === "sets" && setView)) {
    const root = document.getElementById(tab === "binders" ? "viewBinders" : "viewSets");
    if (e.key === "ArrowLeft") { const b = root && root.querySelector("#pagePrev, #setPrev"); if (b) b.click(); }
    if (e.key === "ArrowRight") { const b = root && root.querySelector("#pageNext, #setNext"); if (b) b.click(); }
  }
});
document.addEventListener("pointerdown", e => {
  const menu = document.getElementById("menu");
  if (!menu.hidden && !menu.contains(e.target)) closeMenu();
});

applyMotion();
bindShowcase();
syncProfilePane();
matchMedia("(min-width: 1024px)").addEventListener("change", syncProfilePane);
document.getElementById("activeChips").addEventListener("scroll", syncChipFade);
document.getElementById("cardSearch").onsubmit = e => {
  e.preventDefault();
  const name = cleanMon(document.getElementById("cardFind").value);
  filters.names = name ? [name] : [];
  saveFilters();
  restart();
};
ensureFx();
deck.addEventListener("dragstart", e => e.preventDefault());
let resizeTick = 0;
window.addEventListener("resize", () => {
  protectHuntCard();
  if (window.BinderGoalsUI && typeof BinderGoalsUI.paintPrompt === "function") BinderGoalsUI.paintPrompt();
  protectHuntCard();
  alignHuntColumn();
  clearTimeout(resizeTick);
  resizeTick = setTimeout(() => {
    if (tab === "binders" && binderView) renderBinders();
    if (tab === "sets" && (setView || browseMode)) renderSets();
  }, 150);
});
let gyroFrame = 0;
window.addEventListener("deviceorientation", e => {
  if (reduceMotion() || tab !== "binders" || !binderView) return;
  const gx = Math.max(-1, Math.min(1, (e.gamma || 0) / 35));
  const gy = Math.max(-1, Math.min(1, ((e.beta || 40) - 40) / 40));
  if (gyroFrame) return;
  gyroFrame = requestAnimationFrame(() => {
    gyroFrame = 0;
    document.querySelectorAll("#bindersScroll .sleeve").forEach(el => {
      el.style.setProperty("--sx", ((gx + 1) * 50).toFixed(0) + "%");
      el.style.setProperty("--sy", ((gy + 1) * 50).toFixed(0) + "%");
      if (!el.classList.contains("holo")) return;
      el.style.setProperty("--tx", (gx * 6).toFixed(2) + "deg");
      el.style.setProperty("--ty", (gy * -6).toFixed(2) + "deg");
    });
  });
}, { passive:true });
const ONBOARD_KEY = "bh.onboard.v1";
let onboardAssets = null;
let bhOnboardPending = false;
function loadOnboard(){
  try {
    const raw = JSON.parse(localStorage.getItem(ONBOARD_KEY) || "null");
    if (raw && typeof raw === "object") return raw;
  } catch (e) {}
  return null;
}
function huntFavorites(){
  const saved = loadOnboard();
  if (!saved || saved.done !== true || saved.skipped) return [];
  const list = Array.isArray(saved.favorites) ? saved.favorites : [];
  const names = [];
  list.forEach(item => {
    const name = cleanMon(item);
    if (name && !names.some(have => sameName(have, name)) && names.length < 3) names.push(name);
  });
  return names;
}
function firstVisitHunt(){
  const saved = loadOnboard();
  if (saved && saved.done) return false;
  const store = huntStorageAtOpen;
  try {
    const wishRaw = JSON.parse(store.getItem("binderhuntWish") || "[]");
    if (Array.isArray(wishRaw) && wishRaw.some(card => card && card.id)) return false;
  } catch (e) {}
  try {
    const binders = JSON.parse(store.getItem("bh.binders.v1") || "null");
    if (binders && Array.isArray(binders.binders) && binders.binders.length) return false;
  } catch (e) {}
  try {
    const owned = JSON.parse(store.getItem("bh.owned.v1") || "null");
    const ids = Array.isArray(owned) ? owned : (owned && Array.isArray(owned.ids) ? owned.ids : []);
    if (ids.length) return false;
  } catch (e) {}
  try {
    const filtersRaw = JSON.parse(store.getItem("bh.filters.v3") || "null");
    if (filtersRaw && typeof filtersRaw === "object") {
      if (filtersRaw.set || filtersRaw.type || filtersRaw.era || filtersRaw.artist || filtersRaw.gem || filtersRaw.graded || filtersRaw.pricePreset) return false;
      if (filtersRaw.min != null || filtersRaw.max != null) return false;
      if (Array.isArray(filtersRaw.names) && filtersRaw.names.length) return false;
      if (Array.isArray(filtersRaw.rarities) && filtersRaw.rarities.length) return false;
    }
  } catch (e) {}
  try {
    const pwa = JSON.parse(store.getItem("bh.pwa.v1") || "null");
    if (pwa && Number(pwa.swipes) > 0) return false;
  } catch (e) {}
  try {
    const log = JSON.parse(store.getItem("bh.log.v1") || "null");
    if (log && Array.isArray(log.events) && log.events.length) return false;
  } catch (e) {}
  try {
    const wrapped = JSON.parse(store.getItem("bh.wrapped.v1") || "null");
    if (wrapped && (Number(wrapped.swipes) > 0 || Number(wrapped.saves) > 0 || Number(wrapped.owns) > 0)) return false;
  } catch (e) {}
  return true;
}
function ensureOnboard(){
  if (window.BinderOnboard) return Promise.resolve(window.BinderOnboard);
  if (!onboardAssets) {
    onboardAssets = loadStyle("css/onboard.css").then(() => loadScript("js/onboard.js")).then(() => window.BinderOnboard);
  }
  return onboardAssets;
}
function openOnboard(mode){
  ensureLabelFont();
  if ((mode || "first") === "first") bhOnboardPending = true;
  ensureOnboard().then(api => {
    if (api && typeof api.open === "function") api.open(mode || "first");
    else bhOnboardPending = false;
  }).catch(() => { onboardAssets = null; bhOnboardPending = false; });
}
function skipOnboard(){
  if (window.BinderOnboard && typeof BinderOnboard.skip === "function") BinderOnboard.skip();
}
receivedShareAtOpen = !!(window.BinderShare && typeof BinderShare.readQuery === "function" && BinderShare.readQuery(location.search)) || (function(){ try { return new URLSearchParams(location.search).get("share") === "wanted"; } catch (e) { return false; } })();
try {
  ownedMissingAtOpen = localStorage.getItem(OWNED_KEY) == null;
  filtersMissingAtOpen = localStorage.getItem("bh.filters.v3") == null;
} catch (e) {
  ownedMissingAtOpen = false;
  filtersMissingAtOpen = false;
}
loadCollectionState();
if (ownedInlineMigrated) {
  try { localStorage.setItem("binderhuntWish", JSON.stringify(wish)); } catch (e) {}
  try { localStorage.setItem("bh.binders.v1", JSON.stringify(binderState)); } catch (e) {}
}
paintChips();
paintContext();
paintDiscovery();
scheduleScrydex();
scheduleSecondLook();
scheduleWelcomeBack();
scheduleGoals();
scheduleCompare();
loadMeta().then(() => {
  settleStoredFilters();
  backfillOwnedSets();
  quietSeedSets();
  if (tab === "sets") renderSets();
  if (tab === "binders") renderBinders();
  paintChips();
  paintCount();
  paintContext();
  if (profilePinned && profileCard && profileEl && !profileEl.hidden) mountFakeCheck(profileCard, selectedVariant(profileCard), fakeOpenNow());
}).catch(() => {});
const RECENT_KEY = "bh.recent.v1";
const PWA_KEY = "bh.pwa.v1";
let offlineSeeded = false;
let deferredInstall = null;
function recentCards(){
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter(c => c && c.id) : [];
  } catch (e) { return []; }
}
function rememberRecent(card){
  try {
    if (!card || !card.id || navigator.onLine === false) return;
    const snap = snapshot(card);
    delete snap.flavor; delete snap.legal; delete snap.printings; delete snap.cm;
    const list = recentCards().filter(c => c.id !== snap.id);
    list.unshift(snap);
    if (list.length > 18) list.length = 18;
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (e) {}
}
function serveOfflineDeck(){
  offlineSeeded = true;
  pumpError = "";
  paused = false;
  if (!pile.length) {
    const recent = recentCards().filter(c => knownArt(c).length && !isDigital(c));
    let use = recent.filter(c => { try { return keep(c); } catch (e) { return false; } });
    if (!use.length) use = recent;
    use.slice(0, 12).forEach(card => { pile.push(card); matched++; });
  }
  streamDone = true;
  syncOfflineNote();
}
function syncOfflineNote(){
  const note = document.getElementById("offlineNote");
  if (note) note.hidden = navigator.onLine !== false;
}
function loadPwa(){
  try {
    const raw = JSON.parse(localStorage.getItem(PWA_KEY) || "null");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) { return {}; }
}
function savePwa(data){
  try { localStorage.setItem(PWA_KEY, JSON.stringify(data)); } catch (e) {}
}
function inStandalone(){
  try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; }
  catch (e) { return false; }
}
function isIos(){
  const ua = navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function onboardFinished(){
  const saved = loadOnboard();
  return !!(saved && saved.done);
}
function engagedEnough(data){
  if ((data.swipes || 0) >= 10) return true;
  if (data.binder) return true;
  return !!(binderState && binderState.binders && binderState.binders.length);
}
function maybeInstallHint(){
  const hint = document.getElementById("installHint");
  if (!hint) return;
  const onboard = document.getElementById("onboard");
  const drop = document.getElementById("dropPrompt");
  const data = loadPwa();
  const ios = isIos();
  const blocked = (onboard && !onboard.hidden) || (drop && !drop.hidden);
  const ready = !inStandalone() && !data.dismissed && onboardFinished() && !blocked && engagedEnough(data) && (ios || deferredInstall);
  if (!ready) { hint.hidden = true; return; }
  const text = document.getElementById("installHintText");
  const go = document.getElementById("installGo");
  if (ios) {
    text.textContent = "Add BinderHunt to your home screen. Tap Share, then Add to Home Screen.";
    if (go) go.hidden = true;
  } else {
    text.textContent = "Add BinderHunt to your home screen";
    if (go) go.hidden = false;
  }
  hint.hidden = false;
}
function dismissInstall(){
  const data = loadPwa();
  data.dismissed = true;
  savePwa(data);
  const hint = document.getElementById("installHint");
  if (hint) hint.hidden = true;
}
function noteSwipeEngagement(){
  const data = loadPwa();
  data.swipes = (data.swipes || 0) + 1;
  savePwa(data);
  maybeInstallHint();
}
function noteBinderEngagement(){
  const data = loadPwa();
  data.binder = true;
  savePwa(data);
  maybeInstallHint();
}
/* The bh-2 worker answered some card images with a 107x150 placeholder.
   When the new worker takes over, ask for those images again so an open
   page heals without a reload. */
function healArt(){
  document.querySelectorAll("img").forEach(img => {
    const src = img.currentSrc || img.src || "";
    if (!/^https:\/\/(assets\.tcgdex\.net|images\.pokemontcg\.io)\//.test(src)) return;
    if (!(img.complete && img.naturalWidth === 107 && img.naturalHeight === 150)) return;
    img.src = src + (src.includes("?") ? "&" : "?") + "v=3";
  });
}
function showUpdateToast(){
  const toast = document.getElementById("updateToast");
  if (!toast || !toast.hidden) return;
  toast.hidden = false;
}
function bootPwa(){
  const tell = () => {
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (sw) sw.postMessage(navigator.onLine === false ? "bh-offline" : "bh-online");
  };
  tell();
  syncOfflineNote();
  window.addEventListener("online", () => {
    tell();
    syncOfflineNote();
    if (offlineSeeded && tab === "hunt") { offlineSeeded = false; restart(); }
  });
  window.addEventListener("offline", () => {
    tell();
    syncOfflineNote();
    if (tab === "hunt") serveOfflineDeck();
    renderDeck();
    paintCount();
  });
  const dismiss = document.getElementById("installDismiss");
  if (dismiss) dismiss.onclick = dismissInstall;
  const go = document.getElementById("installGo");
  if (go) go.onclick = async () => {
    const prompt = deferredInstall;
    deferredInstall = null;
    if (!prompt) { dismissInstall(); return; }
    try {
      prompt.prompt();
      await prompt.userChoice;
    } catch (e) {}
    dismissInstall();
  };
  const refresh = document.getElementById("updateRefresh");
  if (refresh) refresh.onclick = () => location.reload();
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredInstall = event;
    maybeInstallHint();
  });
  window.addEventListener("appinstalled", () => { deferredInstall = null; dismissInstall(); });
  maybeInstallHint();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", event => {
      const data = event.data;
      if (!data || data.type !== "bh-img-host" || !data.host) return;
      if (!(data.status >= 500 || data.status === 0)) return;
      if (window.BinderArt) BinderArt.markHostDown(data.host);
    });
  }
  if (!("serviceWorker" in navigator)) return;
  // Toast only when a worker replaces one that was already controlling this
  // page. The first claim, on a fresh visit, has nothing to refresh.
  let hadController = !!navigator.serviceWorker.controller;
  const askSkip = worker => {
    try { if (worker) worker.postMessage("SKIP_WAITING"); } catch (e) {}
  };
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    tell();
    healArt();
    setTimeout(healArt, 1500);
    if (hadController) showUpdateToast();
    hadController = true;
  });
  navigator.serviceWorker.register("sw.js", { scope: "./", updateViaCache: "none" }).then(reg => {
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed") askSkip(worker);
      });
    });
    askSkip(reg.waiting);
    const look = () => { reg.update().catch(() => {}); };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") look();
    });
    setInterval(look, 30 * 60 * 1000);
  }).catch(() => {});
}
restart(receivedShareAtOpen && filtersMissingAtOpen ? { skipFilterWrite:true } : undefined);
const deepId = new URLSearchParams(location.search).get("card");
const shareView = window.BinderShare ? BinderShare.readQuery(location.search) : null;
const wantedShare = (function(){ try { return new URLSearchParams(location.search).get("share") === "wanted"; } catch (e) { return false; } })();
if (!deepId && !shareView && !wantedShare && firstVisitHunt()) {
  bhOnboardPending = true;
  openOnboard("first");
}
countPage();
bootPwa();
if (deepId && !shareView && !wantedShare) hydrate({ id:deepId }).then(card => { if (card && !card.digital) openProfile(card); }).catch(() => announce("That card link didn't load."));
if (shareView && window.BinderShare) BinderShare.present(shareView, { received:true });
if (wantedShare) ensureMostWanted().then(ui => { if (ui) ui.presentReceived(location.search); }).catch(() => {});

window.BHDailyHost = {
  get filters(){ return filters; },
  set filters(value){ filters = value; },
  get binderState(){ return binderState; },
  get ownedIds(){ return ownedIds; },
  get wish(){ return wish; },
  speciesFor(name){
    if (window.BinderDaily && typeof window.BinderDaily.speciesName === "function") return window.BinderDaily.speciesName(name);
    const names = MON_LIST.slice().sort((a, b) => b.length - a.length);
    const found = names.find(n => speciesHit(name, n));
    if (found) return found;
    const word = String(name || "").split(/[\s-]/)[0];
    if (word && word.length > 2 && !/^(the|a|an|team|rocket|dark|light|shiny|mr|ms)$/i.test(word)) return word;
    return "";
  }
};
setTimeout(() => { ensureMilestones().catch(() => {}); }, 0);
