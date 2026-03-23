// Backend proxy (keeps HF token off the browser)
// Netlify will host this at: /.netlify/functions/chat
const API_URL = "/.netlify/functions/chat";
const MODEL_NAME = "meta-llama/Llama-3.1-8B-Instruct";

// SECURITY: Do not put Hugging Face tokens in frontend code.
// Set it on Netlify as an environment variable named `HF_TOKEN`.

// DOM Elements
const chatContainer = document.getElementById('chat-container');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const clearBtn = document.getElementById('clear-btn');
const typingIndicator = document.getElementById('typing-indicator');

// Conversation History
let conversationHistory = [];

/**
 * Appends a message to the chat UI
 * @param {string} text - The message content
 * @param {boolean} isUser - Whether the message is from the user
 * @param {boolean} isError - Whether the message is an error
 */
const appendMessage = (text, isUser = false, isError = false) => {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    messageDiv.classList.add(isUser ? 'user-message' : 'bot-message');

    const bubble = document.createElement('div');
    bubble.classList.add('bubble');
    if (isError) bubble.classList.add('error-message');

    // Convert newlines to breaks for basic formatting
    bubble.innerText = text;

    messageDiv.appendChild(bubble);
    chatContainer.appendChild(messageDiv);

    // Auto-scroll to bottom
    chatContainer.scrollTop = chatContainer.scrollHeight;
};

/**
 * Handles the sending of a message
 */
async function handleSendMessage() {
    const text = userInput.value.trim();
    if (!text) return;

    // Reset input
    userInput.value = '';
    userInput.style.height = 'auto'; // Reset height

    // Show user message
    appendMessage(text, true);

    // Add to history
    conversationHistory.push({ role: "user", content: text });

    // Show typing indicator
    typingIndicator.classList.remove('hidden');
    chatContainer.scrollTop = chatContainer.scrollHeight;

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: MODEL_NAME,
                messages: conversationHistory,
                max_tokens: 500,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            const errorMsg = data.error || "Failed to get a response from Mistral.";
            throw new Error(errorMsg);
        }

        const botResponse = data.choices[0].message.content;

        // Hide typing indicator
        typingIndicator.classList.add('hidden');

        // Show bot message
        appendMessage(botResponse, false);

        // Add bot response to history
        conversationHistory.push({ role: "assistant", content: botResponse });

    } catch (error) {
        console.error("Error calling Hugging Face API:", error);
        typingIndicator.classList.add('hidden');
        
        // Handle both network errors and API error objects
        let displayError = "An unexpected error occurred.";
        if (error.message) displayError = error.message;
        
        appendMessage(`Error: ${displayError}`, false, true);
    }
}

// Event Listeners
sendBtn.addEventListener('click', handleSendMessage);

userInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
    }
});

userInput.addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

clearBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear the conversation?')) {
        chatContainer.innerHTML = `
            <div class="message bot-message">
                <div class="bubble">
                    Chat cleared. How can I help you now?
                </div>
            </div>`;
        conversationHistory = [];
    }
});
