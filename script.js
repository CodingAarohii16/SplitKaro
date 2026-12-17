/**
 * SplitKaro — Interactive Bill Splitter
 * Pure Vanilla JavaScript (Beginner-friendly, accessible, and responsive)
 */

// ---------------------------------------------------------------------------
// Application State
// ---------------------------------------------------------------------------
const STORAGE_KEY = "splitkaro-color-scheme";
const MAX_PARTICIPANTS = 50;

const state = {
  currency: "₹",
  splitMode: "equal",
  participants: [
    { id: 1, name: "Friend 1", customAmount: "" },
    { id: 2, name: "Friend 2", customAmount: "" }
  ],
  nextId: 3,
  lastSummary: null
};

// ---------------------------------------------------------------------------
// DOM Elements
// ---------------------------------------------------------------------------
const elements = {
  themeToggle: document.getElementById("theme-toggle"),
  themeLabel: document.querySelector(".theme-label"),
  colorSchemeMeta: document.querySelector('meta[name="color-scheme"]'),
  trySampleBtn: document.getElementById("try-sample-btn"),

  form: document.getElementById("split-form"),
  currencySelect: document.getElementById("currency-select"),
  currencyPrefix: document.getElementById("currency-prefix"),
  billAmount: document.getElementById("bill-amount"),
  peopleCount: document.getElementById("people-count"),

  includeTaxTip: document.getElementById("include-tax-tip"),
  taxTipFields: document.getElementById("tax-tip-fields"),
  gstPercent: document.getElementById("gst-percent"),
  tipPercent: document.getElementById("tip-percent"),
  liveGrandTotal: document.getElementById("live-grand-total"),
  presetChips: document.querySelectorAll(".chip"),

  splitModeRadios: document.querySelectorAll('input[name="splitMode"]'),
  friendNameInput: document.getElementById("friend-name-input"),
  addFriendBtn: document.getElementById("add-friend-btn"),
  addFriendError: document.getElementById("add-friend-error"),
  participantCountBadge: document.getElementById("participant-count-badge"),
  participantsList: document.getElementById("participants-list"),

  unequalHelperBar: document.getElementById("unequal-helper-bar"),
  unequalStatus: document.getElementById("unequal-status"),
  splitEvenlyFillBtn: document.getElementById("split-evenly-fill-btn"),
  unequalError: document.getElementById("unequal-error"),

  resetBtn: document.getElementById("reset-btn"),
  copySummaryBtn: document.getElementById("copy-summary-btn"),
  feedbackBanner: document.getElementById("feedback-banner"),
  summaryEmpty: document.getElementById("summary-empty"),
  summaryResults: document.getElementById("summary-results"),
  summaryGrandTotal: document.getElementById("summary-grand-total"),
  summaryModeBadge: document.getElementById("summary-mode-badge"),
  summaryBaseBill: document.getElementById("summary-base-bill"),
  summaryGstLabel: document.getElementById("summary-gst-label"),
  summaryGstAmount: document.getElementById("summary-gst-amount"),
  summaryTipLabel: document.getElementById("summary-tip-label"),
  summaryTipAmount: document.getElementById("summary-tip-amount"),
  sharesGrid: document.getElementById("shares-grid"),
  srAnnouncer: document.getElementById("sr-announcer")
};

// ---------------------------------------------------------------------------
// Formatting & Calculation Helpers
// ---------------------------------------------------------------------------

