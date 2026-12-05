require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");
const path = require("path");

const app = express();
const openai = new OpenAI();

app.use(express.json({ limit: "5mb" }));
app.use(express.static(__dirname));

app.post("/api/ask", async (req, res) => {
  const { question, documentText } = req.body;

  if (!question || !documentText) {
    return res.status(400).json({
      error: "Add study material and enter a question first."
    });
  }

  try {
    const response = await openai.responses.create({
      model: "gpt-6.2-astra",
      instructions:
        "You are a helpful study tutor. Answer using the student's study material. If the answer is not in the material, say so clearly.",
      input: `Study material:\n${documentText}\n\nStudent's question:\n${question}`
    });

    res.json({ answer: response.output_text });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "The answer could not be generated. Check the server setup."
    });
  }
});

app.listen(3000, () => {
  console.log("Study Space is running at http://localhost:3000");
});