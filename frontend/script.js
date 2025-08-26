class Translator {
    constructor() {
        this.API_BASE_URL = 'http://localhost:3000';
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.testConnection();
    }

    cacheElements() {
        this.elements = {
            inputText: document.getElementById('inputText'),
            outputText: document.getElementById('outputText'),
            fromLang: document.getElementById('fromLang'),
            toLang: document.getElementById('toLang'),
            translateBtn: document.getElementById('translateBtn'),
            swapBtn: document.getElementById('swapBtn'),
            micBtn: document.getElementById('micBtn'),
            speakBtn: document.getElementById('speakBtn'),
            copyBtn: document.getElementById('copyBtn'),
            clearInput: document.getElementById('clearInput'),
            status: document.getElementById('status')
        };
    }

    bindEvents() {
        this.elements.translateBtn.addEventListener('click', () => this.translate());
        this.elements.swapBtn.addEventListener('click', () => this.swapLanguages());
        this.elements.micBtn.addEventListener('click', () => this.startSpeechRecognition());
        this.elements.speakBtn.addEventListener('click', () => this.speakText());
        this.elements.copyBtn.addEventListener('click', () => this.copyTranslation());
        this.elements.clearInput.addEventListener('click', () => this.clearInputText());

        // Translate on Ctrl+Enter
        this.elements.inputText.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                e.preventDefault();
                this.translate();
            }
        });
    }

    async testConnection() {
        try {
            const response = await fetch(`${this.API_BASE_URL}/health`);
            const data = await response.json();
            this.showStatus('API Connected successfully!', 'success');
        } catch (error) {
            this.showStatus('API connection failed. Please start the backend server.', 'error');
        }
    }

    async translate() {
        const text = this.elements.inputText.value.trim();
        const from = this.elements.fromLang.value;
        const to = this.elements.toLang.value;

        if (!text) {
            this.showStatus('Please enter some text to translate.', 'error');
            return;
        }

        this.setLoading(true);

        try {
            const response = await fetch(`${this.API_BASE_URL}/translate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ text, from, to })
            });

            const data = await response.json();

            if (data.success) {
                this.elements.outputText.value = data.translation;
                this.showStatus('Translation successful!', 'success');
                
                // Update from language if it was auto-detected
                if (from === 'auto' && data.fromLanguage) {
                    this.elements.fromLang.value = data.fromLanguage;
                }
            } else {
                throw new Error(data.error);
            }

        } catch (error) {
            console.error('Translation error:', error);
            this.showStatus(error.message || 'Translation failed. Please try again.', 'error');
            this.elements.outputText.value = 'Error: Could not translate.';
        } finally {
            this.setLoading(false);
        }
    }

    swapLanguages() {
        const tempLang = this.elements.fromLang.value;
        this.elements.fromLang.value = this.elements.toLang.value;
        this.elements.toLang.value = tempLang;

        const tempText = this.elements.inputText.value;
        this.elements.inputText.value = this.elements.outputText.value;
        this.elements.outputText.value = tempText;
    }

    startSpeechRecognition() {
        if (!('webkitSpeechRecognition' in window)) {
            this.showStatus('Speech recognition not supported in this browser.', 'error');
            return;
        }

        const recognition = new webkitSpeechRecognition();
        recognition.lang = this.elements.fromLang.value;
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.start();
        this.elements.micBtn.innerHTML = '<i class="fas fa-circle"></i>';
        this.showStatus('Listening...', 'success');

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            this.elements.inputText.value = transcript;
            this.elements.micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
            this.translate();
        };

        recognition.onerror = (event) => {
            this.elements.micBtn.innerHTML = '<i class="fas fa-microphone"></i>';
            this.showStatus('Error: ' + event.error, 'error');
        };
    }

    speakText() {
        const text = this.elements.outputText.value;
        if (!text) {
            this.showStatus('No text to speak.', 'error');
            return;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = this.elements.toLang.value;
        speechSynthesis.speak(utterance);
    }

    copyTranslation() {
        const text = this.elements.outputText.value;
        if (!text) {
            this.showStatus('No text to copy.', 'error');
            return;
        }

        navigator.clipboard.writeText(text).then(() => {
            this.showStatus('Translation copied to clipboard!', 'success');
        });
    }

    clearInputText() {
        this.elements.inputText.value = '';
        this.elements.outputText.value = '';
        this.showStatus('Text cleared.', 'success');
    }

    setLoading(loading) {
        this.elements.translateBtn.disabled = loading;
        this.elements.translateBtn.innerHTML = loading 
            ? '<i class="fas fa-spinner fa-spin"></i> Translating...' 
            : '<i class="fas fa-exchange-alt"></i> Translate';
        
        if (loading) {
            this.elements.translateBtn.classList.add('loading');
        } else {
            this.elements.translateBtn.classList.remove('loading');
        }
    }

    showStatus(message, type = '') {
        this.elements.status.textContent = message;
        this.elements.status.className = 'status';
        if (type) {
            this.elements.status.classList.add(type);
        }
        
        setTimeout(() => {
            this.elements.status.textContent = '';
            this.elements.status.className = 'status';
        }, 5000);
    }
}

// Initialize the translator when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new Translator();
});