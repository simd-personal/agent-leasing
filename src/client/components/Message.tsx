import React, { useState } from 'react';
import { Message as MessageType } from '../types/chat';

interface MessageProps {
  message: MessageType;
}

const Message: React.FC<MessageProps> = ({ message }) => {
  const [showMetadata, setShowMetadata] = useState(false);

  const formatTimestamp = (timestamp: Date) => {
    return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatContent = (content: string) => {
    return content.split('\n').map((line, index) => (
      <React.Fragment key={index}>
        {line}
        {index < content.split('\n').length - 1 && <br />}
      </React.Fragment>
    ));
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-400';
    if (confidence >= 0.6) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getConfidenceText = (confidence: number) => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  const getConfidenceEmoji = (confidence: number) => {
    if (confidence >= 0.8) return '🎯';
    if (confidence >= 0.6) return '🤔';
    return '❓';
  };

  return (
    <div className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`flex items-start space-x-3 max-w-xs lg:max-w-md ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
        {/* Avatar */}
        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          message.type === 'user' 
            ? 'gradient-bg-alt' 
            : 'gradient-bg-cool'
        }`}>
          <span className="text-white text-sm font-bold">
            {message.type === 'user' ? '👤' : '🤖'}
          </span>
        </div>

        {/* Message Bubble */}
        <div
          className={`px-4 py-3 rounded-2xl shadow-lg ${
            message.type === 'user'
              ? 'message-bubble-user slide-in-right'
              : 'message-bubble-assistant slide-in-left'
          }`}
        >
          <div className="whitespace-pre-wrap text-sm leading-relaxed">
            {formatContent(message.content)}
          </div>
          
          {message.type === 'assistant' && (
            <div className="mt-3 pt-3 border-t border-white/20">
              <div className="flex items-center justify-between text-xs">
                <span className={`font-medium ${getConfidenceColor(message.confidence)} flex items-center space-x-1`}>
                  <span>{getConfidenceEmoji(message.confidence)}</span>
                  <span>{getConfidenceText(message.confidence)}</span>
                </span>
                <button
                  onClick={() => setShowMetadata(!showMetadata)}
                  className="text-white/60 hover:text-white transition-colors duration-200 text-xs"
                >
                  {showMetadata ? '👁️ Hide' : '🔍 Details'}
                </button>
              </div>
              
              {showMetadata && (
                <div className="mt-3 text-xs text-white/70 space-y-2 slide-in-left">
                  {message.toolsUsed && message.toolsUsed.length > 0 && (
                    <div className="glass-effect rounded-lg p-2">
                      <span className="font-medium text-white">🛠️ Tools used:</span> 
                      <div className="mt-1 flex flex-wrap gap-1">
                        {message.toolsUsed.map((tool, index) => (
                          <span key={index} className="bg-white/20 px-2 py-1 rounded-full text-xs">
                            {tool}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {message.metadata && Object.keys(message.metadata).length > 0 && (
                    <div className="glass-effect rounded-lg p-2">
                      <span className="font-medium text-white">📊 Metadata:</span>
                      <pre className="mt-2 text-xs bg-black/20 p-2 rounded overflow-x-auto text-white/80">
                        {JSON.stringify(message.metadata, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          
          <div className={`text-xs mt-2 ${
            message.type === 'user' ? 'text-white/70' : 'text-white/50'
          }`}>
            {formatTimestamp(message.timestamp)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Message;
