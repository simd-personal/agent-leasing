import { IntentAnalysis, AgentResponse } from '../../shared/types';

export interface Plan {
  tools: string[];
  priority: 'high' | 'medium' | 'low';
  estimatedLatency: number;
  confidence: number;
}

export class Planner {
  public async createPlan(intent: IntentAnalysis): Promise<Plan> {
    const startTime = Date.now();
    
    let tools: string[] = [];
    let priority: Plan['priority'] = 'medium';
    let estimatedLatency = 100; // base latency in ms
    let confidence = intent.confidence;
    
    switch (intent.intent) {
      case 'availability':
        tools = ['AvailabilityAgent'];
        priority = 'high';
        estimatedLatency = 150;
        break;
        
      case 'pricing':
        tools = ['PricingAgent'];
        priority = 'high';
        estimatedLatency = 120;
        break;
        
      case 'pet_policy':
        tools = ['PetPolicyAgent'];
        priority = 'high';
        estimatedLatency = 100;
        break;
        
      case 'general':
        tools = ['ResponseAgent'];
        priority = 'medium';
        estimatedLatency = 80;
        break;
        
      case 'unclear':
        tools = ['ResponseAgent'];
        priority = 'low';
        estimatedLatency = 200; // higher latency for clarification
        confidence = Math.max(0.2, confidence - 0.2);
        break;
        
      default:
        tools = ['ResponseAgent'];
        priority = 'medium';
        estimatedLatency = 100;
    }
    
    // Add ResponseAgent for final response generation if not already included
    if (!tools.includes('ResponseAgent')) {
      tools.push('ResponseAgent');
      estimatedLatency += 50;
    }
    
    // Add VoiceToneEnricher for sentiment-aware responses
    if (intent.sentiment !== 'neutral') {
      tools.push('VoiceToneEnricher');
      estimatedLatency += 30;
    }
    
    const endTime = Date.now();
    const latency = endTime - startTime;
    
    console.log(`Planner created plan in ${latency}ms: ${tools.join(', ')}`);
    
    return {
      tools,
      priority,
      estimatedLatency,
      confidence
    };
  }
  
  public async validatePlan(plan: Plan, intent: IntentAnalysis): Promise<boolean> {
    // Basic validation logic
    if (plan.tools.length === 0) {
      return false;
    }
    
    if (plan.confidence < 0.1) {
      return false;
    }
    
    if (plan.estimatedLatency > 1000) {
      return false;
    }
    
    // Ensure we have at least one domain-specific agent for clear intents
    if (intent.intent !== 'unclear' && intent.intent !== 'general') {
      const domainAgents = ['AvailabilityAgent', 'PricingAgent', 'PetPolicyAgent'];
      const hasDomainAgent = plan.tools.some(tool => domainAgents.includes(tool));
      
      if (!hasDomainAgent) {
        return false;
      }
    }
    
    return true;
  }
  
  public async optimizePlan(plan: Plan, context: any): Promise<Plan> {
    // Simple optimization: reduce latency for high-priority requests
    if (plan.priority === 'high' && plan.estimatedLatency > 200) {
      plan.estimatedLatency = Math.max(150, plan.estimatedLatency - 50);
    }
    
    // Add caching hints for repeated queries
    if (context?.isRepeatQuery) {
      plan.tools.unshift('CacheAgent');
      plan.estimatedLatency += 20;
    }
    
    return plan;
  }
}
