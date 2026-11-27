'use strict';

const STORAGE_KEYS = {
  products: 'kadaikural_products_v1',
  sales: 'kadaikural_sales_v1'
};

const DEFAULT_PRODUCTS = [
  { id: 'rice', name: 'Rice packet', price: 50, stock: 40, lowStockAt: 10, emoji: '🍚', aliases: ['rice packets', 'rice packet', 'packets of rice', 'packet of rice', 'packets rice', 'packet rice', 'அரிசி பாக்கெட்டுகள்', 'அரிசி பாக்கெட்', 'அரிசி'] },
  { id: 'oil', name: 'Oil bottle', price: 120, stock: 25, lowStockAt: 8, emoji: '🫗', aliases: ['oil bottles', 'oil bottle', 'bottles of oil', 'bottle of oil', 'bottles oil', 'bottle oil', 'எண்ணெய் பாட்டில்கள்', 'எண்ணெய் பாட்டில்', 'எண்ணெய்'] },
  { id: 'milk', name: 'Milk packet', price: 30, stock: 30, lowStockAt: 8, emoji: '🥛', aliases: ['milk packets', 'milk packet', 'packets of milk', 'packet of milk', 'பால் பாக்கெட்டுகள்', 'பால் பாக்கெட்', 'பால்'] },
  { id: 'sugar', name: 'Sugar packet', price: 45, stock: 20, lowStockAt: 6, emoji: '🧂', aliases: ['sugar packets', 'sugar packet', 'packets of sugar', 'packet of sugar', 'சர்க்கரை பாக்கெட்', 'சர்க்கரை'] }
];

const NUMBER_WORDS = {
  'a': 1, 'an': 1, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
  'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
  'ஒரு': 1, 'ஒன்று': 1, 'ஒன்ற': 1, 'இரண்டு': 2, 'ரெண்டு': 2,
  'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'ஆறு': 6, 'ஏழு': 7,
  'எட்டு': 8, 'ஒன்பது': 9, 'பத்து': 10
};

const elements = {
  language: document.getElementById('languageSelect'),
  micButton: document.getElementById('micButton'),
  voiceStage: document.getElementById('voiceStage'),
  voicePrompt: document.getElementById('voicePrompt'),
  voiceHint: document.getElementById('voiceHint'),
  status: document.getElementById('recognitionStatus'),
  manualForm: document.getElementById('manualForm'),
  saleText: document.getElementById('saleText'),
  reviewPanel: document.getElementById('reviewPanel'),
  recognisedText: document.getElementById('recognisedText'),
  reviewRows: document.getElementById('reviewRows'),
  reviewTotal: document.getElementById('reviewTotal'),
  reviewNote: document.getElementById('reviewNote'),
  confirmButton: document.getElementById('confirmSaleButton'),
  discardButton: document.getElementById('discardSaleButton'),
  todayRevenue: document.getElementById('todayRevenue'),
  todayItems: document.getElementById('todayItems'),
  productCount: document.getElementById('productCount'),
  lowStockCount: document.getElementById('lowStockCount'),
  inventoryList: document.getElementById('inventoryList'),
  inventorySummary: document.getElementById('inventorySummary'),
  recentSalesList: document.getElementById('recentSalesList'),
  currentDate: document.getElementById('currentDate'),
  toast: document.getElementById('toast'),
  resetButton: document.getElementById('resetButton'),
  exampleDialog: document.getElementById('exampleDialog'),
  showExampleButton: document.getElementById('showExampleButton'),
  closeExampleButton: document.getElementById('closeExampleButton'),
  useExampleButton: document.getElementById('useExampleButton')
};

let products = loadFromStorage(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
let sales = loadFromStorage(STORAGE_KEYS.sales, []);
let pendingSale = null;
let recognition = null;
let toastTimer = null;

function loadFromStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : structuredClone(fallback);
  } catch (error) {
    console.warn(`Could not load ${key}; using demo data.`, error);
    return structuredClone(fallback);
  }
}

