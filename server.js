import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));  // Large payloads ke liye limit set karo

const aiClient = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

app.post('/api/ai', async (req, res) => {
    const { repoData } = req.body;

    try {
        const summaryText = repoData.map(r => `${r.name}: ⭐${r.stargazers_count}, 🍴${r.forks_count}`).join('\n');

        const response = await aiClient.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                { role: 'system', content: 'You are a smart assistant analyzing GitHub repositories.' },
                { role: 'user', content: `Provide a summary, language insight, and contribution patterns for these repos:\n${summaryText}` }
            ],
            max_tokens: 300
        });

        console.log('OpenAI Response:', response);  // Debugging purpose

        const insights = response.choices?.[0]?.message?.content || 'No insights generated.';
        res.json({ insights });
    } catch (err) {
        console.error('AI call error:', err);
        res.status(500).json({ insights: 'AI insights temporarily unavailable due to API error.' });
    }
});

app.listen(5000, () => {
    console.log('AI backend running on port 5000');
});
