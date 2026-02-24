document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatMessages = document.getElementById('chat-messages');
    const sendButton = document.getElementById('send-button');
    const newChatBtn = document.getElementById('new-chat-btn');
    const chatHistory = document.getElementById('chat-history');
    const categoryButtons = document.querySelectorAll('.category-btn');
    
    // Session management
    let currentSessionId = `session-${Date.now()}`;
    let sessions = JSON.parse(localStorage.getItem('chatSessions') || '[]');
    
    let currentCategory = 'general';
    
    // Handle category selection
    categoryButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons
            categoryButtons.forEach(btn => btn.classList.remove('active'));
            // Add active class to clicked button
            button.classList.add('active');
            // Update current category
            currentCategory = button.dataset.category;
            // Focus the input field
            userInput.focus();
        });
    });
    
    // Process code blocks and add copy functionality
    function processCodeBlocks(html) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // Process each pre element
        doc.querySelectorAll('pre').forEach(pre => {
            const code = pre.querySelector('code');
            if (!code) return;
            
            // Create container for code block with copy button
            const container = document.createElement('div');
            container.className = 'code-block-container';
            
            // Add copy button
            const copyBtn = document.createElement('button');
            copyBtn.className = 'code-copy-btn';
            copyBtn.innerHTML = '📋 <span>Copy</span>';
            
            // Add language badge if specified
            const language = code.className.match(/language-(\w+)/);
            if (language) {
                const langBadge = document.createElement('div');
                langBadge.className = 'code-language';
                langBadge.textContent = language[1];
                pre.insertBefore(langBadge, pre.firstChild);
            }
            
            // Set up copy functionality
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const codeToCopy = code.textContent;
                navigator.clipboard.writeText(codeToCopy).then(() => {
                    const span = copyBtn.querySelector('span');
                    const originalText = span.textContent;
                    copyBtn.innerHTML = '✓ Copied!';
                    copyBtn.classList.add('copied');
                    setTimeout(() => {
                        copyBtn.innerHTML = '📋 <span>Copy</span>';
                        copyBtn.classList.remove('copied');
                    }, 2000);
                });
            });
            
            pre.appendChild(copyBtn);
            container.appendChild(pre);
            pre.parentNode.replaceChild(container, pre);
        });
        
        return doc.body.innerHTML;
    }

    // Format message with markdown and process code blocks
    function formatMessage(text) {
        // Convert markdown to HTML using marked.js
        const html = marked.parse(text || '');
        // Process code blocks and return the result
        return processCodeBlocks(html);
    }

    // Auto-resize textarea function
    function adjustTextareaHeight() {
        userInput.style.height = 'auto';
        userInput.style.height = (userInput.scrollHeight) + 'px';
    }

    // Initialize
    adjustTextareaHeight();
    
    // Set focus to input on page load
    userInput.focus();
    
    // Initialize first chat
    if (sessions.length > 0) {
        loadSession(sessions[0].id);
    } else {
        newChat();
    }

    // Save session to localStorage
    function saveSession(message = '') {
        const session = {
            id: currentSessionId,
            title: message || 'New Chat',
            timestamp: Date.now(),
            messages: []
        };
        
        // Get all messages in current chat
        const messages = [];
        document.querySelectorAll('.message').forEach(msg => {
            messages.push({
                type: msg.classList.contains('user-message') ? 'user' : 'bot',
                content: msg.querySelector('.message-content p').textContent,
                timestamp: new Date().toISOString()
            });
        });
        
        session.messages = messages;
        
        // Update or add session
        const existingSessionIndex = sessions.findIndex(s => s.id === currentSessionId);
        if (existingSessionIndex >= 0) {
            sessions[existingSessionIndex] = session;
        } else {
            sessions.unshift(session);
        }
        
        // Keep only the last 10 sessions
        sessions = sessions.slice(0, 10);
        localStorage.setItem('chatSessions', JSON.stringify(sessions));
        
        // Update chat history
        renderChatHistory();
    }
    
    // Delete a chat session
    function deleteSession(sessionId, e) {
        e.stopPropagation();
        if (confirm('Are you sure you want to delete this chat?')) {
            sessions = sessions.filter(s => s.id !== sessionId);
            localStorage.setItem('chatSessions', JSON.stringify(sessions));
            
            // If we deleted the current session, start a new one
            if (sessionId === currentSessionId) {
                newChat();
            } else {
                renderChatHistory();
            }
        }
    }

    // Render chat history in sidebar
    function renderChatHistory() {
        chatHistory.innerHTML = '';
        
        // Add a title
        const title = document.createElement('div');
        title.className = 'sidebar-title';
        title.textContent = 'Chat History';
        chatHistory.appendChild(title);
        
        if (sessions.length === 0) {
            const emptyState = document.createElement('div');
            emptyState.className = 'empty-state';
            emptyState.textContent = 'No chats yet';
            chatHistory.appendChild(emptyState);
            return;
        }
        
        sessions.forEach(session => {
            const sessionEl = document.createElement('div');
            sessionEl.className = `chat-session ${session.id === currentSessionId ? 'active' : ''}`;
            
            // Add content with ellipsis
            const content = document.createElement('div');
            content.className = 'chat-session-content';
            content.textContent = session.title.substring(0, 30) + (session.title.length > 30 ? '...' : '');
            content.title = session.title;
            
            // Add delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-chat';
            deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
            deleteBtn.addEventListener('click', (e) => deleteSession(session.id, e));
            
            sessionEl.appendChild(content);
            sessionEl.appendChild(deleteBtn);
            
            sessionEl.addEventListener('click', () => {
                loadSession(session.id);
            });
            
            chatHistory.appendChild(sessionEl);
        });
    }
    
    // Load a chat session
    function loadSession(sessionId) {
        const session = sessions.find(s => s.id === sessionId);
        if (!session) return;
        
        currentSessionId = sessionId;
        chatMessages.innerHTML = '';
        
        // Recreate messages
        session.messages.forEach(msg => {
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${msg.type}-message`;
            
            const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            
            messageDiv.innerHTML = `
                <div class="message-content">
                    <p>${formatMessage(msg.content)}</p>
                    <div class="message-time">${time}</div>
                </div>
            `;
            
            chatMessages.appendChild(messageDiv);
        });
        
        scrollToBottom();
        renderChatHistory();
    }
    
    // Initialize new chat
    function newChat() {
        currentSessionId = `session-${Date.now()}`;
        
        // Clear the chat messages container
        chatMessages.innerHTML = '';
        
        // Add welcome message for new chat
        const welcomeDiv = document.createElement('div');
        welcomeDiv.className = 'welcome-message';
        welcomeDiv.innerHTML = `
            <h2>Welcome to Gemini AI Assistant</h2>
            <p>I'm here to help you with coding, web development, algorithms, and more. How can I assist you today?</p>
            <div class="welcome-features">
                <div class="feature"><i class="fas fa-code"></i> Code Generation</div>
                <div class="feature"><i class="fas fa-question-circle"></i> Problem Solving</div>
                <div class="feature"><i class="fas fa-lightbulb"></i> Learning Assistant</div>
            </div>
        `;
        
        // Create a container for the welcome content
        const welcomeContainer = document.createElement('div');
        welcomeContainer.className = 'welcome-container';
        welcomeContainer.appendChild(welcomeDiv);
        
        // Add the welcome container to the chat messages
        chatMessages.appendChild(welcomeContainer);
        
        // Add a bot message with tips
        const tipsDiv = document.createElement('div');
        tipsDiv.className = 'message bot-message';
        tipsDiv.innerHTML = `
            <div class="message-content">
                <p>💡 <strong>Quick Tips:</strong> Select a category above to get started, or just ask me anything!</p>
                <div class="message-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
        `;
        chatMessages.appendChild(tipsDiv);
        
        // Clear input and focus
        userInput.value = '';
        userInput.focus();
        
        // Scroll to top to ensure welcome message is visible
        chatMessages.scrollTop = 0;
        
        // Update chat history
        renderChatHistory();
    }
    
    // Add user message to chat
    function addUserMessage(message) {
        if (!message.trim()) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message user-message';
        
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        const categoryName = {
            'coding': '💻 Coding',
            'web': '🌐 Web',
            'dsa': '📊 DSA',
            'general': '💬 General'
        }[currentCategory] || '💬 Chat';
        
        messageDiv.innerHTML = `
            <div class="message-category">${categoryName}</div>
            <div class="message-content">
                <p>${formatMessage(message)}</p>
                <div class="message-time">${timeString}</div>
            </div>
        `;
        chatMessages.appendChild(messageDiv);
        scrollToBottom();
    }
    
    // Add bot message to chat
    function addBotMessage(message) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';
        
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageDiv.innerHTML = `
            <div class="message-content">
                <p>${formatMessage(message)}</p>
                <div class="message-time">${timeString}</div>
            </div>
        `;
        chatMessages.appendChild(messageDiv);
        scrollToBottom();
        saveSession(message);
    }
    
    // Show typing indicator
    function showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message typing-indicator';
        typingDiv.id = 'typing-indicator';
        typingDiv.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
        chatMessages.appendChild(typingDiv);
        scrollToBottom();
    }
    
    // Hide typing indicator
    function hideTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    // Scroll to bottom of chat
    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Event Listeners
    newChatBtn.addEventListener('click', (e) => {
        e.preventDefault();
        newChat();
    });

    // Handle form submission
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const message = userInput.value.trim();
        if (!message) return;
        
        // Add user message to chat
        addUserMessage(message);
        userInput.value = '';
        adjustTextareaHeight();
        
        // Show typing indicator
        showTypingIndicator();
        
        // Add category context to the message
        const messageWithContext = `[${currentCategory}] ${message}`;
        
        try {
            // Send message to server
            const response = await fetch('/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    message: messageWithContext,
                    category: currentCategory
                })
            });
            
            const data = await response.json();
            
            // Hide typing indicator
            hideTypingIndicator();
            
            if (data.status === 'success') {
                // Add bot response to chat
                addBotMessage(data.response);
            } else {
                throw new Error(data.response || 'Something went wrong');
            }
        } catch (error) {
            // Hide typing indicator
            hideTypingIndicator();
            
            // Show error message
            addBotMessage(`Sorry, I encountered an error: ${error.message}`);
            console.error('Error:', error);
        }
    });

    // Auto-resize textarea as user types
    userInput.addEventListener('input', adjustTextareaHeight);

    // Handle Enter key for new line (Shift+Enter to send)
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            chatForm.dispatchEvent(new Event('submit'));
        }
    });
});
