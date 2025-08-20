import { LeadMessage, AgentResponse, IntentAnalysis } from '../../shared/types';
import { IntentParser } from './IntentParser';
import { Planner } from './Planner';
import { AvailabilityAgent } from './AvailabilityAgent';
import { PricingAgent } from './PricingAgent';
import { PetPolicyAgent } from './PetPolicyAgent';
import { ResponseAgent } from './ResponseAgent';
import { VoiceToneEnricher } from './VoiceToneEnricher';
import { logToolInvocation, logLLMResponse } from '../middleware/logging';

export class AgentOrchestrator {
  private intentParser: IntentParser;
  private planner: Planner;
  private availabilityAgent: AvailabilityAgent;
  private pricingAgent: PricingAgent;
  private petPolicyAgent: PetPolicyAgent;
  private responseAgent: ResponseAgent;
  private voiceToneEnricher: VoiceToneEnricher;

  constructor() {
    this.intentParser = new IntentParser();
    this.planner = new Planner();
    this.availabilityAgent = new AvailabilityAgent();
    this.pricingAgent = new PricingAgent();
    this.petPolicyAgent = new PetPolicyAgent();
    this.responseAgent = new ResponseAgent();
    this.voiceToneEnricher = new VoiceToneEnricher();
  }

  public async processMessage(message: LeadMessage, requestId: string): Promise<AgentResponse> {
    const startTime = Date.now();
    
    try {
      console.log(`[${requestId}] Starting message processing for: "${message.content}"`);
      
      // Step 1: Parse intent
      const intentStart = Date.now();
      const intent = await this.intentParser.analyzeIntent(message);
      const intentLatency = Date.now() - intentStart;
      
      await logLLMResponse(requestId, 'IntentParser', 0, 0, intentLatency);
      
      console.log(`[${requestId}] Intent detected: ${intent.intent} (confidence: ${intent.confidence})`);
      
      // Step 2: Create execution plan
      const planStart = Date.now();
      const plan = await this.planner.createPlan(intent);
      const planLatency = Date.now() - planStart;
      
      console.log(`[${requestId}] Plan created: ${plan.tools.join(', ')} (estimated: ${plan.estimatedLatency}ms)`);
      
      // Step 3: Execute domain-specific agents based on plan
      const context: any = {
        intent,
        originalMessage: message
      };
      
      // Execute AvailabilityAgent if needed
      if (plan.tools.includes('AvailabilityAgent') && intent.intent === 'availability') {
        const agentStart = Date.now();
        const availabilityRequest = {
          unitType: intent.entities.unitType,
          moveInDate: intent.entities.moveInDate ? new Date(intent.entities.moveInDate) : undefined,
          budget: intent.entities.budget
        };
        
        const availabilityResponse = await this.availabilityAgent.checkAvailability(availabilityRequest);
        const agentLatency = Date.now() - agentStart;
        
        await logToolInvocation(requestId, 'AvailabilityAgent', availabilityRequest, availabilityResponse, agentLatency);
        context.availabilityResponse = availabilityResponse;
        
        console.log(`[${requestId}] AvailabilityAgent completed in ${agentLatency}ms`);
      }
      
      // Execute PricingAgent if needed
      if (plan.tools.includes('PricingAgent') && intent.intent === 'pricing') {
        const agentStart = Date.now();
        const pricingRequest = {
          unitId: intent.entities.unitId || 'unit_1', // Default to first unit if not specified
          leaseTerm: intent.entities.leaseTerm || 12, // Default to 12 months
          moveInDate: intent.entities.moveInDate ? new Date(intent.entities.moveInDate) : new Date()
        };
        
        const pricingResponse = await this.pricingAgent.getPricing(pricingRequest);
        const agentLatency = Date.now() - agentStart;
        
        await logToolInvocation(requestId, 'PricingAgent', pricingRequest, pricingResponse, agentLatency);
        context.pricingResponse = pricingResponse;
        
        console.log(`[${requestId}] PricingAgent completed in ${agentLatency}ms`);
      }
      
      // Execute PetPolicyAgent if needed
      if (plan.tools.includes('PetPolicyAgent') && intent.intent === 'pet_policy') {
        const agentStart = Date.now();
        const petPolicyRequest = {
          unitId: intent.entities.unitId || 'unit_1',
          petType: intent.entities.petType || 'pet',
          petSize: intent.entities.petSize || 'medium'
        };
        
        const petPolicyResponse = await this.petPolicyAgent.getPetPolicy(petPolicyRequest);
        const agentLatency = Date.now() - agentStart;
        
        await logToolInvocation(requestId, 'PetPolicyAgent', petPolicyRequest, petPolicyResponse, agentLatency);
        context.petPolicyResponse = petPolicyResponse;
        
        console.log(`[${requestId}] PetPolicyAgent completed in ${agentLatency}ms`);
      }
      
      // Step 4: Generate response
      const responseStart = Date.now();
      const response = await this.responseAgent.generateResponse(context);
      const responseLatency = Date.now() - responseStart;
      
      await logLLMResponse(requestId, 'ResponseAgent', 0, 0, responseLatency);
      
      console.log(`[${requestId}] ResponseAgent completed in ${responseLatency}ms`);
      
      // Step 5: Apply voice tone enrichment if needed
      let finalResponse = response;
      if (plan.tools.includes('VoiceToneEnricher') && intent.sentiment !== 'neutral') {
        const enrichmentStart = Date.now();
        finalResponse = await this.voiceToneEnricher.enrichResponse(response, intent.sentiment);
        const enrichmentLatency = Date.now() - enrichmentStart;
        
        await logToolInvocation(requestId, 'VoiceToneEnricher', { sentiment: intent.sentiment }, finalResponse, enrichmentLatency);
        
        console.log(`[${requestId}] VoiceToneEnricher completed in ${enrichmentLatency}ms`);
      }
      
      const totalLatency = Date.now() - startTime;
      console.log(`[${requestId}] Total processing time: ${totalLatency}ms`);
      
      return finalResponse;
      
    } catch (error) {
      console.error(`[${requestId}] AgentOrchestrator error:`, error);
      
      // Generate error response
      const errorResponse = await this.responseAgent.generateErrorResponse(error as Error);
      
      return {
        ...errorResponse,
        metadata: {
          ...errorResponse.metadata,
          processingError: true,
          totalLatency: Date.now() - startTime
        }
      };
    }
  }
  
  public async getSystemStatus(): Promise<{
    agents: string[];
    status: 'healthy' | 'degraded' | 'unhealthy';
    lastHealthCheck: Date;
  }> {
    const agents = [
      'IntentParser',
      'Planner',
      'AvailabilityAgent',
      'PricingAgent',
      'PetPolicyAgent',
      'ResponseAgent',
      'VoiceToneEnricher'
    ];
    
    return {
      agents,
      status: 'healthy',
      lastHealthCheck: new Date()
    };
  }
}
