require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");

const app = express();

app.use(express.json({ limit: "5mb" }));
app.use(express.static(__dirname));

app.post("/api/ask", async (req, res) => {
    const { question, documentText } = req.body;

    if (
        typeof question !== "string" ||
        !question.trim() ||
        typeof documentText !== "string" ||
        !documentText.trim()
    ) {
        return res.status(400).json({
            error: "Add study material and enter a question first."
        });
    }

    if (!process.env.GROQ_API_KEY) {
        return res.status(500).json({
            error: "The Groq API key is missing from the .env file."
        });
    }

    const studyContext = getRelevantChunks(question, documentText);

    try {
        const groq = new OpenAI({
            apiKey: process.env.GROQ_API_KEY,
            baseURL: "https://api.groq.com/openai/v1"
        });

        const response = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            max_completion_tokens: 600,
            messages: [
                {
                    role: "system",
                    content:
                        "You are a helpful study tutor. Answer using the study excerpts provided. If they do not contain the answer, say so clearly."
                },
                {
                    role: "user",
                    content: `Study excerpts:\n${studyContext}\n\nStudent's question:\n${question}`
                }
            ]
        });

        res.json({
            answer: response.choices[0].message.content
        });
    } catch (error) {
        console.error("Groq request failed:", error.message);

        res.status(500).json({
            error:
                "Could not get an answer. The free limit may be reached, or the request may still be too large. Try again shortly or use a shorter document."
        });
    }
});

function getRelevantChunks(question, text) {
    const words = text.split(/\s+/);
    const chunks = [];
    let currentWords = [];
    let currentLength = 0;

    for (const word of words) {
        if (currentLength + word.length + 1 > 700 && currentWords.length) {
            chunks.push(currentWords.join(" "));
            currentWords = [];
            currentLength = 0;
        }

        currentWords.push(word);
        currentLength += word.length + 1;
    }

    if (currentWords.length) {
        chunks.push(currentWords.join(" "));
    }

    const numberToSelect = Math.min(8, chunks.length);

    if (/summar|overview|main ideas|key points/i.test(question)) {
        const step = chunks.length / numberToSelect;

        return Array.from({ length: numberToSelect }, (_, index) =>
            chunks[Math.floor(index * step)]
        ).join("\n\n");
    }

    const stopWords = new Set(
        "what when where who why how is are was were the a an and or for from about".split(" ")
    );

    const keywords =
        question.toLowerCase().match(/[a-z0-9]+/g)
            ?.filter(word => word.length > 2 && !stopWords.has(word)) || [];

    const rankedChunks = chunks
        .map((chunk, index) => ({
            chunk,
            index,
            score: keywords.filter(word =>
                chunk.toLowerCase().includes(word)
            ).length
        }))
        .sort((first, second) =>
            second.score - first.score || first.index - second.index
        );

    const matchingChunks = rankedChunks
        .filter(item => item.score > 0)
        .slice(0, numberToSelect);

    const selectedChunks = matchingChunks.length
        ? matchingChunks
        : chunks.slice(0, numberToSelect).map((chunk, index) => ({
            chunk,
            index
        }));

    return selectedChunks
        .sort((first, second) => first.index - second.index)
        .map(item => item.chunk)
        .join("\n\n");
}

app.listen(3000, () => {
    console.log("Study Space is running at http://localhost:3000");
});