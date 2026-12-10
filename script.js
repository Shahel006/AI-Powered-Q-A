import { getDocument, GlobalWorkerOptions } from
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs";

GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs";

const documentInput = document.getElementById("document");
const fileName = document.getElementById("file-name");
const questionInput = document.getElementById("question");
const sendButton = document.getElementById("send-button");
const resetButton = document.getElementById("reset-button");
const answerArea = document.getElementById("answer");

let documentText = "";

resetButton.addEventListener("click", () => {
    documentText = "";
    documentInput.value = "";
    questionInput.value = "";
    fileName.textContent = "No study material added yet";
    answerArea.textContent = "";
    questionInput.focus();
});

documentInput.addEventListener("change", async () => {
    const selectedFile = documentInput.files[0];

    if (!selectedFile) {
        documentText = "";
        fileName.textContent = "No study material added yet";
        return;
    }

    documentText = "";
    answerArea.textContent = "";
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
        documentText = "";
        fileName.textContent = "Could not read this file.";
    }
});

sendButton.addEventListener("click", async () => {
    const question = questionInput.value.trim();

    if (!documentText.trim()) {
        answerArea.textContent = "Add study material first.";
        return;
    }

    if (!question) {
        answerArea.textContent = "Type a question first.";
        return;
    }

    answerArea.textContent = "Thinking...";

    try {
        const response = await fetch("/api/ask", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ question, documentText })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not get an answer.");
        }

        answerArea.textContent = `From your document:\n\n${data.answer}`;
    } catch (error) {
        console.error(error);
        answerArea.textContent =
            "Could not connect to the AI. Make sure the server is running.";
    }
});

document.querySelectorAll(".quick-actions button").forEach(button => {
    button.addEventListener("click", () => {
        const prompts = {
            "Summarize my notes":
                "Summarize the key ideas in my study material as clear bullet points.",
            "Explain a topic simply":
                "Explain the main topic in my study material in simple language, with an example.",
            "Make a practice quiz":
                "Create a 5-question practice quiz based only on my study material. Put the answer key at the end."
        };

        questionInput.value = prompts[button.textContent.trim()];
        sendButton.click();
    });
});