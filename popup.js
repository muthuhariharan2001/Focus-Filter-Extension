document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('topicsInput');
    const zenToggle = document.getElementById('zenToggle');
    const minutesDisplay = document.getElementById('minutesSaved');
    const applyBtn = document.getElementById('applyBtn');
    const resetBtn = document.getElementById('resetBtn');
  
    chrome.storage.local.get(['focusTopics', 'zenMode', 'startTime', 'savedMinutes'], (data) => {
        // Restore Inputs
        if (data.focusTopics) input.value = data.focusTopics;
        if (data.zenMode) zenToggle.checked = data.zenMode;
        
        const savedMins = data.savedMinutes || 0;
        let currentSessionMins = 0;

        if (data.startTime) {
            const now = Date.now();
            currentSessionMins = Math.floor((now - data.startTime) / 60000);
        }

        minutesDisplay.innerText = savedMins + currentSessionMins;
    });
  
    applyBtn.addEventListener('click', () => {
      const topics = input.value;
      const isZen = zenToggle.checked;
      
      chrome.storage.local.get(['startTime'], (result) => {
          if (!result.startTime) {
              chrome.storage.local.set({ startTime: Date.now() });
          }
      });

      chrome.storage.local.set({ 
          focusTopics: topics, 
          zenMode: isZen 
      });
  
      sendMessageToActiveTab({ 
        action: "filter_content", 
        topics: topics,
        zenMode: isZen
      });
      
      window.close(); 
    });
  
    resetBtn.addEventListener('click', () => {
        chrome.storage.local.get(['startTime', 'savedMinutes'], (data) => {
            let total = data.savedMinutes || 0;
            if (data.startTime) {
                const sessionMins = Math.floor((Date.now() - data.startTime) / 60000);
                total += sessionMins;
            }

            chrome.storage.local.set({ 
                savedMinutes: total, 
                startTime: null 
            });

            minutesDisplay.innerText = total;
        });

        sendMessageToActiveTab({ action: "reset_content" });
    });

    function sendMessageToActiveTab(msg) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if(tabs[0] && tabs[0].id) {
                chrome.tabs.sendMessage(tabs[0].id, msg, (response) => {
                    if (chrome.runtime.lastError) {
                        console.log("Please refresh the page content.");
                    }
                });
            }
        });
    }
});