import { ResponseAgent } from '../agents/ResponseAgent';
import { IntentAnalysis, LeadMessage } from '../../shared/types';

describe('ResponseAgent', () => {
  let agent: ResponseAgent;

  beforeEach(() => {
    agent = new ResponseAgent();
  });

  describe('generateResponse', () => {
    const mockOriginalMessage: LeadMessage = {
      id: '1',
      content: 'Do you have any 2-bedroom units available?',
      timestamp: new Date()
    };

    it('should generate successful availability response', async () => {
      const mockIntent: IntentAnalysis = {
        intent: 'availability',
        confidence: 0.9,
        entities: { unitType: '2br' },
        sentiment: 'neutral'
      };

      const mockAvailabilityResponse = {
        available: true,
        units: [
          {
            id: 'unit_1',
            number: '301',
            type: '2br',
            floor: 3,
            rent: 2100,
            available: true,
            petPolicy: 'allowed',
            amenities: ['Hardwood floors', 'Balcony']
          }
        ],
        message: 'Great news! We have 1 unit available. Available types: 2br. Rent ranges from $2100 to $2100 per month.'
      };

      const context = {
        intent: mockIntent,
        availabilityResponse: mockAvailabilityResponse,
        originalMessage: mockOriginalMessage
      };

      const result = await agent.generateResponse(context);

      expect(result.message).toContain('Great news! We have 1 unit available');
      expect(result.message).toContain('2br');
      expect(result.message).toContain('$2100');
      expect(result.message).toContain('Would you like me to provide pricing details');
      expect(result.confidence).toBe(0.9);
      expect(result.toolsUsed).toContain('AvailabilityAgent');
      expect(result.metadata.intent).toBe('availability');
    });

    it('should generate successful pricing response', async () => {
      const mockIntent: IntentAnalysis = {
        intent: 'pricing',
        confidence: 0.85,
        entities: { unitId: 'unit_1' },
        sentiment: 'positive'
      };

      const mockPricingResponse = {
        monthlyRent: 2100,
        deposit: 2100,
        totalFirstMonth: 4200,
        leaseTerms: [
          'Lease term: 12 months',
          'Monthly rent: $2100',
          'Security deposit: $2100 (refundable)'
        ]
      };

      const context = {
        intent: mockIntent,
        pricingResponse: mockPricingResponse,
        originalMessage: mockOriginalMessage
      };

      const result = await agent.generateResponse(context);

      expect(result.message).toContain('Here\'s the pricing information:');
      expect(result.message).toContain('Monthly rent: $2100');
      expect(result.message).toContain('Security deposit: $2100');
      expect(result.message).toContain('Total first month: $4200');
      expect(result.message).toContain('Lease term: 12 months');
      expect(result.confidence).toBe(0.85);
      expect(result.toolsUsed).toContain('PricingAgent');
      expect(result.metadata.intent).toBe('pricing');
    });

    it('should generate successful pet policy response', async () => {
      const mockIntent: IntentAnalysis = {
        intent: 'pet_policy',
        confidence: 0.8,
        entities: { unitId: 'unit_1', petType: 'dog', petSize: 'medium' },
        sentiment: 'neutral'
      };

      const mockPetPolicyResponse = {
        allowed: true,
        restrictions: ['Pet must be at least 1 year old', 'Current vaccinations required'],
        additionalFees: 360,
        message: 'Great news! Pets are allowed in unit 101. There\'s a one-time pet fee of $360.'
      };

      const context = {
        intent: mockIntent,
        petPolicyResponse: mockPetPolicyResponse,
        originalMessage: mockOriginalMessage
      };

      const result = await agent.generateResponse(context);

      expect(result.message).toContain('Great news! Pets are allowed in unit 101');
      expect(result.message).toContain('pet fee of $360');
      expect(result.message).toContain('Would you like me to check availability for this unit');
      expect(result.confidence).toBe(0.8);
      expect(result.toolsUsed).toContain('PetPolicyAgent');
      expect(result.metadata.intent).toBe('pet_policy');
    });

    it('should generate general response for general intent', async () => {
      const mockIntent: IntentAnalysis = {
        intent: 'general',
        confidence: 0.7,
        entities: {},
        sentiment: 'neutral'
      };

      const context = {
        intent: mockIntent,
        originalMessage: mockOriginalMessage
      };

      const result = await agent.generateResponse(context);

      expect(result.message).toContain('Thank you for your interest in our properties!');
      expect(result.message).toContain('Checking unit availability');
      expect(result.message).toContain('Providing pricing information');
      expect(result.message).toContain('Explaining our pet policies');
      expect(result.confidence).toBe(0.7);
      expect(result.toolsUsed).toHaveLength(0);
      expect(result.metadata.intent).toBe('general');
    });

    it('should generate clarification request for unclear intent', async () => {
      const mockIntent: IntentAnalysis = {
        intent: 'unclear',
        confidence: 0.3,
        entities: {},
        sentiment: 'neutral'
      };

      const context = {
        intent: mockIntent,
        originalMessage: mockOriginalMessage
      };

      const result = await agent.generateResponse(context);

      expect(result.message).toContain('I\'m not quite sure what you\'re asking about');
      expect(result.message).toContain('Unit availability and move-in dates');
      expect(result.message).toContain('Rent prices and lease terms');
      expect(result.message).toContain('Pet policies and restrictions');
      expect(result.confidence).toBe(0.2);
      expect(result.toolsUsed).toHaveLength(0);
      expect(result.metadata.intent).toBe('unclear');
    });

    it('should include contact information in all responses', async () => {
      const mockIntent: IntentAnalysis = {
        intent: 'availability',
        confidence: 0.9,
        entities: {},
        sentiment: 'neutral'
      };

      const context = {
        intent: mockIntent,
        originalMessage: mockOriginalMessage
      };

      const result = await agent.generateResponse(context);

      expect(result.message).toContain('(555) 123-4567');
      expect(result.message).toContain('leasing@example.com');
    });

    it('should handle missing response data gracefully', async () => {
      const mockIntent: IntentAnalysis = {
        intent: 'availability',
        confidence: 0.9,
        entities: {},
        sentiment: 'neutral'
      };

      const context = {
        intent: mockIntent,
        originalMessage: mockOriginalMessage
        // No availabilityResponse provided
      };

      const result = await agent.generateResponse(context);

      expect(result.message).toContain('wasn\'t able to check availability at this time');
      expect(result.confidence).toBe(0.6); // Reduced confidence
      expect(result.toolsUsed).toHaveLength(0);
    });
  });

  describe('generateClarificationRequest', () => {
    it('should generate helpful clarification request', async () => {
      const result = await agent.generateClarificationRequest(mockOriginalMessage);

      expect(result.message).toContain('Could you please provide more specific information about:');
      expect(result.message).toContain('What type of unit you\'re looking for');
      expect(result.message).toContain('Your preferred move-in date');
      expect(result.message).toContain('Your budget range');
      expect(result.message).toContain('Any specific requirements');
      expect(result.confidence).toBe(0.4);
      expect(result.toolsUsed).toContain('ResponseAgent');
      expect(result.metadata.intent).toBe('clarification');
    });
  });

  describe('generateErrorResponse', () => {
    it('should generate appropriate error response', async () => {
      const error = new Error('Database connection failed');
      const result = await agent.generateErrorResponse(error);

      expect(result.message).toContain('encountered an unexpected error');
      expect(result.message).toContain('contact our leasing office directly');
      expect(result.confidence).toBe(0.1);
      expect(result.toolsUsed).toHaveLength(0);
      expect(result.metadata.error).toBe('Database connection failed');
    });
  });
});