/** Round a number to 2 decimal places safely. */
function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Format a number with the selected currency symbol. */
function formatMoney(amount, currency = state.currency) {
  const safeValue = Number.isFinite(amount) ? amount : 0;
  return `${currency}${safeValue.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

/** Announce brief status messages for screen readers. */
function announce(message) {
  elements.srAnnouncer.textContent = "";
  setTimeout(() => {
    elements.srAnnouncer.textContent = message;
  }, 60);
}

/** Read current bill, GST, tip, and grand total values. */
function getBillBreakdown() {
  const baseBill = parseFloat(elements.billAmount.value) || 0;
  const extrasEnabled = elements.includeTaxTip.checked;
  const gstRate = extrasEnabled ? (parseFloat(elements.gstPercent.value) || 0) : 0;
  const tipRate = extrasEnabled ? (parseFloat(elements.tipPercent.value) || 0) : 0;

  const gstAmount = roundMoney(baseBill * (gstRate / 100));
  const tipAmount = roundMoney(baseBill * (tipRate / 100));
  const grandTotal = roundMoney(baseBill + gstAmount + tipAmount);

  return { baseBill, gstRate, tipRate, gstAmount, tipAmount, grandTotal };
}

// ---------------------------------------------------------------------------
// Light / Dark Theme Management
// ---------------------------------------------------------------------------

/** Determine the active rendered scheme ("light" or "dark"). */
function getSystemScheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getRenderedScheme() {
  const metaValue = elements.colorSchemeMeta.content;
  if (metaValue === "light" || metaValue === "dark") {
    return metaValue;
  }
  return getSystemScheme();
}

/** Sync theme button accessible text and label with the active scheme. */
function updateThemeToggleUI() {
  const active = getRenderedScheme();
  const next = active === "dark" ? "light" : "dark";
  elements.themeToggle.setAttribute("aria-label", `Switch to ${next} mode`);
  elements.themeToggle.setAttribute("aria-pressed", String(active === "dark"));
  elements.themeLabel.textContent = active === "dark" ? "Light" : "Dark";
}

/** Apply a stored scheme or revert to system default. */
function applyStoredScheme(scheme) {
  elements.colorSchemeMeta.content = scheme === "light" || scheme === "dark" ? scheme : "light dark";
  updateThemeToggleUI();
}

function initThemeToggle() {
  updateThemeToggleUI();

  elements.themeToggle.addEventListener("click", () => {
    const targetScheme = getRenderedScheme() === "dark" ? "light" : "dark";
    const systemScheme = getSystemScheme();

    try {
      if (targetScheme === systemScheme) {
        localStorage.removeItem(STORAGE_KEY);
        applyStoredScheme(null);
      } else {
        localStorage.setItem(STORAGE_KEY, targetScheme);
        applyStoredScheme(targetScheme);
      }
    } catch {
      applyStoredScheme(targetScheme);
    }
  });

  // Stay in sync with OS changes when following system default
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", updateThemeToggleUI);

  // Stay in sync across browser tabs
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      applyStoredScheme(event.newValue);
    }
  });
}

// ---------------------------------------------------------------------------
// Validation Helpers
// ---------------------------------------------------------------------------

/** Set or clear validation state on an input field and link its error message. */
function setFieldError(input, isError, customMessage) {
  const errorId = input.dataset.error;
  const errorEl = errorId ? document.getElementById(errorId) : null;

  input.classList.toggle("is-invalid", isError);
  input.setAttribute("aria-invalid", isError ? "true" : "false");

  if (errorEl) {
    if (customMessage) {
      errorEl.textContent = `⚠ ${customMessage}`;
    }
    errorEl.classList.toggle("visible", isError);
    if (isError) {
      input.setAttribute("aria-describedby", errorId);
    } else {
      input.removeAttribute("aria-describedby");
    }
  }
}

function showInlineError(el, message) {
  el.textContent = message ? `⚠ ${message}` : "";
  el.classList.toggle("visible", Boolean(message));
}

function showFeedbackBanner(message) {
  elements.feedbackBanner.textContent = message;
  elements.feedbackBanner.hidden = false;
}

function hideFeedbackBanner() {
  elements.feedbackBanner.hidden = true;
  elements.feedbackBanner.textContent = "";
}

// ---------------------------------------------------------------------------
// Participants Management
// ---------------------------------------------------------------------------

/** Resize participants list to match the People Count input. */
function syncParticipantsCount(targetCount) {
  const count = Math.max(1, Math.min(MAX_PARTICIPANTS, targetCount));
  while (state.participants.length < count) {
    state.participants.push({
      id: state.nextId++,
      name: `Friend ${state.participants.length + 1}`,
      customAmount: ""
    });
  }
  if (state.participants.length > count) {
    state.participants.length = count;
  }
  elements.peopleCount.value = String(state.participants.length);
  renderParticipants();
}

/** Add a new friend by name. */
function addFriend() {
  const rawName = elements.friendNameInput.value.trim();
  if (!rawName) {
    showInlineError(elements.addFriendError, "Please enter a friend's name before adding.");
    elements.friendNameInput.classList.add("is-invalid");
    elements.friendNameInput.focus();
    return;
  }

  if (state.participants.length >= MAX_PARTICIPANTS) {
    showInlineError(elements.addFriendError, `Maximum ${MAX_PARTICIPANTS} participants allowed.`);
    return;
  }

  showInlineError(elements.addFriendError, "");
  elements.friendNameInput.classList.remove("is-invalid");

  state.participants.push({
    id: state.nextId++,
    name: rawName,
    customAmount: ""
  });

  elements.friendNameInput.value = "";
  elements.peopleCount.value = String(state.participants.length);
  renderParticipants();
  elements.friendNameInput.focus();
  announce(`${rawName} added to the split.`);
}

/** Remove a participant by ID (keeps at least 1 participant). */
function removeParticipant(id) {
  if (state.participants.length <= 1) return;
  const target = state.participants.find((p) => p.id === id);
  state.participants = state.participants.filter((p) => p.id !== id);
  elements.peopleCount.value = String(state.participants.length);
  renderParticipants();
  if (target) {
    announce(`${target.name} removed.`);
  }
}

/** Update the live Grand Total badge and Unequal Split status indicator. */
function updateLiveTotals() {
  const { grandTotal } = getBillBreakdown();
  elements.liveGrandTotal.textContent = `Grand Total: ${formatMoney(grandTotal)}`;

  if (state.splitMode === "unequal") {
    const assignedSum = roundMoney(
      state.participants.reduce((sum, p) => sum + (parseFloat(p.customAmount) || 0), 0)
    );
    const diff = roundMoney(grandTotal - assignedSum);

    elements.unequalStatus.classList.remove("balanced", "mismatch");
    if (grandTotal > 0 && Math.abs(diff) <= 0.01) {
      elements.unequalStatus.textContent = `Assigned: ${formatMoney(assignedSum)} / ${formatMoney(grandTotal)} (Matched!)`;
      elements.unequalStatus.classList.add("balanced");
      showInlineError(elements.unequalError, "");
    } else if (diff > 0.01) {
      elements.unequalStatus.textContent = `Assigned: ${formatMoney(assignedSum)} / ${formatMoney(grandTotal)} (${formatMoney(diff)} left)`;
      elements.unequalStatus.classList.add("mismatch");
    } else if (diff < -0.01) {
      elements.unequalStatus.textContent = `Assigned: ${formatMoney(assignedSum)} / ${formatMoney(grandTotal)} (${formatMoney(Math.abs(diff))} over)`;
      elements.unequalStatus.classList.add("mismatch");
    } else {
      elements.unequalStatus.textContent = `Assigned: ${formatMoney(assignedSum)} / ${formatMoney(grandTotal)}`;
    }
  }
}

/** Fill unequal shares evenly across all participants as a starting point. */
function fillUnequalEvenly() {
  const { grandTotal } = getBillBreakdown();
  const count = state.participants.length;
  if (count === 0) return;

  const baseShare = Math.floor((grandTotal / count) * 100) / 100;
  let remainderCents = Math.round((grandTotal - baseShare * count) * 100);

  state.participants.forEach((person) => {
    let share = baseShare;
    if (remainderCents > 0) {
      share = roundMoney(share + 0.01);
      remainderCents -= 1;
    }
    person.customAmount = share.toFixed(2);
  });

  renderParticipants();
  showInlineError(elements.unequalError, "");
}

/** Render the dynamic participant rows safely using DOM methods. */
function renderParticipants() {
  const list = elements.participantsList;
  list.innerHTML = "";

  const count = state.participants.length;
  elements.participantCountBadge.textContent = count === 1 ? "1 friend" : `${count} friends`;
  elements.unequalHelperBar.hidden = state.splitMode !== "unequal";

  state.participants.forEach((person, index) => {
    const li = document.createElement("li");
    li.className = "participant-item";

    const avatar = document.createElement("span");
    avatar.className = "participant-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = (person.name.trim()[0] || "?").toUpperCase();

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "participant-name-input";
    nameInput.value = person.name;
    nameInput.maxLength = 40;
    nameInput.placeholder = `Friend ${index + 1}`;
    nameInput.setAttribute("aria-label", `Name for participant ${index + 1}`);

    nameInput.addEventListener("input", (event) => {
      person.name = event.target.value;
      avatar.textContent = (person.name.trim()[0] || "?").toUpperCase();
      nameInput.classList.remove("is-invalid");
    });

    nameInput.addEventListener("blur", () => {
      if (!person.name.trim()) {
        person.name = `Friend ${index + 1}`;
        nameInput.value = person.name;
        avatar.textContent = person.name[0].toUpperCase();
      }
    });

    li.append(avatar, nameInput);

    if (state.splitMode === "unequal") {
      const amountWrap = document.createElement("div");
      amountWrap.className = "participant-amount-wrap";

      const prefix = document.createElement("span");
      prefix.className = "input-prefix";
      prefix.setAttribute("aria-hidden", "true");
      prefix.textContent = state.currency;

      const amountInput = document.createElement("input");
      amountInput.type = "number";
      amountInput.className = "participant-amount-input";
      amountInput.min = "0";
      amountInput.step = "0.01";
      amountInput.inputMode = "decimal";
      amountInput.placeholder = "0.00";
      amountInput.value = person.customAmount;
      amountInput.setAttribute("aria-label", `Custom amount for ${person.name}`);

      amountInput.addEventListener("input", (event) => {
        person.customAmount = event.target.value;
        amountInput.classList.remove("is-invalid");
        updateLiveTotals();
      });

      amountWrap.append(prefix, amountInput);
      li.appendChild(amountWrap);
    }

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "remove-friend-btn";
    removeBtn.disabled = count <= 1;
    removeBtn.setAttribute("aria-label", `Remove ${person.name}`);
    removeBtn.title = count <= 1 ? "At least 1 participant is required" : `Remove ${person.name}`;
    removeBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 6 6 18M6 6l12 12"/>
      </svg>
    `;

    removeBtn.addEventListener("click", () => removeParticipant(person.id));
    li.appendChild(removeBtn);

    list.appendChild(li);
  });

  updateLiveTotals();
}