function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
  } catch (error) {
    showToast('This browser could not save the latest data. Check storage settings.', true);
    console.error('Local storage could not be updated:', error);
  }
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0
  }).format(amount || 0);
}

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle('error', isError);
  elements.toast.classList.add('show');
  toastTimer = window.setTimeout(() => elements.toast.classList.remove('show'), 3200);
}

function setStatus(message, isError = false) {
  elements.status.lastChild.textContent = ` ${message}`;
  elements.status.classList.toggle('error', isError);
}

function renderDashboard() {
  const today = getLocalDateKey();
  const todaysSales = sales.filter((sale) => sale.dateKey === today);
  const revenue = todaysSales.reduce((sum, sale) => sum + sale.total, 0);
  const itemCount = todaysSales.reduce((sum, sale) => {
    return sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
  }, 0);
  const lowStock = products.filter((product) => product.stock <= product.lowStockAt);

  elements.todayRevenue.textContent = formatCurrency(revenue);
  elements.todayItems.textContent = String(itemCount);
  elements.productCount.textContent = String(products.length);
  elements.lowStockCount.textContent = String(lowStock.length);
  elements.inventorySummary.textContent = `${products.length} products`;
  elements.currentDate.textContent = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(new Date()).toUpperCase();

  renderInventory();
  renderRecentSales();
}

function renderInventory() {
  elements.inventoryList.replaceChildren();
  products.forEach((product) => {
    const row = document.createElement('div');
    row.className = 'inventory-row';

    const emoji = document.createElement('span');
    emoji.className = 'inventory-emoji';
    emoji.textContent = product.emoji;

    const name = document.createElement('div');
    name.className = 'inventory-name';
    const nameText = document.createElement('strong');
    nameText.textContent = product.name;
    const priceText = document.createElement('small');
    priceText.textContent = `${formatCurrency(product.price)} per item`;
    name.append(nameText, priceText);

    const meter = document.createElement('div');
    meter.className = 'stock-meter';
    const fill = document.createElement('span');
    const percentage = Math.max(0, Math.min(100, (product.stock / Math.max(product.stock, 40)) * 100));
    fill.style.width = `${percentage}%`;
    const isLow = product.stock <= product.lowStockAt;
    fill.classList.toggle('low', isLow);
    meter.append(fill);

    const quantity = document.createElement('div');
    quantity.className = `stock-quantity${isLow ? ' low' : ''}`;
    quantity.textContent = `${product.stock} left`;

    row.append(emoji, name, meter, quantity);
    elements.inventoryList.append(row);
  });
}

function renderRecentSales() {
  elements.recentSalesList.replaceChildren();
  if (sales.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'recent-empty';
    empty.textContent = 'No sales recorded yet. Your confirmed sales will appear here.';
    elements.recentSalesList.append(empty);
    return;
  }

  sales.slice(0, 5).forEach((sale) => {
    const row = document.createElement('div');
    row.className = 'recent-item';
    const info = document.createElement('div');
    info.className = 'recent-sale-info';
    const summary = document.createElement('strong');
    summary.textContent = sale.items.map((item) => `${item.quantity} × ${item.name}`).join(', ');
    const time = document.createElement('small');
    time.textContent = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(sale.createdAt));
    const amount = document.createElement('span');
    amount.className = 'recent-amount';
    amount.textContent = formatCurrency(sale.total);
    info.append(summary, time);
    row.append(info, amount);
    elements.recentSalesList.append(row);
  });
}

