// 🔥 ALWAYS ensure alarm exists (this runs every time service worker wakes)
chrome.runtime.onStartup.addListener(createAlarm);
chrome.runtime.onInstalled.addListener(createAlarm);

// ALSO run immediately when file loads
createAlarm();

function createAlarm() {
  chrome.alarms.create("botLoop", {
    periodInMinutes: 0.05 // ~3 seconds
  });
}

// Message listener
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "TOGGLE_BOT") {
    chrome.storage.local.set({ enabled: msg.enabled });
  }
  if (msg.action === "notify") {
    console.log("[Walmart Bot]", msg.message);
  }
});

// 🔁 MAIN LOOP
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "botLoop") return;

  const { enabled, products } = await chrome.storage.local.get([
    "enabled",
    "products"
  ]);

  if (!enabled) return; // 🔒 HARD STOP

  const tabs = await chrome.tabs.query({
    url: "https://www.walmart.com/*"
  });

  for (let tab of tabs) {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: botLogic,
      args: [products || []]
    });
  }
});

// BOT LOGIC
function botLogic(products) {
  const url = window.location.href;

  products.forEach((p) => {
    if (!url.includes(p.url)) return;

    // Skip if already added to cart recently
    const addedKey = "__walmartBotAdded_" + p.url;
    if (window[addedKey]) return;

    const priceEl = document.querySelector('[data-automation-id="product-price"]');
    if (!priceEl) return;

    const price = parseFloat(priceEl.innerText.replace(/[^\d.]/g, ""));
    if (!price || price > p.maxPrice) return;

    const btn = document.querySelector('[data-automation-id="add-to-cart-button"]');
    if (!btn || btn.disabled) return;

    console.log("ADDING TO CART");
    btn.click();

    // Mark as added to prevent duplicate clicks
    window[addedKey] = true;
    setTimeout(() => { window[addedKey] = false; }, 10000);
  });
}
