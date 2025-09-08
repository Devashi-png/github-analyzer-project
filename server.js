// server.js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Octokit } from '@octokit/rest';
import OpenAI from 'openai';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Initialize OpenAI and Octokit clients
const aiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

// ------------------------
// Route: fetch GitHub repos
// ------------------------
app.post('/api/github-repos', async (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).json({ error: 'No username provided.' });

    try {
        const repos = await octokit.repos.listForUser({ username, per_page: 100 });
        res.json(repos.data);
    } catch (err) {
        console.error('GitHub fetch error:', err);
        res.status(500).json({ error: 'Failed to fetch GitHub repositories.' });
    }
});

// ------------------------
// Route: fetch AI insights
// ------------------------
app.post('/api/ai', async (req, res) => {
    const { repoData } = req.body;
    try {
        if (!repoData || repoData.length === 0)
            return res.status(400).json({ error: 'No repository data provided.' });

        const summaryText = repoData
            .map(r => `${r.name}: ${r.stargazers_count} stars, ${r.forks_count} forks, Language: ${r.language || 'N/A'}`)
            .join('\n');

        const response = await aiClient.chat.completions.create({
            model: 'gpt-3.5-turbo',
            messages: [
                { role: 'system', content: 'You are a smart assistant analyzing GitHub repositories.' },
                { role: 'user', content: `Provide a concise summary, language insights, and contribution patterns for these repositories:\n${summaryText}` }
            ],
            max_tokens: 300
        });

        res.json({ insights: response.choices[0].message.content });
    } catch (err) {
        console.error('AI call error:', err);
        res.status(500).json({ error: 'AI insights temporarily unavailable due to API error.' });
    }
});

// ------------------------
// Route: fetch commit activity
// ------------------------
app.get('/api/commits/:owner/:repo', async (req, res) => {
    const { owner, repo } = req.params;
    try {
        const commitStats = await octokit.repos.getCommitActivityStats({ owner, repo });
        res.json(commitStats.data);
    } catch (err) {
        console.error('GitHub commit stats error:', err);
        res.status(500).json({ error: 'Failed to fetch commit activity.' });
    }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`AI + GitHub backend running on port ${PORT}`));
