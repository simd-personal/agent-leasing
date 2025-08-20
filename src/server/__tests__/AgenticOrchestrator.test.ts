import { AgenticOrchestrator } from '../agents/AgenticOrchestrator';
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

describe('AgenticOrchestrator', () => {
  let orchestrator: AgenticOrchestrator;
  let mockOpenAI: any;

  beforeEach(() => {
    jest.clearAllMocks();
    orchestrator = new AgenticOrchestrator();
    
    // Get the mocked OpenAI instance
    const OpenAI = require('openai').default;
    mockOpenAI = new OpenAI();
  });

  describe('processMessage', () => {
    it('should handle availability queries with sub-agent delegation', async () => {
      const message: LeadMessage = {
        id: '1',
        content: 'Do you have any 2-bedroom units available?',
        timestamp: new Date()
      };

      // Mock request analysis
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              primary_intent: 'availability',
              required_agents: ['availability_agent'],
              execution_sequence: ['availability_agent'],
              parameters: { unitType: '2br' },
              confidence: 0.9,
              reasoning: 'User is asking about unit availability'
            })
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock execution plan
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              execution_steps: [
                {
                  step: 1,
                  agent: 'availability_agent',
                  input: { unitType: '2br' },
                  expected_output: 'Availability information',
                  dependencies: [],
                  parallel: false
                }
              ],
              estimated_duration: '2-3 seconds',
              success_criteria: ['Availability data retrieved']
            })
          }
        }],
        usage: { prompt_tokens: 80, completion_tokens: 40 }
      });

      // Mock response synthesis
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              reply: 'I checked our availability and found that we currently have 2-bedroom units available. Would you like pricing information?',
              action: 'end',
              confidence: 0.9,
              agents_used: ['availability_agent'],
              reasoning: 'Successfully retrieved availability information'
            })
          }
        }],
        usage: { prompt_tokens: 120, completion_tokens: 60 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('2-bedroom units available');
      expect(result.toolsUsed).toContain('availability_agent');
      expect(result.confidence).toBeGreaterThan(0.8);
      expect(result.metadata.llmModel).toBe('gpt-4');
      expect(result.metadata.subAgentResults).toHaveLength(1);
    });

    it('should handle complex queries requiring multiple agents', async () => {
      const message: LeadMessage = {
        id: '2',
        content: 'I need a 2-bedroom unit that allows pets. What are the prices and when can I move in?',
        timestamp: new Date()
      };

      // Mock request analysis for multi-agent query
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              primary_intent: 'availability',
              required_agents: ['availability_agent', 'pet_policy_agent', 'pricing_agent'],
              execution_sequence: ['availability_agent', 'pet_policy_agent', 'pricing_agent'],
              parameters: { unitType: '2br', petType: 'dog' },
              confidence: 0.95,
              reasoning: 'User needs availability, pet policy, and pricing information'
            })
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock execution plan
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              execution_steps: [
                {
                  step: 1,
                  agent: 'availability_agent',
                  input: { unitType: '2br' },
                  expected_output: 'Available units',
                  dependencies: [],
                  parallel: false
                },
                {
                  step: 2,
                  agent: 'pet_policy_agent',
                  input: { unitId: 'unit_2', petType: 'dog' },
                  expected_output: 'Pet policy information',
                  dependencies: ['step_1'],
                  parallel: false
                },
                {
                  step: 3,
                  agent: 'pricing_agent',
                  input: { unitId: 'unit_2' },
                  expected_output: 'Pricing information',
                  dependencies: ['step_1'],
                  parallel: false
                }
              ],
              estimated_duration: '5-6 seconds',
              success_criteria: ['All information retrieved successfully']
            })
          }
        }],
        usage: { prompt_tokens: 80, completion_tokens: 40 }
      });

      // Mock response synthesis
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              reply: 'Great news! I found a 2-bedroom unit that allows pets. The rent is $1500/month with a $200 pet fee. You can move in immediately. Would you like to schedule a tour?',
              action: 'end',
              confidence: 0.95,
              agents_used: ['availability_agent', 'pet_policy_agent', 'pricing_agent'],
              reasoning: 'Successfully gathered all requested information'
            })
          }
        }],
        usage: { prompt_tokens: 120, completion_tokens: 60 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('2-bedroom unit');
      expect(result.message).toContain('allows pets');
      expect(result.toolsUsed).toHaveLength(3);
      expect(result.toolsUsed).toContain('availability_agent');
      expect(result.toolsUsed).toContain('pet_policy_agent');
      expect(result.toolsUsed).toContain('pricing_agent');
      expect(result.confidence).toBeGreaterThan(0.9);
    });

    it('should handle clarification requests when intent is unclear', async () => {
      const message: LeadMessage = {
        id: '3',
        content: 'I want an apartment',
        timestamp: new Date()
      };

      // Mock request analysis for unclear intent
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              primary_intent: 'general',
              required_agents: [],
              execution_sequence: [],
              parameters: {},
              confidence: 0.3,
              reasoning: 'Request is too vague, need clarification'
            })
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock execution plan (empty)
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              execution_steps: [],
              estimated_duration: '0 seconds',
              success_criteria: ['User provides more information']
            })
          }
        }],
        usage: { prompt_tokens: 80, completion_tokens: 40 }
      });

      // Mock response synthesis for clarification
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              reply: 'I\'d be happy to help you find an apartment! To better assist you, could you please tell me: How many bedrooms are you looking for? Do you have any pets? What is your budget range?',
              action: 'clarify',
              confidence: 0.6,
              agents_used: [],
              reasoning: 'Requesting clarification to provide better assistance'
            })
          }
        }],
        usage: { prompt_tokens: 120, completion_tokens: 60 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('could you please tell me');
      expect(result.toolsUsed).toHaveLength(0);
      expect(result.metadata.action).toBe('clarify');
      expect(result.confidence).toBe(0.6);
    });

    it('should handle research queries with the research agent', async () => {
      const message: LeadMessage = {
        id: '4',
        content: 'What amenities do you offer and what\'s nearby?',
        timestamp: new Date()
      };

      // Mock request analysis
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              primary_intent: 'research',
              required_agents: ['research_agent'],
              execution_sequence: ['research_agent'],
              parameters: { query: 'amenities and nearby services' },
              confidence: 0.9,
              reasoning: 'User is asking about property features and location'
            })
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock execution plan
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              execution_steps: [
                {
                  step: 1,
                  agent: 'research_agent',
                  input: { query: 'amenities and nearby services' },
                  expected_output: 'Property and community information',
                  dependencies: [],
                  parallel: false
                }
              ],
              estimated_duration: '2-3 seconds',
              success_criteria: ['Research data retrieved']
            })
          }
        }],
        usage: { prompt_tokens: 80, completion_tokens: 40 }
      });

      // Mock response synthesis
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              reply: 'Our property offers excellent amenities including a pool, fitness center, parking, and laundry facilities. We\'re conveniently located near grocery stores, restaurants, and public transit. Would you like to know more about specific amenities?',
              action: 'end',
              confidence: 0.9,
              agents_used: ['research_agent'],
              reasoning: 'Successfully retrieved property and community information'
            })
          }
        }],
        usage: { prompt_tokens: 120, completion_tokens: 60 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('amenities');
      expect(result.message).toContain('pool');
      expect(result.message).toContain('fitness center');
      expect(result.toolsUsed).toContain('research_agent');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should handle errors gracefully when sub-agents fail', async () => {
      const message: LeadMessage = {
        id: '5',
        content: 'What is the rent for unit 999?',
        timestamp: new Date()
      };

      // Mock request analysis
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              primary_intent: 'pricing',
              required_agents: ['pricing_agent'],
              execution_sequence: ['pricing_agent'],
              parameters: { unitId: 'unit_999' },
              confidence: 0.9,
              reasoning: 'User is asking about pricing for a specific unit'
            })
          }
        }],
        usage: { prompt_tokens: 100, completion_tokens: 50 }
      });

      // Mock execution plan
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              execution_steps: [
                {
                  step: 1,
                  agent: 'pricing_agent',
                  input: { unitId: 'unit_999' },
                  expected_output: 'Pricing information',
                  dependencies: [],
                  parallel: false
                }
              ],
              estimated_duration: '2-3 seconds',
              success_criteria: ['Pricing data retrieved']
            })
          }
        }],
        usage: { prompt_tokens: 80, completion_tokens: 40 }
      });

      // Mock response synthesis for error case
      mockOpenAI.chat.completions.create.mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              reply: 'I\'m sorry, but I wasn\'t able to find pricing information for unit 999. This unit may not exist or may not be available. Would you like me to check our current available units instead?',
              action: 'clarify',
              confidence: 0.7,
              agents_used: ['pricing_agent'],
              reasoning: 'Pricing agent failed to find the requested unit'
            })
          }
        }],
        usage: { prompt_tokens: 120, completion_tokens: 60 }
      });

      const result = await orchestrator.processMessage(message, 'test-request-id');

      expect(result.message).toContain('wasn\'t able to find pricing information');
      expect(result.metadata.action).toBe('clarify');
      expect(result.confidence).toBe(0.7);
    });
  });

  describe('sub-agent execution', () => {
    it('should execute availability agent correctly', async () => {
      const input = { unitType: 'studio' };
      const result = await (orchestrator as any).subAgents.get('availability_agent').execute(input, 'test-id');
      
      expect(result).toHaveProperty('available');
      expect(result).toHaveProperty('units');
      expect(result).toHaveProperty('total_units_checked');
      expect(result).toHaveProperty('message');
    });

    it('should execute pricing agent correctly', async () => {
      const input = { unitId: 'unit_1', leaseTerm: 12, moveInDate: '2024-03-01' };
      const result = await (orchestrator as any).subAgents.get('pricing_agent').execute(input, 'test-id');
      
      expect(result).toHaveProperty('monthlyRent');
      expect(result).toHaveProperty('deposit');
      expect(result).toHaveProperty('leaseTerms');
      expect(Array.isArray(result.leaseTerms)).toBe(true);
    });

    it('should execute pet policy agent correctly', async () => {
      const input = { unitId: 'unit_1', petType: 'dog', petSize: 'medium' };
      const result = await (orchestrator as any).subAgents.get('pet_policy_agent').execute(input, 'test-id');
      
      expect(result).toHaveProperty('allowed');
      expect(result).toHaveProperty('additionalFees');
      expect(result).toHaveProperty('restrictions');
      expect(Array.isArray(result.restrictions)).toBe(true);
    });

    it('should execute research agent correctly', async () => {
      const input = { query: 'amenities', propertyId: 'main' };
      const result = await (orchestrator as any).subAgents.get('research_agent').execute(input, 'test-id');
      
      expect(result).toHaveProperty('amenities');
      expect(result).toHaveProperty('nearby_services');
      expect(result).toHaveProperty('community_features');
      expect(result).toHaveProperty('research_summary');
      expect(Array.isArray(result.amenities)).toBe(true);
    });
  });
});
