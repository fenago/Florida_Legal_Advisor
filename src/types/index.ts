export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    agentName?: string;
    timestamp: Date;
  }
  export interface AgentConfig {
    name: string;
    systemPrompt: string;
    description: string;
  }
  export interface AgentResponse {
    content: string;
    agentName: string;
    reasoning?: string;
  }
  export interface ConversationState {
    messages: Message[];
    isProcessing: boolean;
    error: string | null;
  }