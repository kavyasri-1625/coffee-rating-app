/**
 * Coffee Rating App - Frontend Logic
 * Communicates with Flask backend at localhost:5000
 */

const API = "http://localhost:5000";

// Coffee placeholder images (using public Unsplash sources)
const IMAGES = {
  "cappuccino.jpg": "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400&q=80",
  "espresso.jpg":   "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400&q=80",
  "latte.jpg":      "https://images.unsplash.com/photo-1561047029-3000c68339ca?w=400&q=80",
  "mocha.jpg":      "https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&q=80",
  "americano.jpg":  "https://images.unsplash.com/photo-1551030173-122aabc4489c?w=400&q=80",
  "cold_brew.jpg":  "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&q=80",
};

const grid    = document.getElementById("coffee-grid");
const loading = document.getElementById("loading");
const toast   = document.getElementById("toast");
const template = document.getElementById("card-template");

let toastTimer = null;

/** Show a toast notification */
function showToast(msg, type = "success") {
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = "toast"; }, 2800);
}

/** Animate the vote number bump */
function bumpNumber(el) {
  el.classList.remove("bump");
  void el.offsetWidth; // reflow to restart animation
  el.classList.add("bump");
  setTimeout(() => el.classList.remove("bump"), 300);
}

/** Build a coffee card from data */
function createCard(coffee, rank) {
  const clone = template.content.cloneNode(true);
  const card  = clone.querySelector(".coffee-card");

  card.dataset.id = coffee.id;

  // Image
  const img = clone.querySelector(".card-img");
  img.src = IMAGES[coffee.image] || `https://placehold.co/400x200/3a2318/c8813a?text=${encodeURIComponent(coffee.name)}`;
  img.alt = coffee.name;

  // Rank badge
  const badge = clone.querySelector(".rank-badge");
  if (rank === 1) badge.textContent = "🥇 #1";
  else if (rank === 2) badge.textContent = "🥈 #2";
  else if (rank === 3) badge.textContent = "🥉 #3";
  else badge.textContent = `#${rank}`;

  // Text
  clone.querySelector(".card-name").textContent = coffee.name;
  clone.querySelector(".card-desc").textContent = coffee.description;
  clone.querySelector(".vote-number").textContent = coffee.votes;

  // Vote button
  const btn = clone.querySelector(".vote-btn");
  btn.addEventListener("click", () => handleVote(coffee.id, btn));

  return clone;
}

/** Render all coffee cards */
function renderCoffees(coffees) {
  grid.innerHTML = "";
  coffees.forEach((coffee, i) => {
    grid.appendChild(createCard(coffee, i + 1));
  });
}

/** Fetch coffees from backend */
async function loadCoffees() {
  loading.style.display = "flex";
  grid.style.display = "none";

  try {
    const res = await fetch(`${API}/coffees`);
    if (!res.ok) throw new Error("Server error");
    const data = await res.json();
    renderCoffees(data);
    grid.style.display = "grid";
  } catch (err) {
    loading.innerHTML = `<p style="color:#e53935">⚠️ Could not connect to server.<br>Make sure the Flask backend is running.</p>`;
    console.error(err);
  } finally {
    loading.style.display = "none";
  }
}

/** Handle vote button click */
async function handleVote(coffeeId, btn) {
  if (btn.disabled) return;

  // Disable button & show loading state
  btn.disabled = true;
  btn.classList.add("loading");
  btn.textContent = "Voting";

  try {
    const res = await fetch(`${API}/vote/${coffeeId}`, { method: "POST" });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Vote failed");
    }

    const data = await res.json();

    // Update vote count in the card
    const card = grid.querySelector(`[data-id="${coffeeId}"]`);
    if (card) {
      const numEl = card.querySelector(".vote-number");
      numEl.textContent = data.votes;
      bumpNumber(numEl);
    }

    showToast("Vote counted! ☕", "success");

    // Re-sort cards by votes after a short delay
    setTimeout(reorderCards, 600);

  } catch (err) {
    showToast(`Error: ${err.message}`, "error");
    console.error(err);
  } finally {
    btn.classList.remove("loading");
    btn.textContent = "Vote";
    // Re-enable after short cooldown to prevent rapid clicking
    setTimeout(() => { btn.disabled = false; }, 1000);
  }
}

/** Re-sort cards in the DOM by current vote counts (no full reload) */
function reorderCards() {
  const cards = [...grid.querySelectorAll(".coffee-card")];
  cards.sort((a, b) => {
    const va = parseInt(a.querySelector(".vote-number").textContent, 10);
    const vb = parseInt(b.querySelector(".vote-number").textContent, 10);
    return vb - va;
  });

  // Update rank badges and re-append in sorted order
  cards.forEach((card, i) => {
    const badge = card.querySelector(".rank-badge");
    if (i === 0) badge.textContent = "🥇 #1";
    else if (i === 1) badge.textContent = "🥈 #2";
    else if (i === 2) badge.textContent = "🥉 #3";
    else badge.textContent = `#${i + 1}`;
    grid.appendChild(card);
  });
}

// Boot
loadCoffees();
