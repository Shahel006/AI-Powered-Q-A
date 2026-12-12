const STOP_WORDS = new Set(
    "a an and are as at be by for from how i in is it of on or that the this to was were what when where which who why with you your".split(" ")
);

function getWords(text) {
    return (text.toLowerCase().match(/[a-z0-9]+/g) || [])
        .filter(word => word.length > 2 && !STOP_WORDS.has(word));
}

function makeChunks(pages) {
    const chunks = [];

    for (const page of pages) {
        const words = String(page.text || "").trim().split(/\s+/).filter(Boolean);
        let start = 0;

        while (start < words.length) {
            let end = start;
            let length = 0;

            while (end < words.length) {
                const addedLength = words[end].length + (end > start ? 1 : 0);

                if (length + addedLength > 900 && end > start) {
                    break;
                }

                length += addedLength;
                end++;
            }

            chunks.push({
                page: Number(page.page) || 1,
                text: words.slice(start, end).join(" ")
            });

            if (end >= words.length) {
                break;
            }

            start = Math.max(start + 1, end - 24);
        }
    }

    return chunks;
}

function rankChunks(question, pages, limit = 6) {
    const chunks = makeChunks(pages);
    const queryWords = [...new Set(getWords(question))];

    if (!chunks.length) {
        return [];
    }

    const ranked = chunks.map((chunk, index) => {
        const chunkWords = getWords(chunk.text);
        const score = queryWords.reduce(
            (total, word) => total + chunkWords.filter(item => item === word).length,
            0
        );

        return { ...chunk, score, index };
    });

    const matches = ranked
        .filter(chunk => chunk.score > 0)
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .slice(0, limit);

    return (matches.length ? matches : ranked.slice(0, limit))
        .map(({ index, ...chunk }) => chunk);
}

module.exports = { rankChunks };