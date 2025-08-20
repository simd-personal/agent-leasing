import { AgentResponse, IntentAnalysis, LeadMessage } from '../../shared/types';

export interface ResponseContext {
  intent: IntentAnalysis;
  availabilityResponse?: any;
  pricingResponse?: any;
  petPolicyResponse?: any;
  originalMessage: LeadMessage;
}

export class ResponseAgent {
  public async generateResponse(context: ResponseContext): Promise<AgentResponse> {
    const startTime = Date.now();
    
    try {
      let message = '';
      let confidence = context.intent.confidence;
      const toolsUsed: string[] = [];
      
      // Build response based on intent and available data
      switch (context.intent.intent) {
        case 'availability':
          if (context.availabilityResponse) {
            message = context.availabilityResponse.message;
            toolsUsed.push('AvailabilityAgent');
            
            // Add follow-up suggestions
            if (context.availabilityResponse.available) {
              message += "\n\nWould you like me to provide pricing details for any of these units?";
            } else {
              message += "\n\nI can also help you with pricing information or check our other properties for availability.";
            }
          } else {
            message = "I'm sorry, but I wasn't able to check availability at this time. Please try again or contact our leasing office directly.";
            confidence = Math.max(0.3, confidence - 0.3);
          }
          break;
          
        case 'pricing':
          if (context.pricingResponse) {
            message = `Here's the pricing information:\n`;
            message += `• Monthly rent: $${context.pricingResponse.monthlyRent}\n`;
            message += `• Security deposit: $${context.pricingResponse.deposit}\n`;
            message += `• Total first month: $${context.pricingResponse.totalFirstMonth}\n\n`;
            message += `Lease terms:\n`;
            context.pricingResponse.leaseTerms.forEach(term => {
              message += `• ${term}\n`;
            });
            
            toolsUsed.push('PricingAgent');
            message += "\n\nWould you like me to check availability for this unit type or provide information about our pet policy?";
          } else {
            message = "I'm sorry, but I wasn't able to retrieve pricing information at this time. Please try again or contact our leasing office directly.";
            confidence = Math.max(0.3, confidence - 0.3);
          }
          break;
          
        case 'pet_policy':
          if (context.petPolicyResponse) {
            message = context.petPolicyResponse.message;
            toolsUsed.push('PetPolicyAgent');
            
            if (context.petPolicyResponse.allowed) {
              message += "\n\nWould you like me to check availability for this unit or provide pricing information?";
            } else {
              message += "\n\nI can help you find pet-friendly units in our other properties or check availability for this unit type.";
            }
          } else {
            message = "I'm sorry, but I wasn't able to check the pet policy at this time. Please try again or contact our leasing office directly.";
            confidence = Math.max(0.3, confidence - 0.3);
          }
          break;
          
        case 'general':
          message = "Thank you for your interest in our properties! I'd be happy to help you with:\n";
          message += "• Checking unit availability\n";
          message += "• Providing pricing information\n";
          message += "• Explaining our pet policies\n";
          message += "• Answering any other questions\n\n";
          message += "What would you like to know more about?";
          break;
          
        case 'unclear':
          message = "I'm not quite sure what you're asking about. Could you please clarify? I can help you with:\n";
          message += "• Unit availability and move-in dates\n";
          message += "• Rent prices and lease terms\n";
          message += "• Pet policies and restrictions\n";
          message += "• General property information\n\n";
          message += "Please let me know what specific information you need!";
          confidence = Math.max(0.2, confidence - 0.1);
          break;
          
        default:
          message = "Thank you for contacting us! I'm here to help with any questions about our properties. ";
          message += "Please let me know what you'd like to know more about.";
      }
      
      // Add general contact information
      message += "\n\nIf you need immediate assistance, please call our leasing office at (555) 123-4567 or email us at leasing@example.com.";
      
      const endTime = Date.now();
      const latency = endTime - startTime;
      
      console.log(`ResponseAgent generated response in ${latency}ms`);
      
      return {
        message,
        confidence,
        toolsUsed,
        metadata: {
          intent: context.intent.intent,
          sentiment: context.intent.sentiment,
          responseTime: latency,
          timestamp: new Date().toISOString()
        }
      };
      
    } catch (error) {
      console.error('ResponseAgent error:', error);
      
      return {
        message: "I'm sorry, but I encountered an error while generating a response. Please contact our leasing office directly for assistance.",
        confidence: 0.1,
        toolsUsed: [],
        metadata: {
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString()
        }
      };
    }
  }
  
  public async generateClarificationRequest(originalMessage: LeadMessage): Promise<AgentResponse> {
    const message = "I'd like to help you better. Could you please provide more specific information about:\n";
    const message2 = "• What type of unit you're looking for (studio, 1BR, 2BR, etc.)\n";
    const message3 = "• Your preferred move-in date\n";
    const message4 = "• Your budget range\n";
    const message5 = "• Any specific requirements (pets, amenities, etc.)\n\n";
    const message6 = "This will help me give you the most accurate and helpful information!";
    
    return {
      message: message + message2 + message3 + message4 + message5 + message6,
      confidence: 0.4,
      toolsUsed: ['ResponseAgent'],
      metadata: {
        intent: 'clarification',
        timestamp: new Date().toISOString()
      }
    };
  }
  
  public async generateErrorResponse(error: Error): Promise<AgentResponse> {
    return {
      message: "I'm sorry, but I encountered an unexpected error. Please try again in a moment or contact our leasing office directly for immediate assistance.",
      confidence: 0.1,
      toolsUsed: [],
      metadata: {
        error: error.message,
        timestamp: new Date().toISOString()
      }
    };
  }
}
