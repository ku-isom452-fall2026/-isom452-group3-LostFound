"use strict";

// Shared by all pages. data.js supplies the sample items and categories.
const byId = id => document.getElementById(id);
const grid = byId("itemsContainer");
const searchInput = byId("searchInput");
const categoryFilter = byId("categoryFilter");
const details = byId("detailsView");
let reports = [];

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  // Check the date again because JavaScript can roll February 30 into March.
  const date = new Date(value + "T00:00:00Z");
  return !isNaN(date) && date.toISOString().slice(0, 10) === value;
}

function validReport(item) {
  if (!item || typeof item.id !== "string" || !/^user-[\w-]+$/.test(item.id)) return false;
  if (!["lost", "found"].includes(item.type) || !categories.includes(item.category)) return false;
  const fields = [item.name, item.location, item.description];
  if (!fields.every(text => typeof text === "string" && text.trim())) return false;
  if (!validDate(item.date) || (item.email && typeof item.email !== "string")) return false;
  if (!item.image) return true;
  const imagePattern = /^data:image\/(jpeg|png|webp);base64,/;
  return typeof item.image === "string" && imagePattern.test(item.image);
}

// Browser storage
function readReports() {
  let stored;
  try {
    stored = localStorage.getItem(storageKey);
  } catch {
    const error = "Browser storage is blocked. Enable site storage to view or save your reports.";
    return { items: [], error };
  }

  try {
    const saved = stored === null ? [] : JSON.parse(stored);
    if (!Array.isArray(saved)) throw new Error("Expected an array of reports.");
    const items = saved.filter(validReport).map(item => ({ ...item, userAdded: true }));
    const ids = new Set(items.map(item => item.id));
    // Keep readable reports visible, but block writes if data is damaged.
    const damaged = items.length !== saved.length || ids.size !== items.length;
    const error = damaged
      ? "Some saved reports are damaged. Changes are paused to protect the remaining data."
      : "";
    return { items, error };
  } catch {
    const error = "Saved reports could not be read. Use a fresh browser profile to try the demo.";
    return { items: [], error };
  }
}

function changeReports(update) {
  // Read again in case another tab has saved a report.
  const { items, error } = readReports();
  if (error) return error;
  try {
    localStorage.setItem(storageKey, JSON.stringify(update(items)));
    return "";
  } catch (saveError) {
    if (saveError.name === "QuotaExceededError") {
      return "Storage is full. Remove the photo or delete an old report and try again.";
    }
    return "Your browser could not save this change. " +
      "Check your site storage settings and try again.";
  }
}

// Cards and details share the same photo and date formats.
function showPhoto(image, item, viewButton) {
  function showPlaceholder() {
    image.onerror = null;
    image.src = noPhoto;
    image.alt = "No photo available";
    image.classList.add("placeholder-photo");
    if (viewButton) viewButton.hidden = true;
  }
  if (!item.image) return showPlaceholder();
  if (viewButton) viewButton.hidden = false;
  image.classList.remove("placeholder-photo");
  image.onerror = showPlaceholder;
  image.alt = item.userAdded ? "Photo of " + item.name : item.alt;
  image.src = item.image;
}

function showDate(element, value, month) {
  const date = new Date(value + "T00:00:00Z");
  element.dateTime = value;
  element.textContent = date.toLocaleDateString("en-US", {
    year: "numeric", month, day: "numeric", timeZone: "UTC"
  });
}

// Lost Items and Found Items
function filterQuery(keyword, category) {
  const params = new URLSearchParams();
  if (keyword) params.set("q", keyword);
  if (categories.includes(category)) params.set("category", category);
  return params.size ? "?" + params.toString() : "";
}

function createCard(item, query) {
  const card = byId("cardTemplate").content.firstElementChild.cloneNode(true);
  showPhoto(card.querySelector("img"), item);
  card.querySelector(".local-label").hidden = !item.userAdded;
  card.querySelector("h2").textContent = item.name;
  card.querySelector(".category").textContent = item.category;
  card.querySelector(".meta span").textContent = item.location;
  card.querySelector(".summary").textContent = item.description;
  showDate(card.querySelector("time"), item.date, "short");
  const link = card.querySelector("a");
  link.href = `item-details.html${query}#${item.id}`;
  link.setAttribute("aria-label", "View details for " + item.name);
  return card;
}

function filterItems() {
  const type = grid.dataset.type;
  const category = categoryFilter.value;
  const search = searchInput.value.trim();
  const keyword = search.toLowerCase();
  const query = filterQuery(search, category);
  const items = reports.filter(item => item.type === type);
  const matches = items.filter(item => {
    if (category !== "all" && item.category !== category) return false;
    const fields = [item.name, item.location, item.description];
    return fields.some(text => text.toLowerCase().includes(keyword));
  });

  grid.replaceChildren(...matches.map(item => createCard(item, query)));
  byId("resultsCount").textContent = `Showing ${matches.length} of ${items.length} ${type} reports`;
  byId("noResults").hidden = matches.length > 0;
  return query;
}

