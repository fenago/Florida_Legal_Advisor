import React, { useState, useRef, useEffect } from 'react';
import { AgentOrchestrator } from '../agents/orchestrator';
import type { Message } from '../types';
import './ChatInterface.css';
export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [streamingContent, setStreamingContent] = useState<{content: string, agentName: string} | null>(null);
  const orchestratorRef = useRef<AgentOrchestrator | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);
  const initializeOrchestrator = (key?: string) => {
    orchestratorRef.current = new AgentOrchestrator({
      apiKey: key,
      onStreamUpdate: (content, agentName) => {
        setStreamingContent({ content, agentName });
      }
    });
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;
    if (!orchestratorRef.current) {
      initializeOrchestrator(apiKey || undefined);
    }
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsProcessing(true);
    setStreamingContent(null);
    try {
      const responses = await orchestratorRef.current!.processQuery(userMessage.content);
      const agentMessages: Message[] = responses.map((response, index) => ({
        id: `${Date.now()}-${index}`,
        role: 'assistant' as const,
        content: response.content,
        agentName: response.agentName,
        timestamp: new Date()
      }));
      setMessages(prev => [...prev, ...agentMessages]);
    } catch (error) {
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: 'system',
        content: `Error: ${error instanceof Error ? error.message : 'An unexpected error occurred'}`,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
      setStreamingContent(null);
    }
  };
  const handleClearChat = () => {
    setMessages([]);
    orchestratorRef.current?.clearHistory();
  };
  const getAgentColor = (agentName?: string) => {
    if (agentName?.includes('Statute')) return 'statute-agent';
    if (agentName?.includes('Practical')) return 'advisor-agent';
    return '';
  };
  return (
    <div className="chat-container">
      <header className="chat-header">
        <h1>Florida Legal Assistant</h1>
        <p>Two AI agents collaborating to help you understand Florida law</p>
        <div className="header-actions">
          <button onClick={() => setShowKeyInput(!showKeyInput)} className="key-button">
            {showKeyInput ? 'Hide API Key' : 'Set API Key'}
          </button>
          <button onClick={handleClearChat} className="clear-button">
            Clear Chat
          </button>
        </div>
        {showKeyInput && (
          <div className="api-key-input">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your Anthropic API key"
            />
            <button onClick={() => {
              initializeOrchestrator(apiKey);
              setShowKeyInput(false);
            }}>
              Save Key
            </button>
          </div>
        )}
      </header>
      <div className="messages-container">
        {messages.length === 0 && (
          <div className="welcome-message">
            <h2>Welcome to the Florida Legal Assistant</h2>
            <p>Ask questions about Florida law and two specialized AI agents will collaborate to help you:</p>
            <ul>
              <li><strong>Statute Research Agent</strong> - Finds and interprets relevant Florida statutes</li>
              <li><strong>Practical Advisor Agent</strong> - Provides practical guidance based on the law</li>
            </ul>
            <p className="disclaimer">This tool provides educational information only, not legal advice. Consult a licensed Florida attorney for your specific situation.</p>
            <div className="example-questions">
              <p>Try asking:</p>
              <button onClick={() => setInput("What are a tenant's rights if my landlord won't return my security deposit in Florida?")}>
                Security deposit rights
              </button>
              <button onClick={() => setInput("What are the requirements for forming an LLC in Florida?")}>
                LLC formation
              </button>
              <button onClick={() => setInput("What are the penalties for a first DUI offense in Florida?")}>
                DUI penalties
              </button>
            </div>
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`message ${message.role} ${getAgentColor(message.agentName)}`}
          >
            {message.agentName && (
              <div className="agent-label">{message.agentName}</div>
            )}
            <div className="message-content">
              {message.content}
            </div>
            <div className="message-timestamp">
              {message.timestamp.toLocaleTimeString()}
            </div>
          </div>
        ))}
        {streamingContent && (
          <div className={`message assistant ${getAgentColor(streamingContent.agentName)} streaming`}>
            <div className="agent-label">{streamingContent.agentName}</div>
            <div className="message-content">
              {streamingContent.content}
              <span className="cursor">|</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSubmit} className="input-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about Florida law..."
          disabled={isProcessing}
        />
        <button type="submit" disabled={isProcessing || !input.trim()}>
          {isProcessing ? 'Processing...' : 'Send'}
        </button>
      </form>
    </div>
  );
}