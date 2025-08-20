import { IntentParser } from '../agents/IntentParser';
import { LeadMessage } from '../../shared/types';

describe('IntentParser', () => {
  let parser: IntentParser;

  beforeEach(() => {
    parser = new IntentParser();
  });

  describe('analyzeIntent', () => {
    it('should detect unclear intent for ambiguous messages', async () => {
      const message: LeadMessage = {
        id: '1',
        content: 'Hello there!',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
      expect(result.sentiment).toBe('neutral');
      expect(Object.keys(result.entities)).toHaveLength(0);
    });

    it('should detect unclear intent for vague messages', async () => {
      const message: LeadMessage = {
        id: '2',
        content: 'I want to know more',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
      expect(result.sentiment).toBe('neutral');
    });

    it('should detect unclear intent for random text', async () => {
      const message: LeadMessage = {
        id: '3',
        content: 'The quick brown fox jumps over the lazy dog',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should detect unclear intent for mixed keywords', async () => {
      const message: LeadMessage = {
        id: '4',
        content: 'I have a pet and I want to know about pricing and availability',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      // This should be unclear because it mentions multiple intents
      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should detect unclear intent for incomplete questions', async () => {
      const message: LeadMessage = {
        id: '5',
        content: 'What about...',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should detect unclear intent for non-English text', async () => {
      const message: LeadMessage = {
        id: '6',
        content: 'Bonjour, comment allez-vous?',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should detect unclear intent for gibberish', async () => {
      const message: LeadMessage = {
        id: '7',
        content: 'asdfghjkl qwertyuiop zxcvbnm',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should detect unclear intent for single words without context', async () => {
      const message: LeadMessage = {
        id: '8',
        content: 'Help',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should detect unclear intent for very short messages', async () => {
      const message: LeadMessage = {
        id: '9',
        content: 'Hi',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should detect unclear intent for messages with only punctuation', async () => {
      const message: LeadMessage = {
        id: '10',
        content: '???',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
    });

    it('should still extract entities even for unclear messages', async () => {
      const message: LeadMessage = {
        id: '11',
        content: 'I think I want something around $2000 maybe with pets',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBeLessThan(0.4);
      expect(result.entities.budget).toBe(2000);
      expect(result.entities.petType).toBe('pets');
    });

    it('should maintain low confidence for unclear messages', async () => {
      const message: LeadMessage = {
        id: '12',
        content: 'Just checking in',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.confidence).toBe(0.3); // Should be exactly 0.3 for unclear
    });
  });

  describe('sentiment analysis', () => {
    it('should detect positive sentiment', async () => {
      const message: LeadMessage = {
        id: '13',
        content: 'I love your beautiful apartments! They are perfect!',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.sentiment).toBe('positive');
    });

    it('should detect negative sentiment', async () => {
      const message: LeadMessage = {
        id: '14',
        content: 'I hate the terrible service and awful apartments',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.sentiment).toBe('negative');
    });

    it('should detect neutral sentiment', async () => {
      const message: LeadMessage = {
        id: '15',
        content: 'Do you have any units available?',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.sentiment).toBe('neutral');
    });
  });

  describe('entity extraction', () => {
    it('should extract unit type from unclear messages', async () => {
      const message: LeadMessage = {
        id: '16',
        content: 'Something with 2 bedrooms',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.entities.unitType).toBe('2br');
    });

    it('should extract budget from unclear messages', async () => {
      const message: LeadMessage = {
        id: '17',
        content: 'Looking for something under $1500',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.entities.budget).toBe(1500);
    });

    it('should extract pet information from unclear messages', async () => {
      const message: LeadMessage = {
        id: '18',
        content: 'I have a small dog',
        timestamp: new Date()
      };

      const result = await parser.analyzeIntent(message);

      expect(result.intent).toBe('unclear');
      expect(result.entities.petType).toBe('dog');
      expect(result.entities.petSize).toBe('small');
    });
  });
});