function normaliseTranscript(text) {
  return String(text)
    .toLocaleLowerCase('en-IN')
    .replace(/[.,!?;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function readNumber(text) {
  const cleaned = text.trim().toLocaleLowerCase('en-IN');
  if (/^\d+$/.test(cleaned)) return Number(cleaned);
  if (Object.hasOwn(NUMBER_WORDS, cleaned)) return NUMBER_WORDS[cleaned];
  return null;
}

function extractQuantity(beforeText, afterText) {
  const numberNames = Object.keys(NUMBER_WORDS).join('|');
  const numberPattern = `(?:\\d+|${numberNames})`;
  const beforeMatch = beforeText.match(new RegExp(`(?:^|\\s)(${numberPattern})\\s*$`, 'iu'));
  if (beforeMatch) return readNumber(beforeMatch[1]);
  const afterMatch = afterText.match(new RegExp(`^\\s*(${numberPattern})(?=\\s|$)`, 'iu'));
  if (afterMatch) return readNumber(afterMatch[1]);
  return null;
}

function findProductMentions(transcript) {
  const text = normaliseTranscript(transcript);
  const mentions = [];

  products.forEach((product) => {
    const aliases = [...product.aliases].sort((a, b) => b.length - a.length);
    let bestMatch = null;
    aliases.forEach((alias) => {
      const normalAlias = normaliseTranscript(alias);
      const index = text.indexOf(normalAlias);
      if (index >= 0 && (!bestMatch || index < bestMatch.index || (index === bestMatch.index && normalAlias.length > bestMatch.alias.length))) {
        bestMatch = { index, alias: normalAlias };
      }
    });

    if (bestMatch) {
      const before = text.slice(Math.max(0, bestMatch.index - 48), bestMatch.index);
      const after = text.slice(bestMatch.index + bestMatch.alias.length, bestMatch.index + bestMatch.alias.length + 20);
      const quantity = extractQuantity(before, after);
      mentions.push({ product, quantity, index: bestMatch.index });
    }
  });

  return mentions.sort((a, b) => a.index - b.index);
}

function buildPendingSale(transcript) {
  const mentions = findProductMentions(transcript);
  if (mentions.length === 0) {
    showToast('I could not find a product name. Try “2 rice packets and 1 oil bottle”.', true);
    setStatus('No products recognised. Please try again.', true);
    return;
  }

  const missingQuantity = mentions.find((mention) => !Number.isInteger(mention.quantity) || mention.quantity < 1);
  if (missingQuantity) {
    showToast(`Please include a quantity for ${missingQuantity.product.name}.`, true);
    setStatus('Quantity unclear. Please type the quantity or try again.', true);
    return;
  }

  const items = mentions.map(({ product, quantity }) => ({
    productId: product.id,
    name: product.name,
    emoji: product.emoji,
    price: product.price,
    quantity
  }));
  pendingSale = { transcript, items };
  renderSaleReview();
  elements.reviewPanel.classList.remove('hidden');
  elements.reviewPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  setStatus('Sale details ready for your review.');
}

function calculatePendingTotal() {
  if (!pendingSale) return 0;
  return pendingSale.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function renderSaleReview() {
  if (!pendingSale) return;
  elements.recognisedText.textContent = pendingSale.transcript;
  elements.reviewRows.replaceChildren();

  pendingSale.items.forEach((item, index) => {
    const row = document.createElement('tr');
    const productCell = document.createElement('td');
    const productLabel = document.createElement('div');
    productLabel.className = 'review-product';
    const emoji = document.createElement('span');
    emoji.className = 'product-emoji';
    emoji.textContent = item.emoji;
    const productSelect = document.createElement('select');
    productSelect.className = 'review-product-select';
    productSelect.setAttribute('aria-label', `Correct product for sale item ${index + 1}`);
    products.forEach((product) => {
      const option = document.createElement('option');
      option.value = product.id;
      option.textContent = product.name;
      option.selected = product.id === item.productId;
      productSelect.append(option);
    });
    productSelect.addEventListener('change', () => {
      const selectedProduct = products.find((product) => product.id === productSelect.value);
      if (!selectedProduct) return;
      pendingSale.items[index] = {
        ...pendingSale.items[index],
        productId: selectedProduct.id,
        name: selectedProduct.name,
        emoji: selectedProduct.emoji,
        price: selectedProduct.price
      };
      renderSaleReview();
    });
    productLabel.append(emoji, productSelect);
    productCell.append(productLabel);

    const priceCell = document.createElement('td');
    priceCell.textContent = formatCurrency(item.price);

    const quantityCell = document.createElement('td');
    const quantityInput = document.createElement('input');
    quantityInput.className = 'quantity-input';
    quantityInput.type = 'number';
    quantityInput.min = '1';
    quantityInput.step = '1';
    quantityInput.value = String(item.quantity);
    quantityInput.setAttribute('aria-label', `Quantity of ${item.name}`);
    quantityInput.addEventListener('change', () => {
      const nextQuantity = Number(quantityInput.value);
      if (!Number.isInteger(nextQuantity) || nextQuantity < 1) {
        quantityInput.value = String(item.quantity);
        showToast('Quantity must be a whole number greater than zero.', true);
        return;
      }
      pendingSale.items[index].quantity = nextQuantity;
      renderSaleReview();
    });
    quantityCell.append(quantityInput);

    const amountCell = document.createElement('td');
    amountCell.className = 'align-right';
    amountCell.textContent = formatCurrency(item.price * item.quantity);

    const removeCell = document.createElement('td');
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'remove-item';
    removeButton.textContent = '×';
    removeButton.setAttribute('aria-label', `Remove ${item.name}`);
    removeButton.addEventListener('click', () => {
      pendingSale.items.splice(index, 1);
      if (pendingSale.items.length === 0) {
        discardPendingSale();
      } else {
        renderSaleReview();
      }
    });
    removeCell.append(removeButton);

    row.append(productCell, priceCell, quantityCell, amountCell, removeCell);
    elements.reviewRows.append(row);
  });

  const insufficient = pendingSale.items.filter((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    return !product || item.quantity > product.stock;
  });
  if (insufficient.length > 0) {
    elements.reviewNote.textContent = insufficient.map((item) => {
      const product = products.find((entry) => entry.id === item.productId);
      return `${item.name}: only ${product ? product.stock : 0} available`;
    }).join(' · ');
    elements.reviewNote.classList.add('warning');
  } else {
    elements.reviewNote.textContent = 'You can change quantities before confirming.';
    elements.reviewNote.classList.remove('warning');
  }

  elements.reviewTotal.textContent = formatCurrency(calculatePendingTotal());
  elements.confirmButton.disabled = insufficient.length > 0 || pendingSale.items.length === 0;
}

function discardPendingSale() {
  pendingSale = null;
  elements.reviewPanel.classList.add('hidden');
  elements.saleText.value = '';
  setStatus('Ready to listen');
}

function confirmSale() {
  if (!pendingSale || pendingSale.items.length === 0) return;
  const invalidItem = pendingSale.items.find((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    return !product || item.quantity > product.stock;
  });
  if (invalidItem) {
    showToast(`Not enough ${invalidItem.name} in stock. Please change the quantity.`, true);
    return;
  }

  const saleItems = pendingSale.items.map((item) => {
    const product = products.find((entry) => entry.id === item.productId);
    product.stock -= item.quantity;
    return {
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      price: product.price,
      lineTotal: product.price * item.quantity
    };
  });
  const total = saleItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const sale = {
    id: `sale_${Date.now()}`,
    createdAt: new Date().toISOString(),
    dateKey: getLocalDateKey(),
    transcript: pendingSale.transcript,
    items: saleItems,
    total
  };

  sales.unshift(sale);
  saveToStorage();
  renderDashboard();
  discardPendingSale();
  const message = `Sale recorded successfully. Total ${formatCurrency(total)}.`;
  showToast(message);
  speakResponse(total);
}

function speakResponse(total) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const isTamil = elements.language.value === 'ta-IN';
  const utterance = new SpeechSynthesisUtterance(isTamil
    ? `விற்பனை வெற்றிகரமாக பதிவு செய்யப்பட்டது. மொத்தம் ${total} ரூபாய்.`
    : `Sale recorded successfully. Your total is ${total} rupees.`);
  utterance.lang = isTamil ? 'ta-IN' : 'en-IN';
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}

function startVoiceRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    setStatus('Voice recognition is not available in this browser. Use the text box below.', true);
    showToast('Try the latest Google Chrome, or type your sale below.', true);
    return;
  }
  if (recognition) {
    try { recognition.stop(); } catch (error) { console.debug('Recognition was already stopped.', error); }
  }

  recognition = new SpeechRecognition();
  recognition.lang = elements.language.value;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  recognition.onstart = () => {
    elements.voiceStage.classList.add('listening');
    elements.micButton.setAttribute('aria-label', 'Listening; click to stop');
    elements.voicePrompt.textContent = 'Listening… speak your sale now';
    elements.voiceHint.textContent = 'Say the quantity and product name clearly.';
    setStatus('Listening to your voice…');
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript.trim();
    elements.saleText.value = transcript;
    buildPendingSale(transcript);
  };

  recognition.onerror = (event) => {
    const messages = {
      'not-allowed': 'Microphone permission was blocked. Allow microphone access in your browser.',
      'no-speech': 'No speech was heard. Please try again in a quieter place.',
      'audio-capture': 'No microphone was found. Check your microphone connection.',
      'network': 'Speech service could not be reached. Try again or type the sale.',
      'language-not-supported': 'This voice language is not supported by the browser.'
    };
    const message = messages[event.error] || `Voice input error: ${event.error}. You can type your sale instead.`;
    setStatus(message, true);
    showToast(message, true);
  };

  recognition.onend = () => {
    elements.voiceStage.classList.remove('listening');
    elements.micButton.setAttribute('aria-label', 'Start voice recording');
    elements.voicePrompt.textContent = 'Tap the microphone and tell us what you sold';
    elements.voiceHint.textContent = 'For example: “I sold 2 rice packets and 1 oil bottle.”';
  };

  try {
    recognition.start();
  } catch (error) {
    setStatus('Could not start the microphone. Please try again.', true);
    showToast('Could not start voice input. Try typing your sale.', true);
    console.error('Speech recognition could not start:', error);
  }
}

function stopVoiceRecognition() {
  if (recognition) {
    try { recognition.stop(); } catch (error) { console.debug('Recognition stop requested.', error); }
  }
}

function handleManualEntry(event) {
  event.preventDefault();
  const transcript = elements.saleText.value.trim();
  if (!transcript) {
    showToast('Enter or speak a sale before reviewing it.', true);
    return;
  }
  buildPendingSale(transcript);
}

function resetDemoData() {
  const confirmed = window.confirm('Reset all demo sales and restore the original product stock?');
  if (!confirmed) return;
  products = structuredClone(DEFAULT_PRODUCTS);
  sales = [];
  pendingSale = null;
  saveToStorage();
  elements.reviewPanel.classList.add('hidden');
  elements.saleText.value = '';
  renderDashboard();
  showToast('Demo data has been reset.');
}

function openExample() {
  if (typeof elements.exampleDialog.showModal === 'function') {
    elements.exampleDialog.showModal();
  } else {
    showToast('Example: I sold 2 rice packets and 1 oil bottle.');
  }
}

function useExample() {
  elements.saleText.value = 'I sold 2 rice packets and 1 oil bottle';
  elements.exampleDialog.close();
  buildPendingSale(elements.saleText.value);
}

function initialiseNavigation() {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.nav-link').forEach((item) => item.classList.remove('active'));
      link.classList.add('active');
    });
  });
}

function initialiseApp() {
  renderDashboard();
  initialiseNavigation();
  elements.micButton.addEventListener('click', () => {
    if (elements.voiceStage.classList.contains('listening')) stopVoiceRecognition();
    else startVoiceRecognition();
  });
  elements.manualForm.addEventListener('submit', handleManualEntry);
  elements.confirmButton.addEventListener('click', confirmSale);
  elements.discardButton.addEventListener('click', discardPendingSale);
  elements.resetButton.addEventListener('click', resetDemoData);
  elements.showExampleButton.addEventListener('click', openExample);
  elements.closeExampleButton.addEventListener('click', () => elements.exampleDialog.close());
  elements.useExampleButton.addEventListener('click', useExample);
  elements.language.addEventListener('change', () => {
    const selected = elements.language.value === 'ta-IN' ? 'Tamil selected. Speak in Tamil.' : 'English selected. Speak in English.';
    setStatus(selected);
  });
}

document.addEventListener('DOMContentLoaded', initialiseApp);
