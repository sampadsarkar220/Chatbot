from flask import Flask, render_template, request, jsonify
import google.generativeai as genai
import os
from datetime import datetime

app = Flask(__name__)

# Configure Gemini API
GOOGLE_API_KEY = "AIzaSyAeG5gJafQeyyNXg3vtgqpsIHmCtLLNTQM"
genai.configure(api_key=GOOGLE_API_KEY)

# Initialize Gemini 2.5 Flash
model = genai.GenerativeModel("gemini-2.5-flash")

# Chat history (optional)
chat_history = []

# Generation config
generation_config = {
    "temperature": 0.9,
    "top_p": 1,
    "top_k": 1,
    "max_output_tokens": 2048,
}

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    user_message = request.json.get('message', '')
    
    try:
        # Add context based on the category if present
        if user_message.startswith('[') and ']' in user_message:
            category = user_message[1:user_message.index(']')].lower()
            context = {
                'coding': 'You are a coding assistant. Provide detailed code examples and explanations.',
                'web': 'You are a web development expert. Focus on HTML, CSS, JavaScript, and modern frameworks.',
                'dsa': 'You are a data structures and algorithms expert. Provide optimized solutions with time/space complexity analysis.',
                'general': 'You are a helpful AI assistant. Provide clear and concise answers.'
            }.get(category, '')
            
            if context:
                user_message = f"{context}\n\nUser: {user_message[user_message.index(']')+2:]}"
        
        # Use Gemini 2.5 Flash
        response = model.generate_content(
            user_message,
            generation_config=generation_config,
            stream=False
        )
        
        # Get the response text
        bot_response = response.text
        
        # Add to chat history
        chat_history.append({
            'user': user_message,
            'bot': bot_response,
            'timestamp': datetime.now().isoformat()
        })
        
        return jsonify({
            'status': 'success',
            'response': bot_response
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'response': str(e)
        }), 500

if __name__ == '__main__':
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static', exist_ok=True)
    app.run(debug=True, port=5000)