function updateFilters() {
  const query = filterItems();
  // Only update history on a server. Direct file links keep their original URL.
  if (location.protocol !== "file:") history.replaceState(null, "", location.pathname + query);
}

function setupList() {
  const params = new URLSearchParams(location.search);
  searchInput.value = (params.get("q") || "").slice(0, 100);
  const category = params.get("category");
  if (categories.includes(category)) categoryFilter.value = category;
  searchInput.addEventListener("input", updateFilters);
  categoryFilter.addEventListener("change", updateFilters);
  byId("clearFiltersBtn").addEventListener("click", () => {
    searchInput.value = "";
    categoryFilter.value = "all";
    updateFilters();
    searchInput.focus();
  });
}

// Item Details
function showItemInfo(item, listUrl) {
  const type = item.type === "lost" ? "Lost" : "Found";
  const [breadcrumb, backLink] = details.querySelectorAll(".list-link");
  breadcrumb.href = listUrl;
  breadcrumb.textContent = type + " Items";
  backLink.href = listUrl;
  backLink.querySelector("span").textContent = "Back to " + type + " Items";
  byId("statusBadge").className = "status " + item.type;
  byId("statusBadge").textContent = type;
  details.querySelector("h1").textContent = item.name;
  byId("category").textContent = item.category;
  byId("location").textContent = item.location;
  showDate(details.querySelector("time"), item.date, "long");
  byId("contact").hidden = !item.email;
  byId("contactLabel").hidden = !item.email;
  byId("contact").textContent = item.email || "";
  byId("description").textContent = item.description;
}

function setupDeleteButton(item, listUrl) {
  const button = byId("deleteReport");
  const errorBox = byId("deleteError");
  errorBox.textContent = "";
  button.hidden = !item.userAdded;
  button.onclick = () => {
    if (!item.userAdded || !confirm(`Delete "${item.name}" from this browser?`)) return;
    const error = changeReports(items => items.filter(saved => saved.id !== item.id));
    if (error) errorBox.textContent = error;
    else location.replace(listUrl);
  };
}

function showDetails() {
  const params = new URLSearchParams(location.search);
  const id = location.hash.slice(1) || params.get("id");
  const item = reports.find(report => report.id === id);
  const dialog = byId("photoDialog");
  if (dialog.open) dialog.close();
  details.hidden = !item;
  byId("detailsFallback").hidden = Boolean(item);
  document.title = (item ? item.name : "Item Details") + " | Campus Lost & Found KU";
  if (!item) {
    byId("detailsFallbackText").textContent = id
      ? "This report could not be found. Check the link or choose another report."
      : "Choose a report from either list to see its details.";
    return;
  }

  const listUrl = item.type + ".html" + filterQuery(params.get("q"), params.get("category"));
  showItemInfo(item, listUrl);
  const photo = details.querySelector("img");
  const viewButton = byId("viewPhoto");
  showPhoto(photo, item, viewButton);
  viewButton.onclick = () => {
    const largePhoto = dialog.querySelector("img");
    largePhoto.src = photo.src;
    largePhoto.alt = photo.alt;
    dialog.showModal();
  };
  setupDeleteButton(item, listUrl);
}

// Page setup and updates
function refreshReports() {
  const { items, error } = readReports();
  const notice = byId("storageNotice");
  notice.textContent = error;
  notice.hidden = !error;
  reports = items.concat(sampleItems);
  if (grid) filterItems();
  if (details) showDetails();
  const stats = byId("statsText");
  if (stats) {
    const lost = reports.filter(item => item.type === "lost").length;
    const counts = `${lost} lost  ·  ${reports.length - lost} found`;
    stats.textContent = `${counts}  ·  ${reports.length} reports in this browser`;
  }
}

for (const select of document.querySelectorAll("#categoryFilter, #itemCategory")) {
  for (const category of categories) select.add(new Option(category, category));
}
if (grid) setupList();
if (details) {
  window.addEventListener("hashchange", showDetails);
  // Preserve the report ID when the keyboard skip link moves focus.
  document.querySelector(".skip").addEventListener("click", event => {
    event.preventDefault();
    byId("main").focus();
  });
}
byId("quickSearch")?.addEventListener("shown.bs.collapse", () => byId("homeQuery").focus());
refreshReports();
window.addEventListener("pageshow", event => {
  if (event.persisted) refreshReports();
});
window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) refreshReports();
});
