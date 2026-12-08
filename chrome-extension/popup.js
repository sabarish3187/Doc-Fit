
const fileInput = document.getElementById("file");
const minInput = document.getElementById("minKB");
const maxInput = document.getElementById("maxKB");
const widthInput = document.getElementById("width");
const heightInput = document.getElementById("height");
const formatInput = document.getElementById("format");
const processButton = document.getElementById("process");
const statusBox = document.getElementById("status");
const resultBox = document.getElementById("result");
const preview = document.getElementById("preview");
const details = document.getElementById("details");
const checks = document.getElementById("checks");
const downloadButton = document.getElementById("download");

let outputBlob = null;
let previewUrl = null;

function setStatus(message) {
  statusBox.textContent = message;
}

function makeBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error("Image export failed.")),
      type,
      quality
    );
  });
}

function formatKB(bytes) {
  return (bytes / 1024).toFixed(2);
}

function addCheck(label, passed) {
  const li = document.createElement("li");
  li.textContent = `${passed ? "PASS" : "FAIL"} — ${label}`;
  li.style.color = passed ? "#147d45" : "#c03535";
  checks.appendChild(li);
}

processButton.addEventListener("click", async () => {
  const file = fileInput.files[0];

  outputBlob = null;
  downloadButton.disabled = true;
  resultBox.hidden = true;

  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }

  if (!file) {
    setStatus("Please choose an image first.");
    return;
  }

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    setStatus("Choose a valid JPG, PNG or WebP image.");
    return;
  }

  const minKB = Number(minInput.value);
  const maxKB = Number(maxInput.value);
  const targetWidth = Number(widthInput.value);
  const targetHeight = Number(heightInput.value);

  if (
    !Number.isFinite(minKB) ||
    !Number.isFinite(maxKB) ||
    minKB < 0 ||
    maxKB <= 0 ||
    minKB > maxKB ||
    !Number.isInteger(targetWidth) ||
    !Number.isInteger(targetHeight) ||
    targetWidth < 1 ||
    targetHeight < 1 ||
    targetWidth > 8000 ||
    targetHeight > 8000
  ) {
    setStatus("Check your size limits and dimensions. Dimensions must be 1–8000 px.");
    return;
  }

  processButton.disabled = true;
  setStatus("Optimizing your image…");

  try {
    const sourceUrl = URL.createObjectURL(file);

    try {
      const image = new Image();

      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("The selected image could not be opened."));
        image.src = sourceUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not supported in this browser.");

      // This resizes the full image to the requested dimensions.
      // It does not crop or preserve the original aspect ratio.
      context.drawImage(image, 0, 0, targetWidth, targetHeight);

      const targetType = formatInput.value;
      const qualities = targetType === "image/png"
        ? [undefined]
        : [0.95, 0.85, 0.75, 0.65, 0.55, 0.45, 0.35, 0.25, 0.15, 0.1];

      const candidates = [];

      for (const quality of qualities) {
        const blob = await makeBlob(canvas, targetType, quality);
        candidates.push({ blob, quality });

        const actualKB = blob.size / 1024;
        if (actualKB >= minKB && actualKB <= maxKB) {
          break;
        }
      }

      const validCandidate = candidates.find(({ blob }) => {
        const sizeKB = blob.size / 1024;
        return sizeKB >= minKB &&
          sizeKB <= maxKB &&
          blob.type === targetType;
      });

      const underMaxCandidate = candidates.find(({ blob }) =>
        blob.size / 1024 <= maxKB && blob.type === targetType
      );

      const chosen = validCandidate || underMaxCandidate || candidates[candidates.length - 1];
      outputBlob = chosen.blob;

      previewUrl = URL.createObjectURL(outputBlob);
      preview.src = previewUrl;

      const actualKB = outputBlob.size / 1024;
      const formatPass = outputBlob.type === targetType;
      const sizePass = actualKB >= minKB && actualKB <= maxKB;
      const dimensionsPass =
        canvas.width === targetWidth &&
        canvas.height === targetHeight;

      details.textContent =
        `Output: ${formatKB(outputBlob.size)} KB | ` +
        `${canvas.width} × ${canvas.height} px | ` +
        `${outputBlob.type || "Unknown format"}`;

      checks.replaceChildren();
      addCheck(`File size is ${minKB}–${maxKB} KB`, sizePass);
      addCheck(`Dimensions are ${targetWidth} × ${targetHeight} px`, dimensionsPass);
      addCheck(`Format is ${targetType.replace("image/", "").toUpperCase()}`, formatPass);

      const allPassed = sizePass && dimensionsPass && formatPass;
      downloadButton.disabled = !allPassed;
      resultBox.hidden = false;

      setStatus(allPassed
        ? "All selected checks passed. Your image is ready to download."
        : "Some checks failed. Try different requirements or another format.");

    } finally {
      URL.revokeObjectURL(sourceUrl);
    }
  } catch (error) {
    setStatus(error.message || "Something went wrong while processing the image.");
  } finally {
    processButton.disabled = false;
  }
});

downloadButton.addEventListener("click", () => {
  if (!outputBlob || downloadButton.disabled) return;

  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  }[outputBlob.type];

  if (!extension) {
    setStatus("The output format is unsupported for download.");
    return;
  }

  const url = URL.createObjectURL(outputBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `docfit-ready.${extension}`;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});