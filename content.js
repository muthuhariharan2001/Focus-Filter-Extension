let observer = null;
let currentTopics = [];
let isZenMode = false;

// Productivity Quotes
const productivityMessages = [
    "Focus on the Code ",
    "Don't get distracted ",
    "You have goals to hit ",
    "Is this urgent? Probably not ",
    "Build > Consume ",
    "Stay in the Zone ",
    "Future You will thank you ",
    "Discipline is freedom ",
    "Create, don't consume ",
    "Focus is your superpower"
];

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "filter_content") {
        currentTopics = request.topics.split(',').map(t => t.trim().toLowerCase()).filter(t => t);
        isZenMode = request.zenMode;
        
        startObserving(); 
        runFilter();
        
        if (isZenMode) enableZenMode(); 
        else disableZenMode();

        highlightCodeBlocks(); 
    } else if (request.action === "reset_content") {
        stopObserving();
        resetPage();
    }
});

function runFilter() {
    if (currentTopics.length === 0) return;

    const cardSelectors = "ytd-rich-item-renderer, ytd-compact-video-renderer,yt-lockup-view-model, ytd-video-renderer, ytd-reel-item-renderer, article, .post, .card, .entry, .bb ,.bc-black-200";
    const cards = document.querySelectorAll(cardSelectors);

    cards.forEach(card => {
        const text = card.innerText.toLowerCase();
        const isRelevant = currentTopics.some(topic => text.includes(topic));

        if (!isRelevant) {
            if (getComputedStyle(card).position === 'static') {
                card.style.position = 'relative';
            }

            if (!card.querySelector('.focus-overlay')) {
                const overlay = document.createElement('div');
                overlay.className = 'focus-overlay';
                
                const randomMsg = productivityMessages[Math.floor(Math.random() * productivityMessages.length)];
                
                overlay.innerHTML = `
                    <div class="focus-message-pill">${randomMsg}</div>
                    <div class="focus-sub-text">Hover to peek (if you must)</div>
                `;
                
                card.appendChild(overlay);
            }
        } 
        else {
            const existingOverlay = card.querySelector('.focus-overlay');
            if (existingOverlay) existingOverlay.remove();
            
            card.style.borderLeft = "4px solid #f4b400"; 
        }
    });
}

function enableZenMode() {
    document.body.classList.add('zen-active');
    document.documentElement.classList.add('zen-active'); 
    const ytApp = document.querySelector('ytd-app');
    if (ytApp) ytApp.classList.add('zen-active');
}

function disableZenMode() {
    document.body.classList.remove('zen-active');
    document.documentElement.classList.remove('zen-active');
    const ytApp = document.querySelector('ytd-app');
    if (ytApp) ytApp.classList.remove('zen-active');
}

function highlightCodeBlocks() {
    const codingKeywords = ['code', 'java', 'script', 'python', 'dev', 'cs', 'cpp', 'html', 'css'];
    const userLikesCode = currentTopics.some(t => codingKeywords.some(k => t.includes(k)));

    if (!userLikesCode) return;

    const codeBlocks = document.querySelectorAll('pre, code');
    codeBlocks.forEach(block => {
        if (block.classList.contains('focus-code-block')) return;
        block.classList.add('focus-code-block');
        
        let html = block.innerHTML;
        // Basic syntax highlighting regex
        html = html.replace(/\b(var|let|const|function|return|if|else|for|while|class|import|from|async|await)\b/g, '<span class="focus-highlight-keyword">$1</span>');
        html = html.replace(/(["'])(?:(?=(\\?))\2.)*?\1/g, '<span class="focus-highlight-string">$&</span>');
        html = html.replace(/(\/\/.*)/g, '<span class="focus-highlight-comment">$1</span>');
        
        block.innerHTML = html;
    });
}

function startObserving() {
    if (observer) return;
    observer = new MutationObserver(() => {
        runFilter();
    });
    observer.observe(document.body, { childList: true, subtree: true });
}

function stopObserving() {
    if (observer) {
        observer.disconnect();
        observer = null;
    }
}

function resetPage() {
    document.querySelectorAll('.focus-overlay').forEach(el => el.remove());
    document.querySelectorAll('*').forEach(el => el.style.borderLeft = "");
    disableZenMode();
}