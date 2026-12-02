import { getDocument, GlobalWorkerOptions } from
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs";

GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs";

const documentInput = document.getElementById("document");
const fileName = document.getElementById("file-name");

let documentText = "";

documentInput.addEventListener("change", async () => {
    const selectedFile = documentInput.files[0];

    if (!selectedFile) {
        documentText = "";
        fileName.textContent = "No study material added yet";
        return;
    }

    fileName.textContent = `Reading ${selectedFile.name}...`;

    try {
        if (selectedFile.name.toLowerCase().endsWith(".pdf")) {
            const data = new Uint8Array(await selectedFile.arrayBuffer());
            const pdf = await getDocument({ data }).promise;
            const pages = [];

            for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
                const page = await pdf.getPage(pageNumber);
                const content = await page.getTextContent();
                const pageText = content.items
                    .map(item => item.str || "")
                    .join(" ");

                pages.push(pageText);
            }

            documentText = pages.join("\n\n");
        } else {
            documentText = await selectedFile.text();
        }

        if (documentText.trim()) {
            fileName.textContent = `Ready: ${selectedFile.name}`;
        } else {
            fileName.textContent =
                "No readable text found. This PDF may be scanned.";
        }
    } catch (error) {
        console.error(error);
        fileName.textContent = "Could not read this file.";
    }
});