// ---------------------------------------------------------------------------
// Split Calculation & Validation
// ---------------------------------------------------------------------------

/** Validate all calculator inputs before computing the split. */
function validateForm() {
  let firstInvalidEl = null;

  const billVal = parseFloat(elements.billAmount.value);
  const billInvalid = !Number.isFinite(billVal) || billVal <= 0;
  setFieldError(elements.billAmount, billInvalid);
  if (billInvalid && !firstInvalidEl) firstInvalidEl = elements.billAmount;

  const peopleVal = Number(elements.peopleCount.value);
  const peopleInvalid = !Number.isInteger(peopleVal) || peopleVal < 1 || peopleVal > MAX_PARTICIPANTS;
  setFieldError(elements.peopleCount, peopleInvalid);
  if (peopleInvalid && !firstInvalidEl) firstInvalidEl = elements.peopleCount;

  if (elements.includeTaxTip.checked) {
    const gstVal = parseFloat(elements.gstPercent.value);
    const gstInvalid = !Number.isFinite(gstVal) || gstVal < 0 || gstVal > 100;
    setFieldError(elements.gstPercent, gstInvalid);
    if (gstInvalid && !firstInvalidEl) firstInvalidEl = elements.gstPercent;

    const tipVal = parseFloat(elements.tipPercent.value);
    const tipInvalid = !Number.isFinite(tipVal) || tipVal < 0 || tipVal > 100;
    setFieldError(elements.tipPercent, tipInvalid);
    if (tipInvalid && !firstInvalidEl) firstInvalidEl = elements.tipPercent;
  } else {
    setFieldError(elements.gstPercent, false);
    setFieldError(elements.tipPercent, false);
  }

  if (state.splitMode === "unequal" && !billInvalid) {
    const { grandTotal } = getBillBreakdown();
    const amountInputs = elements.participantsList.querySelectorAll(".participant-amount-input");
    let hasNegative = false;

    state.participants.forEach((person, idx) => {
      const val = parseFloat(person.customAmount);
      const isInvalidAmount = person.customAmount === "" || !Number.isFinite(val) || val < 0;
      if (amountInputs[idx]) {
        amountInputs[idx].classList.toggle("is-invalid", isInvalidAmount);
      }
      if (isInvalidAmount) {
        hasNegative = true;
        if (!firstInvalidEl && amountInputs[idx]) firstInvalidEl = amountInputs[idx];
      }
    });

    if (hasNegative) {
      showInlineError(
        elements.unequalError,
        "Please enter a valid non-negative amount for every participant (or click Fill Evenly)."
      );
    } else {
      const assignedSum = roundMoney(
        state.participants.reduce((sum, p) => sum + (parseFloat(p.customAmount) || 0), 0)
      );
      const diff = roundMoney(grandTotal - assignedSum);

      if (Math.abs(diff) > 0.01) {
        showInlineError(
          elements.unequalError,
          `Custom amounts total ${formatMoney(assignedSum)}, which must match the Grand Total of ${formatMoney(grandTotal)}.`
        );
        if (!firstInvalidEl && amountInputs[0]) firstInvalidEl = amountInputs[0];
      } else {
        showInlineError(elements.unequalError, "");
      }
    }
  } else {
    showInlineError(elements.unequalError, "");
  }

  if (firstInvalidEl) {
    firstInvalidEl.focus();
    announce("Please fix the highlighted errors before calculating.");
    return false;
  }

  return true;
}

