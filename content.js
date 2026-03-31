function getPrice() {
  const priceContainer = document.querySelector('[data-automation-id="product-price"]');
  if (!priceContainer) return null;

  const priceText = priceContainer.innerText || "";
  const match = priceText.replace(/[^\d.]/g, "");
  return parseFloat(match) || null;
}

function findAddToCartButton() {
  const btn = document.querySelector('[data-automation-id="add-to-cart-button"]');
  if (btn && !btn.disabled) return btn;
  return null;
}

const _addedToCart = {};

function tryAddToCart(maxPrice) {
  const currentUrl = window.location.href;

  // Skip if already added to cart recently for this page
  if (_addedToCart[currentUrl]) return;

  const price = getPrice();
  if (!price) {
    console.log("Price not found yet");
    return;
  }

  console.log("Found price: $" + price);

  if (price > maxPrice) {
    console.log("Price above max ($" + maxPrice + "), skipping add to cart");
    return;
  }

  const btn = findAddToCartButton();
  if (!btn) {
    console.log("Add to Cart button not found yet");
    return;
  }

  console.log("CLICKING ADD TO CART");
  btn.click();

  // Prevent duplicate clicks for 10 seconds
  _addedToCart[currentUrl] = true;
  setTimeout(() => { delete _addedToCart[currentUrl]; }, 10000);

  chrome.runtime.sendMessage({
    action: "notify",
    message: `Item added to cart at $${price}`
  });
}

// Watch page for dynamic button loading
const observer = new MutationObserver(() => {
  chrome.storage.local.get(["enabled", "products"], (data) => {
    if (!data.enabled || !data.products) return;

    const currentUrl = window.location.href;

    data.products.forEach((p) => {
      if (currentUrl.includes(p.url)) {
        tryAddToCart(p.maxPrice);
      }
    });
  });
});

observer.observe(document.body, { childList: true, subtree: true });

// Backup interval
setInterval(() => {
  chrome.storage.local.get(["enabled", "products"], (data) => {
    if (!data.enabled || !data.products) return;

    const currentUrl = window.location.href;
    data.products.forEach((p) => {
      if (currentUrl.includes(p.url)) {
        tryAddToCart(p.maxPrice);
      }
    });
  });
}, 1000);
