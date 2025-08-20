import { LeadMessage, IntentAnalysis } from '../../shared/types';

export class IntentParser {
  private availabilityKeywords = [
    'available', 'availability', 'vacant', 'open', 'move in', 'move-in',
    'when', 'date', 'ready', 'immediate', 'soon', 'next month'
  ];

  private pricingKeywords = [
    'rent', 'price', 'cost', 'monthly', 'deposit', 'fee', 'how much',
    'pricing', 'rate', 'budget', 'affordable', 'expensive'
  ];

  private petPolicyKeywords = [
    'pet', 'dog', 'cat', 'animal', 'pet policy', 'pet friendly',
    'allow pets', 'pet deposit', 'pet fee', 'no pets'
  ];

  public async analyzeIntent(message: LeadMessage): Promise<IntentAnalysis> {
    const startTime = Date.now();
    const content = message.content.toLowerCase();
    
    // Simple keyword-based intent detection (in a real system, this would use an LLM)
    const availabilityScore = this.calculateKeywordScore(content, this.availabilityKeywords);
    const pricingScore = this.calculateKeywordScore(content, this.pricingKeywords);
    const petPolicyScore = this.calculateKeywordScore(content, this.petPolicyKeywords);
    
    // Determine primary intent
    let intent: IntentAnalysis['intent'] = 'general';
    let confidence = 0.5;
    
    if (availabilityScore > 0.3) {
      intent = 'availability';
      confidence = Math.min(0.9, availabilityScore);
    } else if (pricingScore > 0.3) {
      intent = 'pricing';
      confidence = Math.min(0.9, pricingScore);
    } else if (petPolicyScore > 0.3) {
      intent = 'pet_policy';
      confidence = Math.min(0.9, petPolicyScore);
    }
    
    // If no clear intent, mark as unclear
    if (confidence < 0.4) {
      intent = 'unclear';
      confidence = 0.3;
    }
    
    // Analyze sentiment
    const sentiment = this.analyzeSentiment(content);
    
    // Extract entities
    const entities = this.extractEntities(content);
    
    const endTime = Date.now();
    const latency = endTime - startTime;
    
    // Mock LLM logging
    console.log(`IntentParser analyzed message in ${latency}ms`);
    
    return {
      intent,
      confidence,
      entities,
      sentiment
    };
  }
  
  private calculateKeywordScore(content: string, keywords: string[]): number {
    let score = 0;
    const words = content.split(/\s+/);
    
    for (const keyword of keywords) {
      if (content.includes(keyword)) {
        score += 0.2;
      }
      
      // Check for word boundaries
      for (const word of words) {
        if (word === keyword || word.startsWith(keyword) || word.endsWith(keyword)) {
          score += 0.1;
        }
      }
    }
    
    return Math.min(1.0, score);
  }
  
  private analyzeSentiment(content: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = ['love', 'great', 'good', 'nice', 'beautiful', 'perfect', 'excellent', 'amazing'];
    const negativeWords = ['hate', 'bad', 'terrible', 'awful', 'horrible', 'disappointed', 'frustrated', 'angry'];
    
    let positiveCount = 0;
    let negativeCount = 0;
    
    for (const word of positiveWords) {
      if (content.includes(word)) positiveCount++;
    }
    
    for (const word of negativeWords) {
      if (content.includes(word)) negativeCount++;
    }
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }
  
  private extractEntities(content: string): Record<string, any> {
    const entities: Record<string, any> = {};
    
    // Extract unit types
    const unitTypeMatch = content.match(/(\d+)\s*(?:bedroom|br|bed)/i);
    if (unitTypeMatch) {
      entities.unitType = `${unitTypeMatch[1]}br`;
    }
    
    // Extract move-in dates
    const dateMatch = content.match(/(?:move in|available|ready)\s+(?:on\s+)?([a-zA-Z]+\s+\d+|\d+\/\d+|\d+-\d+)/i);
    if (dateMatch) {
      entities.moveInDate = dateMatch[1];
    }
    
    // Extract budget information
    const budgetMatch = content.match(/\$?(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:per month|monthly|rent)/i);
    if (budgetMatch) {
      entities.budget = parseFloat(budgetMatch[1].replace(/,/g, ''));
    }
    
    // Extract pet information
    const petMatch = content.match(/(dog|cat|pet)s?\s+(?:size|weight)?\s*(small|medium|large)?/i);
    if (petMatch) {
      entities.petType = petMatch[1];
      if (petMatch[2]) {
        entities.petSize = petMatch[2] as 'small' | 'medium' | 'large';
      }
    }
    
    return entities;
  }
}
