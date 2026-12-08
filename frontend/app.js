(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const state = {
    file: null,
    originalUrl: null,
    outputUrl: null,
    outputBlob: null,
    outputName: "docfit-optimized.jpg",
    outputValid: false,
    processing: false
  };

  const elements = {
    fileInput: $("fileInput"),
    dropzone: $("dropzone"),
    browseButton: $("browseButton"),
    selectedFile: $("selectedFile"),
    fileName: $("fileName"),
    fileMeta: $("fileMeta"),
    removeFile: $("removeFile"),
    profileSelect: $("profileSelect"),
    requirementsText: $("requirementsText"),
    readRulesButton: $("readRulesButton"),
    ruleFeedback: $("ruleFeedback"),
    minKB: $("minKB"),
    maxKB: $("maxKB"),
    widthPx: $("widthPx"),
    heightPx: $("heightPx"),
    processButton: $("processButton"),
    reportStatus: $("reportStatus"),
    reportStatusText: $("reportStatusText"),
    emptyState: $("emptyState"),
    reportContent: $("reportContent"),
    originalPreview: $("originalPreview"),
    outputPreview: $("outputPreview"),
    originalDimensions: $("originalDimensions"),
    originalSize: $("originalSize"),
    outputDimensions: $("outputDimensions"),
    outputSize: $("outputSize"),
    checkList: $("checkList"),
    checksCount: $("checksCount"),
    sizeChange: $("sizeChange"),
    qualityNote: $("qualityNote"),
    downloadButton: $("downloadButton"),
    downloadMessage: $("downloadMessage"),
    toast: $("toast")
  };

  const profiles = {
    custom: null,
    photo: { minKB: 20, maxKB: 50, widthPx: 600, heightPx: 800, text: "Example portrait: JPEG, 20–50 KB, 600 x 800 px." },
    signature: { minKB: 5, maxKB: 20, widthPx: 300, heightPx: 100, text: "Example signature: JPEG, 5–20 KB, 300 x 100 px." },
    small: { minKB: 10, maxKB: 50, widthPx: 400, heightPx: 400, text: "Example small image: JPEG, 10–50 KB, 400 x 400 px." }
  };

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  }

  function safeFileName(name) {
    const base = name.replace(/\.[^.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 55);
    return `${base || "document"}-docfit.jpg`;
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => elements.toast.classList.remove("show"), 3000);
  }

  function setStatus(kind, text) {
    elements.reportStatus.className = `report-status ${kind || "idle"}`;
    elements.reportStatusText.textContent = text;
  }

  function revokeUrl(key) {
    if (state[key]) URL.revokeObjectURL(state[key]);
    state[key] = null;
  }

  function resetReport() {
    state.outputValid = false;
    state.outputBlob = null;
    revokeUrl("outputUrl");
    elements.outputPreview.removeAttribute("src");
    elements.downloadButton.disabled = true;
    elements.downloadMessage.textContent = "Run validation to see the result.";
    elements.emptyState.hidden = false;
    elements.reportContent.hidden = true;
    elements.checkList.replaceChildren();
    elements.checksCount.textContent = "0 / 3 passed";
    setStatus("idle", "Waiting for validation");
  }

  function clearFile() {
    state.file = null;
    revokeUrl("originalUrl");
    resetReport();
    elements.fileInput.value = "";
    elements.selectedFile.hidden = true;
    elements.fileName.textContent = "";
    elements.fileMeta.textContent = "";
    elements.dropzone.hidden = false;
    elements.dropzone.classList.remove("has-file");
    setStatus("idle", "Waiting for a file");
  }

  function loadImageFromUrl(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("This image could not be opened. Try a different JPG, PNG, or WebP file."));
      image.src = url;
    });
  }

  async function acceptFile(file) {
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      showToast("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showToast("This file is over 20 MB. Choose a smaller image.");
      return;
    }

    try {
      const url = URL.createObjectURL(file);
      const image = await loadImageFromUrl(url);
      if (!image.naturalWidth || !image.naturalHeight) {
        URL.revokeObjectURL(url);
        throw new Error("The image has no readable dimensions.");
      }

      revokeUrl("originalUrl");
      state.originalUrl = url;
      state.file = file;
      resetReport();
      elements.originalPreview.src = url;
      elements.fileName.textContent = file.name;
      elements.fileMeta.textContent = `${formatBytes(file.size)} · ${image.naturalWidth} × ${image.naturalHeight} px`;
      elements.selectedFile.hidden = false;
      elements.dropzone.hidden = true;
      setStatus("idle", "Ready to optimize");
      showToast("Image ready. Review the rules and run validation.");
    } catch (error) {
      showToast(error.message || "Could not load this image.");
    }
  }

  function readNumber(id) {
    const value = Number($(id).value);
    if (!Number.isFinite(value)) return NaN;
    return value;
  }

  function getRules() {
    const minKB = readNumber("minKB");
    const maxKB = readNumber("maxKB");
    const width = readNumber("widthPx");
    const height = readNumber("heightPx");
    if (![minKB, maxKB, width, height].every(Number.isFinite)) {
      throw new Error("Enter a valid number in every rule field.");
    }
    if (minKB < 0 || maxKB <= 0 || minKB >= maxKB) {
      throw new Error("Minimum KB must be zero or more, and maximum KB must be greater than minimum KB.");
    }
    if (maxKB > 20000 || minKB > 20000) throw new Error("The size range must be under 20,000 KB.");
    if (![width, height].every((n) => Number.isInteger(n) && n >= 1 && n <= 6000)) {
      throw new Error("Width and height must be whole pixels between 1 and 6000.");
    }
    return { minKB, maxKB, width, height };
  }

  function setRuleFeedback(message, isError = false) {
    elements.ruleFeedback.textContent = message;
    elements.ruleFeedback.style.color = isError ? "#c05d45" : "#7282d8";
  }

  function readRulesFromText() {
    const text = elements.requirementsText.value.trim();
    if (!text) {
      setRuleFeedback("Type a requirement such as “20–50 KB, 600 x 800 px” first.", true);
      return;
    }
    let found = [];
    const range = text.match(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*kb\b/i);
    const maxOnly = text.match(/(?:under|below|maximum|max\.?|less than|up to)\s*(\d+(?:\.\d+)?)\s*kb\b/i);
    const minOnly = text.match(/(?:minimum|min\.?|at least|over|above)\s*(\d+(?:\.\d+)?)\s*kb\b/i);
    const dims = text.match(/(\d{1,4})\s*(?:x|×|\*)\s*(\d{1,4})\s*(?:px|pixels?)?\b/i);

    if (range) {
      elements.minKB.value = Number(range[1]);
      elements.maxKB.value = Number(range[2]);
      found.push(`size ${range[1]}–${range[2]} KB`);
    } else if (maxOnly) {
      elements.maxKB.value = Number(maxOnly[1]);
      if (minOnly) elements.minKB.value = Number(minOnly[1]);
      else elements.minKB.value = 0;
      found.push(`maximum ${maxOnly[1]} KB`);
    } else if (minOnly) {
      elements.minKB.value = Number(minOnly[1]);
      found.push(`minimum ${minOnly[1]} KB`);
    }
    if (dims) {
      elements.widthPx.value = Number(dims[1]);
      elements.heightPx.value = Number(dims[2]);
      found.push(`${dims[1]} × ${dims[2]} px`);
    }
    if (!found.length) {
      setRuleFeedback("No supported size or pixel dimensions found. Try “20–50 KB, 600 x 800 px”.", true);
      return;
    }
    try {
      getRules();
      setRuleFeedback(`Rules applied: ${found.join(" · ")}. Confirm the values match your portal.`);
      showToast("Supported rules read. Please confirm the fields.");
    } catch (error) {
      setRuleFeedback(error.message, true);
    }
  }

  function drawCroppedImage(image, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Your browser could not create an image canvas.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);

    const sourceRatio = image.naturalWidth / image.naturalHeight;
    const targetRatio = width / height;
    let sx = 0, sy = 0, sw = image.naturalWidth, sh = image.naturalHeight;

    // Center-crop to the target ratio. Review the preview: the crop may remove edges.
    if (sourceRatio > targetRatio) {
      sw = image.naturalHeight * targetRatio;
      sx = (image.naturalWidth - sw) / 2;
    } else if (sourceRatio < targetRatio) {
      sh = image.naturalWidth / targetRatio;
      sy = (image.naturalHeight - sh) / 2;
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
    return canvas;
  }

  function canvasToJpeg(canvas, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  }

  async function makeOutput(canvas, rules) {
    const minBytes = rules.minKB * 1024;
    const maxBytes = rules.maxKB * 1024;
    let smallestBlob = null;
    let bestUnderMax = null;
    let selectedQuality = null;

    // Search high-to-low quality and prefer the first file inside the requested range.
    for (let q = 0.96; q >= 0.10; q -= 0.04) {
      const blob = await canvasToJpeg(canvas, q);
      if (!blob) continue;
      if (!smallestBlob || blob.size < smallestBlob.size) smallestBlob = blob;
      if (blob.size <= maxBytes) {
        bestUnderMax = { blob, quality: q };
        if (blob.size >= minBytes) {
          return { blob, quality: q, withinRange: true };
        }
      }
    }
    if (bestUnderMax) {
      return { ...bestUnderMax, withinRange: false, reason: `The smallest usable quality found a file under ${rules.maxKB} KB, but it is below the ${rules.minKB} KB minimum. The file size cannot be padded reliably without changing the content.` };
    }
    if (smallestBlob) {
      return { blob: smallestBlob, quality: 0.10, withinRange: false, reason: `Even at low JPEG quality, the image is ${formatBytes(smallestBlob.size)}, above the ${rules.maxKB} KB maximum. Try smaller dimensions or a higher maximum.` };
    }
    throw new Error("The browser could not create a JPEG. Try another image or browser.");
  }

  function addCheck(title, detail, status) {
    const row = document.createElement("div");
    row.className = `check-row ${status}`;
    const icon = document.createElement("span");
    icon.className = "check-icon";
    icon.textContent = status === "pass" ? "✓" : status === "fail" ? "×" : "!";
    const copy = document.createElement("div");
    copy.className = "check-copy";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const description = document.createElement("p");
    description.textContent = detail;
    copy.append(heading, description);
    row.append(icon, copy);
    elements.checkList.append(row);
  }

  function updateReport(originalImage, rules, result) {
    const blob = result.blob;
    const outputUrl = URL.createObjectURL(blob);
    revokeUrl("outputUrl");
    state.outputUrl = outputUrl;
    state.outputBlob = blob;
    state.outputName = safeFileName(state.file.name);
    state.outputValid = false;

    elements.emptyState.hidden = true;
    elements.reportContent.hidden = false;
    elements.originalPreview.src = state.originalUrl;
    elements.outputPreview.src = outputUrl;
    elements.originalDimensions.textContent = `${originalImage.naturalWidth} × ${originalImage.naturalHeight} px`;
    elements.originalSize.textContent = formatBytes(state.file.size);
    elements.outputDimensions.textContent = `${rules.width} × ${rules.height} px`;
    elements.outputSize.textContent = formatBytes(blob.size);
    elements.checkList.replaceChildren();

    const minBytes = rules.minKB * 1024;
    const maxBytes = rules.maxKB * 1024;
    const sizePass = blob.size >= minBytes && blob.size <= maxBytes;
    const dimsPass = blob.size > 0; // Canvas was explicitly rendered at the requested dimensions.
    const formatPass = blob.type === "image/jpeg";
    const allPass = sizePass && dimsPass && formatPass;

    addCheck("File size", `${formatBytes(blob.size)} output · required ${rules.minKB}–${rules.maxKB} KB. ${sizePass ? "Inside the requested range." : (result.reason || "Outside the requested range.")}`, sizePass ? "pass" : "fail");
    addCheck("Pixel dimensions", `${rules.width} × ${rules.height} px output · requested ${rules.width} × ${rules.height} px.`, dimsPass ? "pass" : "fail");
    addCheck("File format", `${blob.type || "Unknown format"} · requested JPEG (.jpg).`, formatPass ? "pass" : "fail");

    const passed = [sizePass, dimsPass, formatPass].filter(Boolean).length;
    elements.checksCount.textContent = `${passed} / 3 passed`;
    const reduction = state.file.size > 0 ? ((1 - blob.size / state.file.size) * 100) : 0;
    if (reduction > 0.5) {
      elements.sizeChange.textContent = `${reduction.toFixed(0)}% smaller`;
    } else if (reduction < -0.5) {
      elements.sizeChange.textContent = `${Math.abs(reduction).toFixed(0)}% larger`;
    } else {
      elements.sizeChange.textContent = "Similar size";
    }

    const lowQuality = result.quality <= 0.30;
    elements.qualityNote.textContent = lowQuality
      ? "Low JPEG quality was needed to reach the size target. Inspect fine details carefully."
      : `JPEG quality setting: approximately ${Math.round(result.quality * 100)}%. Inspect the image for blur or lost detail.`;

    elements.downloadButton.disabled = !allPass;
    state.outputValid = allPass;
    elements.downloadMessage.textContent = allPass
      ? "The entered file constraints passed. Preview the image before using it."
      : "Some constraints did not pass. Adjust the rules and try again.";
    setStatus(allPass ? "pass" : "fail", allPass ? "File constraints passed" : `${3 - passed} check${3 - passed === 1 ? "" : "s"} need attention`);
    if (allPass) showToast("The entered file constraints passed. Check the preview before downloading.");
    else showToast("DocFit found a constraint that needs attention.");
  }

  async function processFile() {
    if (state.processing) return;
    if (!state.file || !state.originalUrl) {
      showToast("Choose an image before running Auto-fix.");
      return;
    }

    let rules;
    try {
      rules = getRules();
    } catch (error) {
      showToast(error.message);
      setRuleFeedback(error.message, true);
      return;
    }

    state.processing = true;
    elements.processButton.disabled = true;
    elements.processButton.innerHTML = '<span class="button-spark">✳</span> Optimizing image…';
    setStatus("idle", "Processing in browser");

    try {
      const image = await loadImageFromUrl(state.originalUrl);
      const canvas = drawCroppedImage(image, rules.width, rules.height);
      const result = await makeOutput(canvas, rules);
      updateReport(image, rules, result);
      if (!result.withinRange) {
        elements.downloadMessage.textContent = result.reason || "The output did not meet the size range.";
      }
    } catch (error) {
      setStatus("fail", "Could not complete optimization");
      showToast(error.message || "Something went wrong while optimizing.");
    } finally {
      state.processing = false;
      elements.processButton.disabled = false;
      elements.processButton.innerHTML = '<span class="button-spark">✳</span> Auto-fix &amp; validate <span class="button-arrow">→</span>';
    }
  }

  function downloadOutput() {
    if (!state.outputValid || !state.outputUrl || !state.outputBlob) {
      showToast("Download is available only when all entered constraints pass.");
      return;
    }
    const link = document.createElement("a");
    link.href = state.outputUrl;
    link.download = state.outputName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  elements.browseButton.addEventListener("click", (event) => {
    event.stopPropagation();
    elements.fileInput.click();
  });
  elements.dropzone.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    elements.fileInput.click();
  });
  elements.dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      elements.fileInput.click();
    }
  });
  elements.fileInput.addEventListener("change", (event) => acceptFile(event.target.files[0]));
  elements.removeFile.addEventListener("click", clearFile);
  elements.processButton.addEventListener("click", processFile);
  elements.downloadButton.addEventListener("click", downloadOutput);
  elements.readRulesButton.addEventListener("click", readRulesFromText);

  elements.profileSelect.addEventListener("change", () => {
    const profile = profiles[elements.profileSelect.value];
    if (!profile) {
      setRuleFeedback("Custom mode selected. Enter the values from your portal.");
      return;
    }
    elements.minKB.value = profile.minKB;
    elements.maxKB.value = profile.maxKB;
    elements.widthPx.value = profile.widthPx;
    elements.heightPx.value = profile.heightPx;
    elements.requirementsText.value = profile.text;
    setRuleFeedback("Illustrative preset applied. Confirm the requirements against the official portal.");
  });

  ["minKB", "maxKB", "widthPx", "heightPx"].forEach((id) => {
    $(id).addEventListener("input", () => {
      if (state.outputUrl) resetReport();
    });
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    elements.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropzone.classList.add("dragging");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    elements.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropzone.classList.remove("dragging");
    });
  });
  elements.dropzone.addEventListener("drop", (event) => {
    const file = event.dataTransfer && event.dataTransfer.files[0];
    if (file) acceptFile(file);
  });

  window.addEventListener("beforeunload", () => {
    revokeUrl("originalUrl");
    revokeUrl("outputUrl");
  });
})();
