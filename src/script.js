// script.js
const userField = document.getElementById('userField');
const fetchBtn = document.getElementById('fetchBtn');
const repoContainer = document.getElementById('repoContainer');
const aiOutput = document.getElementById('aiOutput');
const langCtx = document.getElementById('langChart').getContext('2d');
const commitCtx = document.getElementById('commitChart').getContext('2d');

let langChartInstance;
let commitChartInstance;

// Fetch GitHub repos via backend
async function fetchRepos(username) {
    try {
        const res = await fetch('http://localhost:5000/api/github-repos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username })
        });
        const data = await res.json();
        if (data.error) {
            alert(data.error);
            return [];
        }
        return data;
    } catch (err) {
        console.error(err);
        alert('Failed to fetch repos.');
        return [];
    }
}

// Render repo list
function renderRepos(repos) {
    repoContainer.innerHTML = '';
    repos.forEach(r => {
        const li = document.createElement('li');
        li.innerHTML = `${r.name} - Stars: ${r.stargazers_count}, Forks: ${r.forks_count}`;
        repoContainer.appendChild(li);
    });
}

// Language doughnut chart
function renderLanguageChart(repos) {
    const langData = {};
    repos.forEach(r => { if (r.language) langData[r.language] = (langData[r.language] || 0) + 1; });

    const labels = Object.keys(langData);
    const data = Object.values(langData);

    if (langChartInstance) langChartInstance.destroy();

    langChartInstance = new Chart(langCtx, {
        type: 'doughnut',
        data: { labels, datasets: [{ label: 'Languages', data, backgroundColor: ['#FF6384','#36A2EB','#FFCE56','#8BC34A','#9C27B0'] }] },
        options: { responsive: true }
    });
}

// Commit activity line chart (last repo)
async function renderCommitChart(owner, repoName) {
    try {
        const res = await fetch(`http://localhost:5000/api/commits/${owner}/${repoName}`);
        const data = await res.json();
        if (!data || data.length === 0) return;

        const weeks = data.map(w => new Date(w.week * 1000).toLocaleDateString());
        const commits = data.map(w => w.total);

        if (commitChartInstance) commitChartInstance.destroy();

        commitChartInstance = new Chart(commitCtx, {
            type: 'line',
            data: {
                labels: weeks,
                datasets: [{
                    label: `${repoName} commits/week`,
                    data: commits,
                    borderColor: '#36A2EB',
                    fill: false
                }]
            },
            options: { responsive: true }
        });
    } catch (err) {
        console.error('Commit chart error:', err);
    }
}

// AI insights
async function fetchAIInsights(repos) {
    try {
        const res = await fetch('http://localhost:5000/api/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ repoData: repos })
        });
        const data = await res.json();
        aiOutput.innerHTML = `<p>${data.insights || 'No insights available.'}</p>`;
    } catch (err) {
        console.error('AI call error:', err);
        aiOutput.innerHTML = '<p>AI insights temporarily unavailable due to API error.</p>';
    }
}

// Main button click
fetchBtn.addEventListener('click', async () => {
    const username = userField.value.trim();
    if (!username) return alert('Enter a GitHub username!');

    const repos = await fetchRepos(username);
    if (!repos.length) return;

    renderRepos(repos);
    renderLanguageChart(repos);
    fetchAIInsights(repos);

    // Render commit activity for the first repo
    if (repos[0]) renderCommitChart(username, repos[0].name);
});
