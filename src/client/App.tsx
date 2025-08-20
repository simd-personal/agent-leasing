import React, { useState, useRef, useEffect } from 'react';
import ChatInterface from './components/ChatInterface';
import Header from './components/Header';

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              AI Leasing Assistant
            </h1>
            <p className="text-xl text-gray-600">
              Get instant answers about availability, pricing, and pet policies
            </p>
          </div>
          <ChatInterface />
        </div>
      </main>
    </div>
  );
}

export default App;
