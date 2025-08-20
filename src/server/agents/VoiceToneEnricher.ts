import { AgentResponse } from '../../shared/types';

export class VoiceToneEnricher {
  public async enrichResponse(response: AgentResponse, sentiment: 'positive' | 'negative' | 'neutral'): Promise<AgentResponse> {
    const startTime = Date.now();
    
    try {
      let enrichedMessage = response.message;
      
      switch (sentiment) {
        case 'positive':
          enrichedMessage = this.addPositiveTone(enrichedMessage);
          break;
          
        case 'negative':
          enrichedMessage = this.addSupportiveTone(enrichedMessage);
          break;
          
        case 'neutral':
        default:
          enrichedMessage = this.addNeutralTone(enrichedMessage);
          break;
      }
      
      // Add sentiment-appropriate emojis and formatting
      enrichedMessage = this.addSentimentElements(enrichedMessage, sentiment);
      
      const endTime = Date.now();
      const latency = endTime - startTime;
      
      console.log(`VoiceToneEnricher processed response in ${latency}ms`);
      
      return {
        ...response,
        message: enrichedMessage,
        metadata: {
          ...response.metadata,
          voiceToneEnriched: true,
          originalSentiment: sentiment,
          enrichmentLatency: latency
        }
      };
      
    } catch (error) {
      console.error('VoiceToneEnricher error:', error);
      
      // Return original response if enrichment fails
      return {
        ...response,
        metadata: {
          ...response.metadata,
          voiceToneEnriched: false,
          enrichmentError: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }
  
  private addPositiveTone(message: string): string {
    // Add enthusiastic and encouraging language
    let enriched = message;
    
    // Replace generic greetings with more enthusiastic ones
    enriched = enriched.replace(
      /Thank you for your interest/gi,
      "We're thrilled that you're interested"
    );
    
    enriched = enriched.replace(
      /I'd be happy to help/gi,
      "I'm excited to help"
    );
    
    enriched = enriched.replace(
      /Great news!/gi,
      "🎉 Fantastic news! 🎉"
    );
    
    // Add positive reinforcement
    if (enriched.includes('available')) {
      enriched = enriched.replace(
        /We have (\d+) unit/gi,
        "🎯 We have $1 unit"
      );
    }
    
    // Add encouraging closing
    if (!enriched.includes('🎉') && !enriched.includes('🎯')) {
      enriched = enriched.replace(
        /What would you like to know more about\?/gi,
        "What would you like to know more about? I'm here to make your search as smooth as possible! 😊"
      );
    }
    
    return enriched;
  }
  
  private addSupportiveTone(message: string): string {
    // Add empathetic and supportive language
    let enriched = message;
    
    // Replace generic responses with more supportive ones
    enriched = enriched.replace(
      /I'm sorry, but/gi,
      "I understand this might be disappointing, and"
    );
    
    enriched = enriched.replace(
      /I'm sorry, but we don't have/gi,
      "I know this isn't what you were hoping for, and unfortunately we don't have"
    );
    
    // Add supportive alternatives
    if (enriched.includes("don't have any units available")) {
      enriched = enriched.replace(
        /Would you like me to check for different unit types\?/gi,
        "Let me help you explore other options - I can check for different unit types, suggest alternative move-in dates, or even look at our other properties. We're committed to finding the right fit for you! 🤝"
      );
    }
    
    // Add encouraging closing for negative responses
    if (enriched.includes("I'm sorry") || enriched.includes("unfortunately")) {
      enriched = enriched.replace(
        /Please contact our leasing office/gi,
        "Please don't hesitate to contact our leasing office - our team is here to help and will work with you to find the perfect solution! 💪"
      );
    }
    
    return enriched;
  }
  
  private addNeutralTone(message: string): string {
    // Add professional and helpful language
    let enriched = message;
    
    // Ensure professional tone
    enriched = enriched.replace(
      /Thank you for contacting us/gi,
      "Thank you for reaching out to us"
    );
    
    // Add helpful suggestions
    if (enriched.includes("What would you like to know more about?")) {
      enriched = enriched.replace(
        /What would you like to know more about\?/gi,
        "What would you like to know more about? I'm here to provide you with all the information you need to make an informed decision."
      );
    }
    
    return enriched;
  }
  
  private addSentimentElements(message: string, sentiment: 'positive' | 'negative' | 'neutral'): string {
    let enriched = message;
    
    switch (sentiment) {
      case 'positive':
        // Add positive emojis and formatting
        if (enriched.includes('available')) {
          enriched = enriched.replace(
            /(\d+) unit/gi,
            "$1 unit ✨"
          );
        }
        
        if (enriched.includes('Great news')) {
          enriched = enriched.replace(
            /Great news!/gi,
            "🎉 Great news! 🎉"
          );
        }
        
        // Add positive closing
        if (!enriched.includes('✨') && !enriched.includes('🎉')) {
          enriched = enriched.replace(
            /leasing@example\.com\./gi,
            "leasing@example.com. Looking forward to helping you find your perfect home! ✨"
          );
        }
        break;
        
      case 'negative':
        // Add supportive emojis
        if (enriched.includes('I understand this might be disappointing')) {
          enriched = enriched.replace(
            /I understand this might be disappointing/gi,
            "I understand this might be disappointing 😔"
          );
        }
        
        if (enriched.includes('Let me help you explore other options')) {
          enriched = enriched.replace(
            /Let me help you explore other options/gi,
            "Let me help you explore other options 🤝"
          );
        }
        
        // Add supportive closing
        if (!enriched.includes('😔') && !enriched.includes('🤝')) {
          enriched = enriched.replace(
            /leasing@example\.com\./gi,
            "leasing@example.com. We're here to support you every step of the way! 🤝"
          );
        }
        break;
        
      case 'neutral':
      default:
        // Add professional emojis
        if (enriched.includes('Thank you for reaching out')) {
          enriched = enriched.replace(
            /Thank you for reaching out/gi,
            "Thank you for reaching out 👋"
          );
        }
        
        if (enriched.includes('I\'m here to help')) {
          enriched = enriched.replace(
            /I'm here to help/gi,
            "I'm here to help 💼"
          );
        }
        
        // Add professional closing
        if (!enriched.includes('👋') && !enriched.includes('💼')) {
          enriched = enriched.replace(
            /leasing@example\.com\./gi,
            "leasing@example.com. We're here to assist you with all your leasing needs! 💼"
          );
        }
        break;
    }
    
    return enriched;
  }
}
