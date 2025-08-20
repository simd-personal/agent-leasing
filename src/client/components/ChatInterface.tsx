import React, { useState, useRef, useEffect } from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import { Message } from '../types/chat';

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      type: 'assistant',
      content: "Hey there! 👋 I'm your AI leasing assistant, ready to help you find your perfect home! 🏠\n\nI can help you with:\n\n✨ Checking unit availability\n💰 Getting pricing information\n🐕 Understanding pet policies\n🎯 Answering any questions\n\nWhat would you like to know about our amazing properties?",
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
        content: "Oops! 😅 I encountered a little hiccup while processing your request. Let's try again or feel free to contact our leasing office directly!",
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
        content: "Hey there! 👋 I'm your AI leasing assistant, ready to help you find your perfect home! 🏠\n\nI can help you with:\n\n✨ Checking unit availability\n💰 Getting pricing information\n🐕 Understanding pet policies\n🎯 Answering any questions\n\nWhat would you like to know about our amazing properties?",
        timestamp: new Date(),
        confidence: 1.0,
        toolsUsed: []
      }
    ]);
  };

  return (
    <div className="relative min-h-screen gradient-bg gradient-animate">
      {/* Floating background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-20 h-20 bg-white/10 rounded-full floating-animation"></div>
        <div className="absolute top-40 right-20 w-16 h-16 bg-white/10 rounded-full floating-animation" style={{ animationDelay: '2s' }}></div>
        <div className="absolute bottom-40 left-20 w-12 h-12 bg-white/10 rounded-full floating-animation" style={{ animationDelay: '4s' }}></div>
        <div className="absolute bottom-20 right-10 w-24 h-24 bg-white/10 rounded-full floating-animation" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="glass-effect rounded-3xl p-6 mb-6 bounce-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 gradient-bg-alt rounded-2xl flex items-center justify-center pulse-glow">
                <span className="text-white text-xl font-bold">🏠</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">AI Leasing Assistant</h1>
                <p className="text-white/80 text-sm">Your friendly guide to finding the perfect home</p>
              </div>
            </div>
            <button
              onClick={handleClearChat}
              className="glass-effect text-white px-4 py-2 rounded-xl hover:bg-white/20 transition-all duration-300 text-sm font-medium"
            >
              🔄 New Chat
            </button>
          </div>
        </div>

        {/* Chat Container */}
        <div className="glass-effect rounded-3xl overflow-hidden shadow-2xl">
          {/* Messages Area */}
          <div className="h-96 overflow-y-auto p-6 scrollbar-custom">
            <MessageList messages={messages} />
            {isLoading && (
              <div className="flex items-center space-x-3 text-white/80 mb-4 slide-in-left">
                <div className="w-10 h-10 gradient-bg-alt rounded-full flex items-center justify-center">
                  <span className="text-white text-lg">🤖</span>
                </div>
                <div className="glass-effect rounded-2xl px-4 py-3">
                  <div className="typing-indicator">
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                    <div className="typing-dot"></div>
                  </div>
                  <p className="text-sm text-white/80 mt-2">AI is thinking...</p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Input Area */}
          <div className="border-t border-white/20 p-6">
            <MessageInput onSendMessage={handleSendMessage} isLoading={isLoading} />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 glass-effect rounded-2xl p-4">
          <p className="text-white/80 text-sm mb-3 text-center">💡 Quick actions:</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {[
              "Check availability",
              "What's the pricing?",
              "Pet policy info",
              "Schedule a tour"
            ].map((action, index) => (
              <button
                key={index}
                onClick={() => handleSendMessage(action)}
                disabled={isLoading}
                className="glass-effect text-white px-3 py-2 rounded-xl hover:bg-white/20 transition-all duration-300 text-sm font-medium transform hover:scale-105"
              >
                {action}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
