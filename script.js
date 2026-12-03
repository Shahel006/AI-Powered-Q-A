import { getDocument, GlobalWorkerOptions } from
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs";

GlobalWorkerOptions.workerSrc =
    "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs";

const documentInput = document.getElementById("document");
const fileName = document.getElementById("file-name");
const questionInput = document.getElementById("question");
const sendButton = document.getElementById("send-button");
const answerArea = document.getElementById("answer");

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

sendButton.addEventListener("click", () => {
    const question = questionInput.value.trim();

    if (!documentText.trim()) {
        answerArea.textContent = "Add study material first.";
        return;
    }

    if (!question) {
        answerArea.textContent = "Type a question first.";
        return;
    }

    const answer = findAnswer(question, documentText);
    answerArea.textContent = `From your document:\n${answer}`;
});

function findAnswer(question, text) {
    const sentences =
        text.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(sentence => sentence.trim()) || [];

    if (/summarize|summary|main ideas|key points/i.test(question)) {
        return sentences.slice(0, 3).join(" ");
    }

    const stopWords = new Set(
        "what when where who why how is are was were the a an and or for from about".split(" ")
    );

    const keywords =
        question.toLowerCase().match(/[a-z0-9]+/g)
            ?.filter(word => word.length > 2 && !stopWords.has(word)) || [];

    const rankedSentences = sentences
        .map(sentence => ({
            sentence,
            score: keywords.filter(word =>
                sentence.toLowerCase().includes(word)
            ).length
        }))
        .sort((first, second) => second.score - first.score);

    if (!rankedSentences.length || rankedSentences[0].score === 0) {
        return "I couldn't find a clear answer. Try using words that appear in your document.";
    }

    return rankedSentences[0].sentence;
}