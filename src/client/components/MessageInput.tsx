import React, { useState, KeyboardEvent } from 'react';

interface MessageInputProps {
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, isLoading }) => {
  const [message, setMessage] = useState('');

  const handleSend = () => {
    if (message.trim() && !isLoading) {
      onSendMessage(message);
      setMessage('');
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex items-end space-x-4">
      <div className="flex-1">
        <div className="relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="💬 Type your message here... (Press Enter to send, Shift+Enter for new line)"
            className="w-full px-4 py-3 glass-effect rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-transparent text-white placeholder-white/60 transition-all duration-300"
            rows={3}
            disabled={isLoading}
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          />
          <div className="absolute bottom-3 right-3 text-white/40 text-xs">
            {message.length}/500
          </div>
        </div>
      </div>
      
      <button
        onClick={handleSend}
        disabled={!message.trim() || isLoading}
        className={`px-6 py-3 rounded-2xl font-medium transition-all duration-300 flex items-center space-x-2 ${
          message.trim() && !isLoading
            ? 'gradient-bg-alt text-white hover:shadow-xl transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-2 focus:ring-offset-transparent'
            : 'glass-effect text-white/40 cursor-not-allowed'
        }`}
      >
        {isLoading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            <span>Sending...</span>
          </>
        ) : (
          <>
            <span className="text-lg">🚀</span>
            <span>Send</span>
          </>
        )}
      </button>
    </div>
  );
};

export default MessageInput;
