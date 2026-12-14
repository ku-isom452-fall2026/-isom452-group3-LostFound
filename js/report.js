"use strict";

// report.html uses the shared helpers from script.js.
const form = byId("reportForm");
const fields = Array.from(form.querySelectorAll(".form-control, .form-select"));
const submitButton = form.querySelector("[type=submit]");
const dateInput = byId("itemDate");
const description = byId("itemDescription");
const photoInput = byId("itemPhoto");
const preview = byId("photoPreview");
const removePhoto = byId("removePhoto");
const feedback = byId("formAlert");
const touched = new Set();
let photoData = "";
let photoError = "";
let photoVersion = 0;

function today() {
  // Use the local calendar date for the form.
  const now = new Date();
  const parts = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
  return parts.map(part => String(part).padStart(2, "0")).join("-");
}

function updateHints() {
  byId("dateType").textContent = form.elements.reportType.value;
  byId("descriptionCounter").textContent = description.value.length + " / 300 characters";
}

function showMessage(kind, message) {
  feedback.className = "alert alert-" + kind;
  feedback.textContent = message;
  feedback.focus();
}

function clearMessage() {
  feedback.replaceChildren();
  feedback.className = "";
}

// Each check returns an error message or an empty string.
function fieldError(input) {
  const value = input.value.trim();
  const length = value.length;
  switch (input.id) {
    case "itemName":
      return length < 3 || length > 60 ? "Enter an item name of 3 to 60 characters." : "";
    case "itemCategory":
      return categories.includes(value) ? "" : "Choose an item category.";
    case "itemLocation":
      return length < 3 || length > 100 ? "Enter a campus location of 3 to 100 characters." : "";
    case "itemDate":
      if (!validDate(value)) return "Choose the date you lost or found the item.";
      return value > today() ? "Choose today or an earlier date." : "";
    case "itemDescription":
      return length < 10 || length > 300 ? "Describe the item in 10 to 300 characters." : "";
    case "itemEmail": {
      if (!value) return "";
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const badDot = value.includes("..") || value.startsWith(".") || value.includes(".@");
      if (input.validity.valid && emailPattern.test(value) && !badDot) return "";
      return "Use an email such as name@example.com or leave this blank.";
    }
    case "itemPhoto":
      return photoError;
    default:
      return "";
  }
}

function validate(input) {
  const message = fieldError(input);
  byId(input.id + "Error").textContent = message;
  input.classList.toggle("is-invalid", Boolean(message));
  input.setAttribute("aria-invalid", String(Boolean(message)));
  return !message;
}

function validateForm(type) {
  if (!["lost", "found"].includes(type)) {
    showMessage("danger", "Choose Lost or Found.");
    byId("typeLost").focus();
    return false;
  }
  const invalid = [];
  for (const input of fields) {
    touched.add(input);
    if (!validate(input)) invalid.push(input);
  }
  if (!invalid.length) return true;
  const label = invalid.length === 1 ? "field" : "fields";
  showMessage("danger", `Please correct the highlighted ${label}.`);
  invalid[0].focus();
  return false;
}

// Photo preview and storage
async function resizePhoto(file) {
  const types = ["image/jpeg", "image/png", "image/webp"];
  if (!types.includes(file.type)) throw new Error("Choose a JPG, PNG or WebP photo.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Choose a photo no larger than 5 MB.");

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 960 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

    // Use white behind transparent pixels when converting to JPEG.
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    throw new Error("This file could not be opened as an image. Choose another photo.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function clearPhoto() {
  // Ignore older uploads that finish after a replacement or removal.
  photoVersion++;
  photoData = "";
  photoError = "";
  removePhoto.hidden = true;
  preview.hidden = true;
  preview.removeAttribute("src");
  submitButton.disabled = false;
  validate(photoInput);
}

photoInput.addEventListener("change", async () => {
  clearMessage();
  clearPhoto();
  const file = photoInput.files[0];
  if (!file) return;
  const version = photoVersion;
  submitButton.disabled = true;
  removePhoto.hidden = false;
  try {
    const resized = await resizePhoto(file);
    if (version !== photoVersion) return;
    photoData = resized;
    preview.src = resized;
    preview.hidden = false;
  } catch (error) {
    if (version === photoVersion) photoError = error.message;
  } finally {
    if (version === photoVersion) {
      submitButton.disabled = false;
      validate(photoInput);
    }
  }
});

removePhoto.addEventListener("click", () => {
  photoInput.value = "";
  clearPhoto();
  clearMessage();
  photoInput.focus();
});

// Saving a report
function createReport(type) {
  const uniqueId = crypto.randomUUID ? crypto.randomUUID() : Date.now();
  return {
    id: "user-" + uniqueId, type,
    name: byId("itemName").value.trim(),
    category: byId("itemCategory").value,
    location: byId("itemLocation").value.trim(),
    date: dateInput.value,
    description: description.value.trim(),
    email: byId("itemEmail").value.trim(),
    image: photoData, userAdded: true
  };
}

function resetForm() {
  form.reset();
  clearPhoto();
  touched.clear();
  for (const input of fields) {
    input.classList.remove("is-invalid");
    input.removeAttribute("aria-invalid");
    byId(input.id + "Error").textContent = "";
  }
  dateInput.value = today();
  updateHints();
}

function confirmationLink(url, label) {
  const link = document.createElement("a");
  link.className = "alert-link";
  link.href = url;
  link.textContent = label;
  return link;
}

function showConfirmation(item) {
  const list = confirmationLink(item.type + ".html", "View the list");
  const detailsLink = confirmationLink("item-details.html#" + item.id, "open this report");
  showMessage("success",
    `Report submitted! “${item.name}” was saved to the ${item.type} list in this browser. `);
  feedback.append(list, " or ", detailsLink, ".");
}

form.addEventListener("submit", event => {
  event.preventDefault();
  if (submitButton.disabled) return;
  dateInput.max = today();
  const type = form.elements.reportType.value;
  if (!validateForm(type)) return;
  const item = createReport(type);
  const error = changeReports(items => [item, ...items]);
  if (error) return showMessage("warning", "Report not saved. " + error);
  resetForm();
  showConfirmation(item);
});

// Recheck fields as the user fixes them.
for (const input of fields) {
  if (input === photoInput) continue;
  input.addEventListener("blur", event => {
    // Avoid moving a button while the user is clicking it.
    if (event.relatedTarget?.closest("button")) return;
    touched.add(input);
    validate(input);
  });
  input.addEventListener("input", () => {
    if (touched.has(input)) validate(input);
  });
}
form.addEventListener("input", () => {
  clearMessage();
  updateHints();
});

const initialDate = today();
dateInput.value = initialDate;
dateInput.max = initialDate;
updateHints();
submitButton.disabled = false;
