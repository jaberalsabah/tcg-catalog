// ====== ADMIN SETTINGS (EDIT THESE) ======
const WHATSAPP_NUMBER = "96500000000"; // <-- replace with your WhatsApp number (country code + number, no +)
const CONTACT_EMAIL = "your@email.com"; // optional, used in "Email" buttons

// ====== HELPERS ======
const $ = (id) => document.getElementById(id);

function waLink(message) {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}

function safeText(v) {
  return (v ?? "").toString().trim();
}

function normalize(v) {
  return safeText(v).toLowerCase();
}

// ====== STATE ======
let inventory = [];

// ====== UI INIT ======
function fillGameDropdown(items) {
  const games = Array.from(new Set(items.map(x => x.game))).sort((a,b)=>a.localeCompare(b));
  const sel = $("game");
  // keep "All"
  for (const g of games) {
    const opt = document.createElement("option");
    opt.value = g;
    opt.textContent = g;
    sel.appendChild(opt);
  }
}

function getFilters() {
  return {
    q: normalize($("q").value),
    game: $("game").value,
    condition: $("condition").value,
    finish: $("finish").value,
    sort: $("sort").value
  };
}

function matches(item, f) {
  if (f.game && item.game !== f.game) return false;
  if (f.condition && item.condition !== f.condition) return false;
  if (f.finish && item.finish !== f.finish) return false;

  if (f.q) {
    const hay = normalize(
      `${item.name} ${item.set} ${item.game} ${item.condition} ${item.finish} ${item.language} ${item.notes}`
    );
    if (!hay.includes(f.q)) return false;
  }

  return true;
}

function sortItems(items, sort) {
  const copy = [...items];
  switch (sort) {
    case "name-desc":
      return copy.sort((a,b) => b.name.localeCompare(a.name));
    case "qty-desc":
      return copy.sort((a,b) => (b.qty ?? 0) - (a.qty ?? 0));
    case "qty-asc":
      return copy.sort((a,b) => (a.qty ?? 0) - (b.qty ?? 0));
    case "name-asc":
    default:
      return copy.sort((a,b) => a.name.localeCompare(b.name));
  }
}

function render(items) {
  const grid = $("grid");
  grid.innerHTML = "";

  $("resultsCount").textContent = `${items.length} item(s) shown`;

  if (items.length === 0) {
    grid.innerHTML = `<div class="card"><div class="name">No matches</div>
      <div class="row"><span>Try clearing filters or changing your search.</span></div></div>`;
    return;
  }

  for (const item of items) {
    const name = safeText(item.name);
    const set = safeText(item.set);
    const game = safeText(item.game);
    const condition = safeText(item.condition);
    const finish = safeText(item.finish);
    const language = safeText(item.language || "EN");
    const qty = Number(item.qty ?? 0);
    const notes = safeText(item.notes);

    const msg = `Hi! I'm interested in:\n\n${name}\nGame: ${game}\nSet: ${set}\nCondition: ${condition}\nFinish: ${finish}\nLanguage: ${language}\nQty shown: ${qty}\nID: ${item.id}\n\nIs it available?`;

    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="name">${name}</div>
      <div class="badges">
        <span class="badge">${game}</span>
        <span class="badge">${set}</span>
        <span class="badge">${condition}</span>
        <span class="badge">${finish}</span>
        <span class="badge">${language}</span>
      </div>
      <div class="row"><span>Quantity</span><span><b>${qty}</b></span></div>
      ${notes ? `<div class="row"><span>Notes</span><span>${notes}</span></div>` : ""}
      <div class="actions">
        <a class="primary" href="${waLink(msg)}" target="_blank" rel="noreferrer">Contact to Buy</a>
        <a class="secondary" href="mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("TCG Inquiry: " + name)}&body=${encodeURIComponent(msg)}">Email</a>
      </div>
    `;
    grid.appendChild(card);
  }
}

function update() {
  const f = getFilters();
  const filtered = inventory.filter(x => matches(x, f));
  const sorted = sortItems(filtered, f.sort);
  render(sorted);
}

function clearFilters() {
  $("q").value = "";
  $("game").value = "";
  $("condition").value = "";
  $("finish").value = "";
  $("sort").value = "name-asc";
  update();
}

// ====== LOAD INVENTORY ======
async function init() {
  $("year").textContent = new Date().getFullYear();

  // Global Contact button -> WhatsApp
  $("globalContact").href = waLink("Hi! I saw your TCG inventory catalog and want to buy some cards.");

  const res = await fetch("./inventory.json", { cache: "no-store" });
  inventory = await res.json();

  fillGameDropdown(inventory);

  // listeners
  ["q","game","condition","finish","sort"].forEach(id => $(id).addEventListener("input", update));
  $("clear").addEventListener("click", clearFilters);

  update();
}

init().catch(err => {
  console.error(err);
  $("resultsCount").textContent = "Failed to load inventory.json";
});