/** Calculate individual shares and render the Expense Summary cards. */
function calculateAndRender() {
  if (!validateForm()) return;

  const breakdown = getBillBreakdown();
  const count = state.participants.length;
  let shares = [];

  if (state.splitMode === "equal") {
    const baseShare = Math.floor((breakdown.grandTotal / count) * 100) / 100;
    let remainderCents = Math.round((breakdown.grandTotal - baseShare * count) * 100);

    shares = state.participants.map((person) => {
      let amount = baseShare;
      if (remainderCents > 0) {
        amount = roundMoney(amount + 0.01);
        remainderCents -= 1;
      }
      return { name: person.name.trim() || "Friend", amount };
    });
  } else {
    shares = state.participants.map((person) => ({
      name: person.name.trim() || "Friend",
      amount: roundMoney(parseFloat(person.customAmount) || 0)
    }));
  }

  state.lastSummary = {
    ...breakdown,
    currency: state.currency,
    splitMode: state.splitMode,
    shares
  };

  renderSummary(state.lastSummary);

  const summaryMessage =
    state.splitMode === "equal"
      ? `🎉 All sorted! ${formatMoney(breakdown.grandTotal)} split equally across ${count} ${count === 1 ? "person" : "friends"} (~${formatMoney(breakdown.grandTotal / count)} each).`
      : `🎉 All sorted! Custom split of ${formatMoney(breakdown.grandTotal)} calculated across ${count} ${count === 1 ? "person" : "friends"}.`;

  showFeedbackBanner(summaryMessage);
  announce(summaryMessage);
}

