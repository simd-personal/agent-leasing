import React, { useState, useRef, useEffect } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { Message } from '../types/chat';

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',
      content: "Hello! I'm your AI leasing assistant. I can help you with:\n\n• Checking unit availability\n• Getting pricing information\n• Understanding pet policies\n• Answering general questions\n\nWhat would you like to know about our properties?",
      timestamp: new Date(),
      confidence: 1.0,
      toolsUsed: []
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: content.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: content.trim() }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: data.response.message,
          timestamp: new Date(),
          confidence: data.response.confidence,
          toolsUsed: data.response.toolsUsed,
          metadata: data.response.metadata
        };

        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error(data.message || 'Failed to get response');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: "I'm sorry, but I encountered an error while processing your request. Please try again or contact our leasing office directly.",
        timestamp: new Date(),
        confidence: 0.1,
        toolsUsed: [],
        metadata: { error: true }
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: '1',
        type: 'assistant',
        content: "Hello! I'm your AI leasing assistant. I can help you with:\n\n• Checking unit availability\n• Getting pricing information\n• Understanding pet policies\n• Answering general questions\n\nWhat would you like to know about our properties?",
        timestamp: new Date(),
        confidence: 1.0,
        toolsUsed: []
      }
    ]);
  };

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
      <div className="bg-primary-600 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Chat with AI Assistant</h2>
          <button
            onClick={handleClearChat}
            className="text-primary-100 hover:text-white text-sm transition-colors"
          >
            Clear Chat
          </button>
        </div>
        <p className="text-primary-100 text-sm mt-1">
          Ask me anything about our properties, availability, pricing, or policies
        </p>
      </div>
      
      <div className="h-96 overflow-y-auto p-4">
        <MessageList messages={messages} />
        {isLoading && (
          <div className="flex items-center space-x-2 text-gray-500 mb-4">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
            <span className="text-sm">AI is thinking...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="border-t border-gray-200 p-4">
        <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
};

export default ChatInterface;
