/* PulseMind GenAI Health Assistant - Frontend Engine */

document.addEventListener('DOMContentLoaded', () => {
    // State Management
    let apiKey = localStorage.getItem('pulsemind_gemini_key') || '';
    let ttsEnabled = true;
    let selectedBodyRegion = 'General';
    let chatHistory = [];

    // UI Elements
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const keyModalBtn = document.getElementById('key-modal-btn');
    const keyStatusText = document.getElementById('key-status-text');
    const keyModal = document.getElementById('key-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const saveKeyBtn = document.getElementById('save-key-btn');
    const apiKeyInput = document.getElementById('api-key-input');
    const emergencyAlert = document.getElementById('emergency-alert');

    // Update Key Status Indicator
    function updateKeyStatus() {
        if (apiKey) {
            keyStatusText.textContent = 'Gemini API Connected';
            keyStatusText.style.color = '#10b981';
            apiKeyInput.value = apiKey;
        } else {
            keyStatusText.textContent = 'Set API Key';
            keyStatusText.style.color = 'inherit';
        }
    }
    updateKeyStatus();

    // Theme Toggle
    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        themeToggleBtn.innerHTML = newTheme === 'dark' ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
    });

    // Key Modal Handlers
    keyModalBtn.addEventListener('click', () => keyModal.style.display = 'flex');
    closeModalBtn.addEventListener('click', () => keyModal.style.display = 'none');
    saveKeyBtn.addEventListener('click', () => {
        apiKey = apiKeyInput.value.trim();
        localStorage.setItem('pulsemind_gemini_key', apiKey);
        updateKeyStatus();
        keyModal.style.display = 'none';
    });

    // Tab Navigation
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const target = btn.getAttribute('data-tab');
            document.getElementById(target).classList.add('active');
        });
    });

    // Interactive SVG Body Map
    const bodyParts = document.querySelectorAll('.body-part');
    const bodyChips = document.querySelectorAll('.chip');

    function setActiveRegion(regionName) {
        selectedBodyRegion = regionName;
        bodyChips.forEach(chip => {
            if (chip.getAttribute('data-region') === regionName) {
                chip.classList.add('active');
            } else {
                chip.classList.remove('active');
            }
        });

        bodyParts.forEach(part => {
            if (part.getAttribute('data-part') === regionName) {
                part.classList.add('selected');
            } else {
                part.classList.remove('selected');
            }
        });
    }

    bodyParts.forEach(part => {
        part.addEventListener('click', () => {
            const partName = part.getAttribute('data-part');
            setActiveRegion(partName);
            const textElem = document.getElementById('symptom-text');
            if (!textElem.value.includes(partName)) {
                textElem.value = textElem.value ? `${textElem.value} (${partName})` : `Discomfort in ${partName}`;
            }
        });
    });

    bodyChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const region = chip.getAttribute('data-region');
            setActiveRegion(region);
        });
    });

    // Helper Fetch Wrapper with Gemini Header
    async function apiFetch(endpoint, data) {
        const headers = { 'Content-Type': 'application/json' };
        if (apiKey) {
            headers['X-Gemini-Key'] = apiKey;
        }
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(data)
        });
        if (!res.ok) {
            throw new Error(`HTTP Error ${res.status}`);
        }
        return await res.json();
    }

    // SYMPTOM EXPLAINER FORM HANDLER
    const symptomForm = document.getElementById('symptom-form');
    const symptomSubmitBtn = document.getElementById('symptom-submit-btn');
    const symptomResults = document.getElementById('symptom-results-container');
    const printReportBtn = document.getElementById('print-symptom-report-btn');

    symptomForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const symptoms = document.getElementById('symptom-text').value.trim();
        const age = document.getElementById('symptom-age').value;
        const duration = document.getElementById('symptom-duration').value;

        if (!symptoms) return;

        symptomSubmitBtn.disabled = true;
        symptomSubmitBtn.innerHTML = '<span class="spinner"></span> Analyzing Symptoms...';
        symptomResults.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <span class="spinner" style="width: 32px; height: 32px; border-width: 4px;"></span>
                <p style="margin-top: 1rem; color: var(--text-muted);">PulseMind GenAI is evaluating symptoms & medical literature...</p>
            </div>
        `;

        try {
            const data = await apiFetch('/api/ai/symptom-check', {
                symptoms: symptoms,
                body_region: selectedBodyRegion,
                age: age,
                duration: duration
            });

            renderSymptomResults(data);
            saveToHealthLog(symptoms, selectedBodyRegion, data.triage_level);

            if (data.is_emergency) {
                emergencyAlert.style.display = 'block';
            } else {
                emergencyAlert.style.display = 'none';
            }
        } catch (err) {
            symptomResults.innerHTML = `
                <div class="result-card" style="border-color: #ef4444;">
                    <p style="color: #ef4444;"><strong>Error:</strong> Failed to complete GenAI analysis. Please check your network or try again.</p>
                </div>
            `;
        } finally {
            symptomSubmitBtn.disabled = false;
            symptomSubmitBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Analyze Symptoms with AI';
        }
    });

    function renderSymptomResults(data) {
        let badgeClass = 'mild';
        if (data.triage_level.includes('Doctor') || data.triage_level.includes('Recommended')) badgeClass = 'doctor';
        if (data.triage_level.includes('Emergency') || data.is_emergency) badgeClass = 'emergency';

        printReportBtn.style.display = 'inline-flex';

        symptomResults.innerHTML = `
            <div class="result-card">
                <div class="triage-badge ${badgeClass}">
                    <i class="fa-solid fa-triangle-exclamation"></i> Triage Level: ${data.triage_level}
                </div>
                <p style="font-size: 0.95rem; line-height: 1.6; margin-bottom: 1rem;">${data.summary}</p>

                <h4 class="section-subtitle"><i class="fa-solid fa-microscope"></i> Potential Factors & Causes:</h4>
                <ul class="result-list">
                    ${data.possible_causes.map(c => `
                        <li><strong>${c.condition}</strong> (${c.commonality}): ${c.description}</li>
                    `).join('')}
                </ul>

                <h4 class="section-subtitle"><i class="fa-solid fa-house-medical"></i> Supportive Self-Care Steps:</h4>
                <ul class="result-list">
                    ${data.home_care_steps.map(step => `<li>${step}</li>`).join('')}
                </ul>

                <h4 class="section-subtitle"><i class="fa-solid fa-user-doctor"></i> Questions to Ask Your Doctor:</h4>
                <ul class="result-list">
                    ${data.questions_for_doctor.map(q => `<li>"${q}"</li>`).join('')}
                </ul>

                <div style="font-size: 0.8rem; color: var(--text-muted); border-top: 1px solid var(--border-color); padding-top: 0.75rem; margin-top: 1rem;">
                    <i class="fa-solid fa-shield-halved"></i> ${data.disclaimer}
                </div>
            </div>
        `;
    }

    // PRINT / DOWNLOAD SUMMARY
    printReportBtn.addEventListener('click', () => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head><title>PulseMind GenAI Health Summary</title></head>
            <body style="font-family: sans-serif; padding: 2rem; line-height: 1.6;">
                <h2>PulseMind GenAI - Health & Symptom Summary Report</h2>
                <p><strong>Generated At:</strong> ${new Date().toLocaleString()}</p>
                <hr/>
                ${symptomResults.innerHTML}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
    });

    // PREVENTIVE BLUEPRINT FORM HANDLER
    const blueprintForm = document.getElementById('blueprint-form');
    const blueprintSubmitBtn = document.getElementById('blueprint-submit-btn');
    const blueprintResults = document.getElementById('blueprint-results-container');

    blueprintForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ageGroup = document.getElementById('blueprint-age').value;
        const sex = document.getElementById('blueprint-sex').value;
        const lifestyle = document.getElementById('blueprint-lifestyle').value;
        const focusBoxes = document.querySelectorAll('input[name="focus"]:checked');
        const focusAreas = Array.from(focusBoxes).map(b => b.value);

        blueprintSubmitBtn.disabled = true;
        blueprintSubmitBtn.innerHTML = '<span class="spinner"></span> Generating Blueprint...';
        blueprintResults.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <span class="spinner" style="width: 32px; height: 32px; border-width: 4px;"></span>
                <p style="margin-top: 1rem; color: var(--text-muted);">Synthesizing personalized preventive care plan...</p>
            </div>
        `;

        try {
            const data = await apiFetch('/api/ai/preventive-blueprint', {
                age_group: ageGroup,
                biological_sex: sex,
                lifestyle: lifestyle,
                focus_areas: focusAreas
            });

            renderBlueprintResults(data);
        } catch (err) {
            blueprintResults.innerHTML = `<p style="color:#ef4444;">Failed to generate preventive plan.</p>`;
        } finally {
            blueprintSubmitBtn.disabled = false;
            blueprintSubmitBtn.innerHTML = '<i class="fa-solid fa-sparkles"></i> Generate Preventive Care Blueprint';
        }
    });

    function renderBlueprintResults(data) {
        blueprintResults.innerHTML = `
            <div class="result-card">
                <h3 style="font-weight: 700; margin-bottom: 0.5rem;">${data.title}</h3>
                <p style="font-size: 0.925rem; line-height: 1.5; margin-bottom: 1rem; color: var(--text-muted);">${data.overview}</p>

                <h4 class="section-subtitle"><i class="fa-solid fa-stethoscope"></i> Recommended Health Screenings:</h4>
                <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 1rem;">
                    ${data.screening_recommendations.map(s => `
                        <div style="background: rgba(255,255,255,0.04); border: 1px solid var(--border-color); padding: 0.75rem; border-radius: var(--radius-sm);">
                            <strong>${s.test}</strong> (${s.frequency})
                            <div style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.2rem;">${s.purpose}</div>
                        </div>
                    `).join('')}
                </div>

                <h4 class="section-subtitle"><i class="fa-solid fa-carrot"></i> Nutrition & Physical Habits:</h4>
                <ul class="result-list">
                    ${data.nutrition_guidelines.map(g => `<li>${g}</li>`).join('')}
                    ${data.physical_activity_plan.map(a => `<li>${a}</li>`).join('')}
                </ul>

                <h4 class="section-subtitle"><i class="fa-solid fa-vial"></i> Key Biomarkers to Monitor:</h4>
                <p style="font-size: 0.9rem;">${data.key_biomarkers.join(' • ')}</p>
            </div>
        `;
    }

    // JARGON DECIPHERER FORM HANDLER
    const jargonForm = document.getElementById('jargon-form');
    const jargonSubmitBtn = document.getElementById('jargon-submit-btn');
    const jargonResults = document.getElementById('jargon-results-container');

    jargonForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = document.getElementById('jargon-input').value.trim();
        if (!text) return;

        jargonSubmitBtn.disabled = true;
        jargonSubmitBtn.innerHTML = '<span class="spinner"></span> Deciphering Jargon...';
        jargonResults.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <span class="spinner" style="width: 32px; height: 32px; border-width: 4px;"></span>
                <p style="margin-top: 1rem; color: var(--text-muted);">Translating clinical terms into plain English...</p>
            </div>
        `;

        try {
            const data = await apiFetch('/api/ai/decipher-jargon', { text: text });
            renderJargonResults(data);
        } catch (err) {
            jargonResults.innerHTML = `<p style="color:#ef4444;">Failed to translate jargon.</p>`;
        } finally {
            jargonSubmitBtn.disabled = false;
            jargonSubmitBtn.innerHTML = '<i class="fa-solid fa-language"></i> Translate to Plain English';
        }
    });

    function renderJargonResults(data) {
        jargonResults.innerHTML = `
            <div class="result-card">
                <p style="font-size: 0.95rem; line-height: 1.6; margin-bottom: 1rem;">${data.simplified_summary}</p>

                <h4 class="section-subtitle"><i class="fa-solid fa-list-check"></i> Term Breakdown:</h4>
                ${data.breakdown.map(b => `
                    <div style="background: rgba(255,255,255,0.04); border: 1px solid var(--border-color); padding: 0.75rem; border-radius: var(--radius-sm); margin-bottom: 0.5rem;">
                        <span style="color: var(--primary); font-weight: 700;">${b.term}:</span> ${b.plain_meaning}
                        <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">${b.normal_range_note}</div>
                    </div>
                `).join('')}

                <h4 class="section-subtitle"><i class="fa-solid fa-bullseye"></i> Key Takeaway:</h4>
                <p style="font-size: 0.9rem; line-height: 1.5;">${data.actionable_takeaway}</p>
            </div>
        `;
    }

    // AI VOICE & CHAT COMPANION
    const chatMessages = document.getElementById('chat-messages');
    const chatInput = document.getElementById('chat-input');
    const chatSendBtn = document.getElementById('chat-send-btn');
    const micBtn = document.getElementById('mic-btn');
    const toggleTtsBtn = document.getElementById('toggle-speech-synthesis-btn');
    const ttsStatus = document.getElementById('tts-status');

    toggleTtsBtn.addEventListener('click', () => {
        ttsEnabled = !ttsEnabled;
        ttsStatus.textContent = ttsEnabled ? 'ON' : 'OFF';
    });

    function speakText(text) {
        if (!ttsEnabled || !('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }

    async function sendChatMessage() {
        const text = chatInput.value.trim();
        if (!text) return;

        // Render User Message
        const userBubble = document.createElement('div');
        userBubble.className = 'chat-bubble user';
        userBubble.textContent = text;
        chatMessages.appendChild(userBubble);
        chatInput.value = '';
        chatMessages.scrollTop = chatMessages.scrollHeight;

        chatHistory.push({ role: 'user', content: text });

        // Temporary bot loading bubble
        const botBubble = document.createElement('div');
        botBubble.className = 'chat-bubble bot';
        botBubble.innerHTML = '<span class="spinner"></span> AI is thinking...';
        chatMessages.appendChild(botBubble);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        try {
            const data = await apiFetch('/api/ai/chat', { messages: chatHistory });
            botBubble.textContent = data.reply;
            chatHistory.push({ role: 'assistant', content: data.reply });
            speakText(data.reply);

            if (data.is_emergency) {
                emergencyAlert.style.display = 'block';
            }
        } catch (err) {
            botBubble.textContent = 'Sorry, I encountered an issue responding. Please try again.';
        }
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    chatSendBtn.addEventListener('click', sendChatMessage);
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendChatMessage();
    });

    // Speech Recognition Setup
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => micBtn.classList.add('listening');
        recognition.onend = () => micBtn.classList.remove('listening');
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            chatInput.value = transcript;
            sendChatMessage();
        };

        micBtn.addEventListener('click', () => {
            if (micBtn.classList.contains('listening')) {
                recognition.stop();
            } else {
                recognition.start();
            }
        });
    } else {
        micBtn.style.display = 'none';
    }

    // LOCAL STORAGE HEALTH LOGS
    const healthLogContainer = document.getElementById('health-log-container');
    const clearLogsBtn = document.getElementById('clear-logs-btn');

    function loadHealthLogs() {
        const logs = JSON.parse(localStorage.getItem('pulsemind_health_logs') || '[]');
        if (logs.length === 0) {
            healthLogContainer.innerHTML = `<p style="text-align: center; color: var(--text-muted); padding: 2rem;">No health logs saved yet. Evaluated symptoms will appear here.</p>`;
            return;
        }

        healthLogContainer.innerHTML = logs.map((log, index) => `
            <div class="log-item">
                <div>
                    <strong>${log.symptoms}</strong> (${log.region})
                    <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">
                        ${log.date} • Triage: ${log.triage}
                    </div>
                </div>
                <button class="btn-icon" onclick="deleteLog(${index})" style="color: #ef4444;" title="Delete Log">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join('');
    }

    function saveToHealthLog(symptoms, region, triage) {
        const logs = JSON.parse(localStorage.getItem('pulsemind_health_logs') || '[]');
        logs.unshift({
            symptoms: symptoms,
            region: region,
            triage: triage,
            date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        localStorage.setItem('pulsemind_health_logs', JSON.stringify(logs));
        loadHealthLogs();
    }

    window.deleteLog = function(index) {
        const logs = JSON.parse(localStorage.getItem('pulsemind_health_logs') || '[]');
        logs.splice(index, 1);
        localStorage.setItem('pulsemind_health_logs', JSON.stringify(logs));
        loadHealthLogs();
    };

    clearLogsBtn.addEventListener('click', () => {
        localStorage.removeItem('pulsemind_health_logs');
        loadHealthLogs();
    });

    loadHealthLogs();
});
