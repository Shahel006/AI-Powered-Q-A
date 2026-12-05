require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");

const app = express();

app.use(express.json({ limit: "5mb" }));
app.use(express.static(__dirname));

app.post("/api/ask", async (req, res) => {
    const { question, documentText } = req.body;

    if (!question || !documentText) {
        return res.status(400).json({
            error: "Add study material and enter a question first."
        });
    }

    if (!process.env.GROQ_API_KEY) {
        return res.status(500).json({
            error: "The Groq API key is missing from the .env file."
        });
    }

    try {
        const groq = new OpenAI({
            apiKey: process.env.GROQ_API_KEY,
            baseURL: "https://api.groq.com/openai/v1"
        });

        const response = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [
                {
                    role: "system",
                    content:
                        "You are a helpful study tutor. Answer using the student's study material. If the answer is not in the material, say so clearly."
                },
                {
                    role: "user",
                    content: `Study material:\n${documentText}\n\nStudent's question:\n${question}`
                }
            ]
        });

        res.json({
            answer: response.choices[0].message.content
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not get an answer. Check the server and API key."
        });
    }
});

app.listen(3000, () => {
    console.log("Study Space is running at http://localhost:3000");
});