/** Render the Expense Summary panel cards. */
function renderSummary(summary) {
  elements.summaryEmpty.hidden = true;
  elements.summaryResults.hidden = false;
  elements.copySummaryBtn.hidden = false;

  elements.summaryGrandTotal.textContent = formatMoney(summary.grandTotal, summary.currency);
  elements.summaryModeBadge.textContent =
    summary.splitMode === "equal" ? "Equal Split" : "Unequal Split";
  elements.summaryBaseBill.textContent = formatMoney(summary.baseBill, summary.currency);
  elements.summaryGstLabel.textContent = `GST (${summary.gstRate}%)`;
  elements.summaryGstAmount.textContent = formatMoney(summary.gstAmount, summary.currency);
  elements.summaryTipLabel.textContent = `Tip (${summary.tipRate}%)`;
  elements.summaryTipAmount.textContent = formatMoney(summary.tipAmount, summary.currency);

  elements.sharesGrid.innerHTML = "";

  summary.shares.forEach((share) => {
    const percent = summary.grandTotal > 0 ? (share.amount / summary.grandTotal) * 100 : 0;

    const card = document.createElement("article");
    card.className = "share-card";

    const top = document.createElement("div");
    top.className = "share-card-top";

    const avatar = document.createElement("span");
    avatar.className = "participant-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = (share.name[0] || "?").toUpperCase();

    const name = document.createElement("h4");
    name.className = "share-card-name";
    name.textContent = share.name;

    top.append(avatar, name);

    const bottom = document.createElement("div");
    bottom.className = "share-card-bottom";

    const amount = document.createElement("span");
    amount.className = "share-card-amount";
    amount.textContent = formatMoney(share.amount, summary.currency);

    const pct = document.createElement("span");
    pct.className = "share-card-percent";
    pct.textContent = `${percent.toFixed(1)}%`;

    bottom.append(amount, pct);
    card.append(top, bottom);
    elements.sharesGrid.appendChild(card);
  });
}

