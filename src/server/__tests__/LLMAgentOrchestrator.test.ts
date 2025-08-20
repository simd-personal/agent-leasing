import { LLMAgentOrchestrator } from '../agents/LLMAgentOrchestrator';
import { LeadMessage } from '../../shared/types';

// Mock OpenAI
jest.mock('openai', () => ({
  default: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn()
      }
    }
  }))
}));

describe('LLMAgentOrchestrator', () => {
  let orchestrator: LLMAgentOrchestrator;
  let mockOpenAI: any;

  beforeEach(() => {
    jest.clearAllMocks();
    orchestrator = new LLMAgentOrchestrator();
    
    // Get the mocked OpenAI instance
    const OpenAI = require('openai').default;
    mockOpenAI = new OpenAI();
  });

  describe('processMessage', () => {
    it('should handle availability queries with tool calling', async () => {
      const message: LeadMessage = {
        id: '1',
        content: 'Do you have any 2-bedroom units available?',
        timestamp: new Date()
      };

      // Mock OpenAI response with tool call
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            tool_calls: [{
              id: 'call_1',
              function: {
                name: 'check_availability',
                arguments: JSON.stringify({
                  community_id: 'main',
                  bedrooms: '2'
                })
              }
            }]
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock OpenAI response with final reply
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: 'I found a 2-bedroom unit available for $2100 per month. Would you like pricing details?'
          }
        }],
        usage: { prompt_tokens: 150, completion_tokens: 30 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('2-bedroom unit available');
      expect(result.toolsUsed).toContain('check_availability');
      expect(result.confidence).toBeGreaterThan(0.8);
      expect(result.metadata.llmModel).toBe('gpt-4');
    });

    it('should handle pet policy queries', async () => {
      const message: LeadMessage = {
        id: '2',
        content: 'What is your pet policy for dogs?',
        timestamp: new Date()
      };

      // Mock OpenAI response with tool call
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            tool_calls: [{
              id: 'call_1',
              function: {
                name: 'check_pet_policy',
                arguments: JSON.stringify({
                  community_id: 'main',
                  pet_type: 'dog'
                })
              }
            }]
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock OpenAI response with final reply
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: 'Dogs are allowed with a $300 pet fee. Maximum 2 pets per unit.'
          }
        }],
        usage: { prompt_tokens: 150, completion_tokens: 30 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('Dogs are allowed');
      expect(result.toolsUsed).toContain('check_pet_policy');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should handle pricing queries with chained tool calls', async () => {
      const message: LeadMessage = {
        id: '3',
        content: 'What is the rent for unit 101 and when can I move in?',
        timestamp: new Date()
      };

      // Mock OpenAI response with tool call for pricing
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            tool_calls: [{
              id: 'call_1',
              function: {
                name: 'get_pricing',
                arguments: JSON.stringify({
                  community_id: 'main',
                  unit_id: '101',
                  move_in_date: '2024-03-01'
                })
              }
            }]
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock OpenAI response with final reply
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: 'Unit 101 is available for $1200 per month. You can move in on March 1st, 2024.'
          }
        }],
        usage: { prompt_tokens: 150, completion_tokens: 30 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('$1200 per month');
      expect(result.toolsUsed).toContain('get_pricing');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should handle clarification requests', async () => {
      const message: LeadMessage = {
        id: '4',
        content: 'I want an apartment',
        timestamp: new Date()
      };

      // Mock OpenAI response with clarification request (no tool calls)
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: 'I\'d be happy to help you find an apartment! Could you please provide more information about your preferences? How many bedrooms are you looking for, and do you have any pets?'
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 80 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('Could you please provide more information');
      expect(result.toolsUsed).toHaveLength(0);
      expect(result.metadata.action).toBe('clarify');
      expect(result.confidence).toBe(0.6);
    });

    it('should handle errors gracefully', async () => {
      const message: LeadMessage = {
        id: '5',
        content: 'What apartments do you have?',
        timestamp: new Date()
      };

      // Mock OpenAI error
      mockOpenAI.chat.completions.create.mockRejectedValueOnce(
        new Error('OpenAI API error')
      );

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('encountered an error');
      expect(result.confidence).toBe(0.1);
      expect(result.metadata.error).toBe('OpenAI API error');
    });

    it('should handle max iterations exceeded', async () => {
      const message: LeadMessage = {
        id: '6',
        content: 'Tell me about your units',
        timestamp: new Date()
      };

      // Mock OpenAI to keep calling tools (simulating infinite loop)
      mockOpenAI.chat.completions.create.mockResolvedValue({
        choices: [{
          message: {
            tool_calls: [{
              id: 'call_1',
              function: {
                name: 'check_availability',
                arguments: JSON.stringify({
                  community_id: 'main',
                  bedrooms: '1'
                })
              }
            }]
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('having trouble processing your request');
      expect(result.confidence).toBe(0.1);
      expect(result.metadata.reasoning).toBe('Max iterations exceeded');
    });
  });

  describe('tool execution', () => {
    it('should execute availability check correctly', async () => {
      const args = { community_id: 'main', bedrooms: '2' };
      const result = await (orchestrator as any).executeAvailabilityCheck(args, 'test-id');
      
      expect(result).toHaveProperty('available');
      expect(result).toHaveProperty('unit_id');
      expect(result).toHaveProperty('description');
    });

    it('should execute pet policy check correctly', async () => {
      const args = { community_id: 'main', pet_type: 'dog' };
      const result = await (orchestrator as any).executePetPolicyCheck(args, 'test-id');
      
      expect(result).toHaveProperty('allowed');
      expect(result).toHaveProperty('fee');
      expect(result).toHaveProperty('notes');
    });

    it('should execute pricing check correctly', async () => {
      const args = { 
        community_id: 'main', 
        unit_id: 'unit_1', 
        move_in_date: '2024-03-01' 
      };
      const result = await (orchestrator as any).executePricingCheck(args, 'test-id');
      
      expect(result).toHaveProperty('rent');
      expect(result).toHaveProperty('deposit');
      expect(result).toHaveProperty('special');
    });
  });
});
