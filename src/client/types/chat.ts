export interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  confidence?: number;
  toolsUsed?: string[];
  metadata?: Record<string, any>;
}