// ---------------------------------------------------------------------------
// Actions: Copy Summary, Sample Data, Reset
// ---------------------------------------------------------------------------

async function copySummaryToClipboard() {
  if (!state.lastSummary) return;
  const s = state.lastSummary;
  const lines = [
    `SplitKaro Expense Summary (${s.splitMode === "equal" ? "Equal" : "Unequal"} Split)`,
    `Base Bill: ${formatMoney(s.baseBill, s.currency)}`,
    `GST (${s.gstRate}%): ${formatMoney(s.gstAmount, s.currency)}`,
    `Tip (${s.tipRate}%): ${formatMoney(s.tipAmount, s.currency)}`,
    `Grand Total: ${formatMoney(s.grandTotal, s.currency)}`,
    "",
    "Individual Contributions:",
    ...s.shares.map((item) => `- ${item.name}: ${formatMoney(item.amount, s.currency)}`)
  ];
  const text = lines.join("\n");

  try {
    await navigator.clipboard.writeText(text);
    showFeedbackBanner("📋 Summary copied to clipboard! Ready to paste in your group chat.");
  } catch {
    // Fallback for restricted/file:// contexts
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    document.execCommand("copy");
    helper.remove();
    showFeedbackBanner("📋 Summary copied to clipboard!");
  }
}

function loadSampleDinner() {
  elements.currencySelect.value = "₹";
  state.currency = "₹";
  elements.currencyPrefix.textContent = "₹";

  elements.billAmount.value = "2139.13";
  elements.includeTaxTip.checked = true;
  elements.taxTipFields.hidden = false;
  elements.gstPercent.value = "5";
  elements.tipPercent.value = "10";
  syncActiveChips();

  state.splitMode = "equal";
  document.querySelector('input[name="splitMode"][value="equal"]').checked = true;

  state.participants = [
    { id: 1, name: "Aarohi", customAmount: "" },
    { id: 2, name: "Rohan", customAmount: "" },
    { id: 3, name: "Meera", customAmount: "" }
  ];
  state.nextId = 4;
  elements.peopleCount.value = "3";

  renderParticipants();
  calculateAndRender();
  document.getElementById("calculator").scrollIntoView({ behavior: "smooth" });
}

