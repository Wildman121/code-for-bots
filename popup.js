const toggle = document.getElementById("toggle");
const status = document.getElementById("status");
const list = document.getElementById("list");

// LOAD STATE (guaranteed)
async function loadState() {
  const data = await chrome.storage.local.get(["enabled", "products"]);

  const enabled = data.enabled === true;

  toggle.checked = enabled;
  updateStatus(enabled);
  render(data.products || []);
}

loadState();

// TOGGLE
toggle.addEventListener("change", async () => {
  const enabled = toggle.checked;

  await chrome.storage.local.set({ enabled });

  chrome.runtime.sendMessage({
    type: "TOGGLE_BOT",
    enabled
  });

  updateStatus(enabled);
});

// UI
function updateStatus(enabled) {
  status.innerText = enabled ? "Bot is ON" : "Bot is OFF";
  status.style.color = enabled ? "green" : "red";
}

// ADD PRODUCT
document.getElementById("add").addEventListener("click", async () => {
  const url = document.getElementById("url").value;
  const maxPrice = parseFloat(document.getElementById("price").value);

  if (!url || !maxPrice) {
    alert("Fill all fields");
    return;
  }

  const data = await chrome.storage.local.get(["products"]);
  const products = data.products || [];

  products.push({ url, maxPrice });

  await chrome.storage.local.set({ products });
  render(products);
});

// RENDER
function render(products) {
  list.innerHTML = "";

  products.forEach((p, i) => {
    const li = document.createElement("li");
    li.innerText = `${p.url} - $${p.maxPrice}`;

    const btn = document.createElement("button");
    btn.innerText = "X";
    btn.style.marginLeft = "5px";

    btn.onclick = async () => {
      products.splice(i, 1);
      await chrome.storage.local.set({ products });
      render(products);
    };

    li.appendChild(btn);
    list.appendChild(li);
  });
}