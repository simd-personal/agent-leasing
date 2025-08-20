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
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceText = (confidence: number) => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  return (
    <div className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
          message.type === 'user'
            ? 'bg-primary-600 text-white'
            : 'bg-gray-100 text-gray-900'
        }`}
      >
        <div className="whitespace-pre-wrap">
          {formatContent(message.content)}
        </div>
        
        {message.type === 'assistant' && (
          <div className="mt-2 pt-2 border-t border-gray-200">
            <div className="flex items-center justify-between text-xs">
              <span className={`font-medium ${getConfidenceColor(message.confidence)}`}>
                Confidence: {getConfidenceText(message.confidence)}
              </span>
              <button
                onClick={() => setShowMetadata(!showMetadata)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                {showMetadata ? 'Hide' : 'Show'} Details
              </button>
            </div>
            
            {showMetadata && (
              <div className="mt-2 text-xs text-gray-600 space-y-1">
                {message.toolsUsed && message.toolsUsed.length > 0 && (
                  <div>
                    <span className="font-medium">Tools used:</span> {message.toolsUsed.join(', ')}
                  </div>
                )}
                
                {message.metadata && Object.keys(message.metadata).length > 0 && (
                  <div>
                    <span className="font-medium">Metadata:</span>
                    <pre className="mt-1 text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                      {JSON.stringify(message.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        
        <div className={`text-xs mt-1 ${
          message.type === 'user' ? 'text-primary-100' : 'text-gray-500'
        }`}>
          {formatTimestamp(message.timestamp)}
        </div>
      </div>
    </div>
  );
};

export default Message;