function resetAll() {
  elements.form.reset();
  state.currency = "₹";
  elements.currencyPrefix.textContent = "₹";
  elements.taxTipFields.hidden = true;
  elements.gstPercent.value = "5";
  elements.tipPercent.value = "10";
  syncActiveChips();

  state.splitMode = "equal";
  state.participants = [
    { id: 1, name: "Friend 1", customAmount: "" },
    { id: 2, name: "Friend 2", customAmount: "" }
  ];
  state.nextId = 3;
  state.lastSummary = null;
  elements.peopleCount.value = "2";

  setFieldError(elements.billAmount, false);
  setFieldError(elements.peopleCount, false);
  setFieldError(elements.gstPercent, false);
  setFieldError(elements.tipPercent, false);
  showInlineError(elements.addFriendError, "");
  showInlineError(elements.unequalError, "");
  elements.friendNameInput.classList.remove("is-invalid");

  elements.summaryResults.hidden = true;
  elements.summaryEmpty.hidden = false;
  elements.copySummaryBtn.hidden = true;

  renderParticipants();
  showFeedbackBanner("✨ Everything has been reset! Start a fresh bill split anytime.");
  announce("Calculator reset.");
}

function syncActiveChips() {
  elements.presetChips.forEach((chip) => {
    const targetInput = chip.dataset.target === "gst" ? elements.gstPercent : elements.tipPercent;
    chip.classList.toggle("active", targetInput.value === chip.dataset.value);
  });
}

// ---------------------------------------------------------------------------
// Event Wiring & Initialization
// ---------------------------------------------------------------------------

function initEventListeners() {
  elements.currencySelect.addEventListener("change", (event) => {
    state.currency = event.target.value;
    elements.currencyPrefix.textContent = state.currency;
    renderParticipants();
    if (state.lastSummary) {
      state.lastSummary.currency = state.currency;
      renderSummary(state.lastSummary);
    }
  });

  elements.billAmount.addEventListener("input", () => {
    setFieldError(elements.billAmount, false);
    updateLiveTotals();
  });

  elements.billAmount.addEventListener("blur", () => {
    const val = parseFloat(elements.billAmount.value);
    if (elements.billAmount.value !== "" && (!Number.isFinite(val) || val <= 0)) {
      setFieldError(elements.billAmount, true);
    }
  });

  elements.peopleCount.addEventListener("input", () => {
    const count = Number(elements.peopleCount.value);
    if (Number.isInteger(count) && count >= 1 && count <= MAX_PARTICIPANTS) {
      setFieldError(elements.peopleCount, false);
      syncParticipantsCount(count);
    }
  });

  elements.peopleCount.addEventListener("blur", () => {
    const count = Number(elements.peopleCount.value);
    if (!Number.isInteger(count) || count < 1 || count > MAX_PARTICIPANTS) {
      setFieldError(elements.peopleCount, true);
    }
  });

  elements.includeTaxTip.addEventListener("change", () => {
    elements.taxTipFields.hidden = !elements.includeTaxTip.checked;
    updateLiveTotals();
  });

  [elements.gstPercent, elements.tipPercent].forEach((input) => {
    input.addEventListener("input", () => {
      setFieldError(input, false);
      syncActiveChips();
      updateLiveTotals();
    });
  });

  elements.presetChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const targetInput = chip.dataset.target === "gst" ? elements.gstPercent : elements.tipPercent;
      targetInput.value = chip.dataset.value;
      setFieldError(targetInput, false);
      syncActiveChips();
      updateLiveTotals();
    });
  });

  elements.splitModeRadios.forEach((radio) => {
    radio.addEventListener("change", (event) => {
      state.splitMode = event.target.value;
      showInlineError(elements.unequalError, "");
      renderParticipants();
    });
  });

  elements.addFriendBtn.addEventListener("click", addFriend);

  elements.friendNameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      addFriend();
    }
  });

  elements.friendNameInput.addEventListener("input", () => {
    showInlineError(elements.addFriendError, "");
    elements.friendNameInput.classList.remove("is-invalid");
  });

  elements.splitEvenlyFillBtn.addEventListener("click", fillUnequalEvenly);

  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    calculateAndRender();
  });

  elements.resetBtn.addEventListener("click", resetAll);
  elements.copySummaryBtn.addEventListener("click", copySummaryToClipboard);
  elements.trySampleBtn.addEventListener("click", loadSampleDinner);
}

// Initialize app
initThemeToggle();
syncActiveChips();
renderParticipants();
initEventListeners();
