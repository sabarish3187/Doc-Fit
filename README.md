# DocFit
### Working name · Smart Document Compliance Assistant

DocFit is a hackathon prototype that helps people prepare an image document for a portal's file requirements. It combines rule entry, image resizing/cropping, JPEG compression, measurable checks, and clear failure explanations in one workflow.

## Features in this prototype

- Attractive responsive dashboard with drag-and-drop upload.
- Image inputs: JPG/JPEG, PNG, and WebP.
- Requirement presets (editable examples) plus a simple rule reader.
- Custom minimum/maximum file size in KB and exact output pixel dimensions.
- Automatic center crop, resize, JPEG conversion, and quality search.
- Validation for output format, file size, and pixel dimensions.
- Clear pass/fail status, before/after metrics, and download.
- Image processing happens in the browser; Flask serves the app and does not receive the selected image.

## Important limitations

- This prototype works with **images only**. It does not yet process PDFs.
- Presets are illustrative examples, not official verified portal rules. Confirm requirements on the actual portal before use.
- Center cropping can cut off a face, signature, or document edge. Always inspect the preview.
- Passing the checks means the file meets the constraints entered into DocFit. It does not guarantee acceptance by a third-party portal or automatically certify legibility.
- If the size and dimensions are incompatible, DocFit explains the issue rather than promising an impossible result.

## Run locally in VS Code

1. Install Python 3.10 or newer.
2. Open this `DocFit` folder in VS Code.
3. Open the terminal in VS Code.
4. Create a virtual environment (recommended):

   **Windows**
   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   ```

   If PowerShell blocks activation, you can use Command Prompt:
   ```bat
   .venv\Scripts\activate.bat
   ```

5. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
6. Start the app:
   ```bash
   python app.py
   ```
7. Open **http://127.0.0.1:5000** in your browser.

## Suggested demo

1. Upload a sample portrait or signature image.
2. Choose an example preset or enter the size and pixel rules from a sample brief.
3. Click **Read rules**, then **Auto-fix & validate**.
4. Show the original and optimized sizes, the exact checks, and the quality warning.
5. Try a deliberately restrictive size range to demonstrate that DocFit reports when it cannot satisfy all rules.

## Project structure

```text
DocFit/
├── app.py
├── requirements.txt
├── README.md
└── frontend/
    ├── index.html
    ├── style.css
    └── app.js
```

# Doc-Fit
A smart document upload readiness assistant with image optimization and validation, including a Chrome extension.
