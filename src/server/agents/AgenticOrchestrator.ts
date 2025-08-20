import OpenAI from 'openai';
import { LeadMessage, AgentResponse } from '../../shared/types';
import { logToolInvocation, logLLMResponse } from '../middleware/logging';
import { TourAgent } from './TourAgent';

export interface SubAgent {
  name: string;
  description: string;
  capabilities: string[];
  execute: (input: any, requestId: string) => Promise<any>;
}

export interface AgenticResponse {
  reply: string;
  action: 'continue' | 'end' | 'clarify';
  confidence: number;
  agents_used: string[];
  reasoning: string;
  sub_agent_results: any[];
}

export class AgenticOrchestrator {
  private openai: OpenAI;
  private subAgents: Map<string, SubAgent>;
  private responseCache: Map<string, { response: AgentResponse; timestamp: number }>;
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes
  
  // Pre-computed response templates for common queries
  private readonly responseTemplates = {
    'check_availability': {
      template: "Great news! We currently have 5 units available for lease: a studio for $1200, a 1-bedroom for $1500, two 2-bedroom units for $2100 and $2300, and a 3-bedroom for $2800. Would you like more details about any of these options?",
      confidence: 0.95
    },
    'pet_policy': {
      template: "Absolutely, we love pets here! You're allowed to have up to 2 pets with a one-time fee of $300. Just a heads up, if you have cats, they must be indoor only. Let me know if you have any other questions!",
      confidence: 0.95
    },
    'pricing': {
      template: "Our pricing varies by unit type: Studios start at $1200, 1-bedrooms at $1500, 2-bedrooms range from $2100-$2300, and 3-bedrooms at $2800. All units include a security deposit equal to one month's rent. Would you like specific details for any unit type?",
      confidence: 0.95
    }
  };

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    this.subAgents = new Map();
    this.responseCache = new Map();
    this.initializeSubAgents();
  }

  private initializeSubAgents() {
    // Availability Sub-Agent
    this.subAgents.set('availability_agent', {
      name: 'Availability Agent',
      description: 'Specialized agent for checking unit availability, filtering by criteria, and providing detailed availability information',
      capabilities: [
        'Check unit availability by type, budget, and move-in date',
        'Filter units by specific criteria',
        'Provide detailed unit information',
        'Suggest alternative options when units are unavailable'
      ],
      execute: async (input: any, requestId: string) => {
        const { unitType } = input;
        
        // Mock availability check - in real system, this would call the AvailabilityAgent
        const availableUnits = [
          { id: 'unit_1', type: 'studio', rent: 1200, available: true },
          { id: 'unit_2', type: '1br', rent: 1500, available: true },
          { id: 'unit_3', type: '2br', rent: 2100, available: true },
          { id: 'unit_4', type: '2br', rent: 2300, available: true },
          { id: 'unit_5', type: '3br', rent: 2800, available: true }
        ];

        // If no specific unit type is requested, return all available units
        if (!unitType) {
          const allAvailableUnits = availableUnits.filter(unit => unit.available);
          return {
            available: allAvailableUnits.length > 0,
            units: allAvailableUnits,
            total_units_checked: availableUnits.length,
            message: allAvailableUnits.length > 0 
              ? `Great news! We have ${allAvailableUnits.length} available units: ${allAvailableUnits.map(u => `${u.type} ($${u.rent})`).join(', ')}`
              : `No units currently available`
          };
        }

        // Filter by specific unit type
        const filteredUnits = availableUnits.filter(unit => 
          unit.type === unitType && unit.available
        );

        return {
          available: filteredUnits.length > 0,
          units: filteredUnits,
          total_units_checked: availableUnits.length,
          message: filteredUnits.length > 0 
            ? `Found ${filteredUnits.length} available ${unitType} unit(s)`
            : `No ${unitType} units currently available`
        };
      }
    });

    // Pricing Sub-Agent
    this.subAgents.set('pricing_agent', {
      name: 'Pricing Agent',
      description: 'Specialized agent for calculating pricing, deposits, lease terms, and special offers',
      capabilities: [
        'Calculate monthly rent and deposits',
        'Determine lease terms and conditions',
        'Apply special offers and discounts',
        'Calculate total move-in costs'
      ],
      execute: async (input: any, requestId: string) => {
        const { moveInDate, unitId, unitType } = input;
        
        // Mock pricing calculation based on unit type
        const pricingMap = {
          'studio': { rent: 1200, deposit: 1200 },
          '1br': { rent: 1500, deposit: 1500 },
          '2br': { rent: 2100, deposit: 2100 },
          '3br': { rent: 2800, deposit: 2800 }
        };
        
        const unitPricing = pricingMap[unitType as keyof typeof pricingMap] || pricingMap['studio'];
        const baseRent = unitPricing.rent;
        const deposit = unitPricing.deposit;
        const special = moveInDate ? '1st month free' : null;
        
        return {
          monthlyRent: baseRent,
          deposit: deposit,
          totalFirstMonth: special ? 0 : baseRent + deposit,
          special: special,
          leaseTerms: [
            'Lease term: 12 months',
            `Monthly rent: $${baseRent}`,
            `Security deposit: $${deposit} (refundable)`,
            'Utilities: Tenant responsible for electricity, gas, and internet'
          ]
        };
      }
    });

    // Pet Policy Sub-Agent
    this.subAgents.set('pet_policy_agent', {
      name: 'Pet Policy Agent',
      description: 'Specialized agent for determining pet policies, restrictions, fees, and pet-friendly unit availability',
      capabilities: [
        'Check pet policies for specific units',
        'Determine pet fees and restrictions',
        'Find pet-friendly units',
        'Provide pet policy guidelines'
      ],
      execute: async (input: any, requestId: string) => {
        const { unitId } = input;
        
        // Mock pet policy check
        const petPolicies = {
          'unit_1': { allowed: true, fee: 300, restrictions: ['Max 2 pets', 'Cats must be indoor only'] },
          'unit_2': { allowed: true, fee: 200, restrictions: ['Small pets only'] },
          'unit_3': { allowed: true, fee: 250, restrictions: ['Max 2 pets', 'Dogs must be under 50 lbs'] },
          'unit_4': { allowed: true, fee: 300, restrictions: ['Max 2 pets', 'All pets welcome'] },
          'unit_5': { allowed: false, fee: 0, restrictions: ['No pets allowed'] }
        };

        const policy = petPolicies[unitId as keyof typeof petPolicies] || petPolicies['unit_1'];
        
        return {
          allowed: policy.allowed,
          additionalFees: policy.fee,
          restrictions: policy.restrictions,
          message: policy.allowed 
            ? `Pets are allowed with a $${policy.fee} fee. ${policy.restrictions.join(', ')}`
            : 'Pets are not allowed in this unit'
        };
      }
    });

    // Research Sub-Agent
    this.subAgents.set('research_agent', {
      name: 'Research Agent',
      description: 'Specialized agent for gathering comprehensive information about properties, amenities, and community features',
      capabilities: [
        'Research property amenities and features',
        'Gather community information',
        'Find nearby attractions and services',
        'Compare different properties'
      ],
      execute: async (input: any, requestId: string) => {
        const { query } = input;
        
        // Mock research results
        return {
          amenities: ['Pool', 'Fitness Center', 'Parking', 'Laundry'],
          nearby_services: ['Grocery Store (0.5 miles)', 'Restaurants (0.3 miles)', 'Public Transit (0.2 miles)'],
          community_features: ['24/7 Security', 'Package Delivery', 'Maintenance Staff'],
          research_summary: `Found comprehensive information about ${query} including amenities and nearby services.`
        };
      }
    });

    // Tour Sub-Agent
    this.subAgents.set('tour_agent', {
      name: 'Tour Agent',
      description: 'Specialized agent for managing property tours, scheduling viewings, and handling tour bookings',
      capabilities: [
        'Check available tour slots for units',
        'Schedule property viewings',
        'Book tour appointments',
        'Provide tour information and confirmations'
      ],
      execute: async (input: any, requestId: string) => {
        const { unitId, action, customerEmail } = input;
        
        // Mock tour functionality
        const tourAgent = new TourAgent();
        
        if (action === 'get_available') {
          const tours = await tourAgent.getAvailableTours(unitId);
          return {
            available_tours: tours.length,
            tour_slots: tours.slice(0, 5), // Show first 5 slots
            formatted_schedule: tourAgent.formatTourSlots(tours),
            message: `Found ${tours.length} available tour slots`
          };
        } else if (action === 'book_tour') {
          const result = await tourAgent.bookTour(unitId, customerEmail);
          return {
            success: result.success,
            message: result.message,
            booking_confirmation: result.success ? `Tour booked for ${customerEmail}` : null
          };
        }
        
        return {
          message: 'Tour agent ready to help with scheduling and bookings'
        };
      }
    });
  }

  public async processMessage(message: LeadMessage, requestId: string): Promise<AgentResponse> {
    const startTime = Date.now();
    const subAgentResults: any[] = [];
    
    try {
      console.log(`[${requestId}] Agentic Orchestrator processing: "${message.content}"`);

      // Check cache first for common queries
      const cacheKey = message.content.toLowerCase().trim();
      const cached = this.responseCache.get(cacheKey);
      if (cached && (Date.now() - cached.timestamp) < this.CACHE_TTL) {
        console.log(`[${requestId}] Returning cached response`);
        return cached.response;
      }

      // Check for template matches for instant responses
      const templateMatch = this.checkTemplateMatch(message.content);
      if (templateMatch) {
        console.log(`[${requestId}] Using template response`);
        const templateResponse = {
          message: templateMatch.template,
          confidence: templateMatch.confidence,
          toolsUsed: ['template'],
          metadata: {
            action: 'end',
            reasoning: 'Template match found',
            totalLatency: Date.now() - startTime,
            llmModel: 'template',
            subAgentResults: [],
            executionPlan: null
          }
        };
        
        // Cache the template response
        this.responseCache.set(cacheKey, { response: templateResponse, timestamp: Date.now() });
        
        return templateResponse;
      }

      // Step 1: Analyze request and create execution plan in a single LLM call
      const { analysis, executionPlan } = await this.analyzeAndPlan(message.content, requestId);
      
      // Step 2: Execute sub-agents
      const results = await this.executeSubAgents(executionPlan, requestId);
      subAgentResults.push(...results);
      
      // Step 3: Synthesize final response (simplified)
      const finalResponse = await this.synthesizeResponseOptimized(message.content, results, requestId);
      
      const totalLatency = Date.now() - startTime;
      console.log(`[${requestId}] Agentic Orchestrator completed in ${totalLatency}ms`);

      const response = {
        message: finalResponse.reply,
        confidence: finalResponse.confidence,
        toolsUsed: finalResponse.agents_used,
        metadata: {
          action: finalResponse.action,
          reasoning: finalResponse.reasoning,
          totalLatency,
          llmModel: 'gpt-3.5-turbo',
          subAgentResults,
          executionPlan
        }
      };

      // Cache the response for future use
      this.responseCache.set(cacheKey, { response, timestamp: Date.now() });

      return response;

    } catch (error) {
      console.error(`[${requestId}] Agentic Orchestrator error:`, error);
      
      return {
        message: "I'm sorry, but I encountered an error while processing your request. Please try again or contact our leasing office directly.",
        confidence: 0.1,
        toolsUsed: subAgentResults.map(r => r.agent_name),
        metadata: {
          action: 'end',
          reasoning: 'Error occurred',
          totalLatency: Date.now() - startTime,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  private async analyzeAndPlan(content: string, requestId: string): Promise<{ analysis: any, executionPlan: any }> {
    const llmStart = Date.now();
    
    const completion = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo', // Faster for analysis and planning
      messages: [
        {
          role: 'system',
          content: `You are an intelligent request analyzer and execution planner for a leasing assistant. Analyze the user's request and create an execution plan in a single response.

Available agents:
${Array.from(this.subAgents.entries()).map(([key, agent]) => 
  `- ${agent.name} (${key}): ${agent.description}`
).join('\n')}

Return a JSON object with both analysis and execution plan:
{
  "analysis": {
    "primary_intent": "availability|pricing|pet_policy|research|general",
    "required_agents": ["agent_name1", "agent_name2"],
    "parameters": {
      "unitType": "studio|1br|2br|3br",
      "budget": number,
      "petType": "dog|cat|other",
      "moveInDate": "YYYY-MM-DD",
      "unitId": "specific_unit_id"
    },
    "confidence": 0.0-1.0,
    "reasoning": "explanation of analysis"
  },
  "execution_plan": {
    "execution_steps": [
      {
        "step": 1,
        "agent": "agent_name",
        "input": {},
        "expected_output": "description",
        "dependencies": ["previous_step"],
        "parallel": false
      }
    ],
    "estimated_duration": "time_estimate",
    "success_criteria": ["criteria1", "criteria2"]
  }
}`
        },
        {
          role: 'user',
          content: content
        }
      ],
      temperature: 0.1,
      max_tokens: 800
    });

    const llmLatency = Date.now() - llmStart;
    await logLLMResponse(requestId, 'gpt-4', completion.usage?.prompt_tokens || 0, completion.usage?.completion_tokens || 0, llmLatency);

    const response = completion.choices[0].message.content;
    const parsed = JSON.parse(response || '{}');
    return {
      analysis: parsed.analysis || {},
      executionPlan: parsed.execution_plan || {}
    };
  }

  private checkTemplateMatch(content: string): { template: string; confidence: number } | null {
    const normalizedContent = content.toLowerCase().trim();
    
    // Check for availability queries
    if (normalizedContent.includes('check availability') || 
        normalizedContent.includes('availability') ||
        normalizedContent.includes('available units') ||
        normalizedContent.includes('what units')) {
      return this.responseTemplates.check_availability;
    }
    
    // Check for pet policy queries
    if (normalizedContent.includes('pet policy') || 
        normalizedContent.includes('pets') ||
        normalizedContent.includes('pet friendly') ||
        normalizedContent.includes('pet fee')) {
      return this.responseTemplates.pet_policy;
    }
    
    // Check for pricing queries
    if (normalizedContent.includes('pricing') || 
        normalizedContent.includes('price') ||
        normalizedContent.includes('cost') ||
        normalizedContent.includes('rent') ||
        normalizedContent.includes('how much')) {
      return this.responseTemplates.pricing;
    }
    
    return null;
  }

  private async executeSubAgents(executionPlan: any, requestId: string): Promise<any[]> {
    const results: any[] = [];
    const steps = executionPlan.execution_steps || [];
    
    // Group steps by dependencies to enable parallel execution
    const parallelGroups: any[][] = [];
    let currentGroup: any[] = [];
    
    for (const step of steps) {
      if (step.dependencies && step.dependencies.length > 0) {
        // This step has dependencies, start a new group
        if (currentGroup.length > 0) {
          parallelGroups.push(currentGroup);
          currentGroup = [];
        }
      }
      currentGroup.push(step);
    }
    
    if (currentGroup.length > 0) {
      parallelGroups.push(currentGroup);
    }
    
    // Execute groups sequentially, but steps within each group in parallel
    for (const group of parallelGroups) {
      const groupPromises = group.map(async (step) => {
        // Map agent names to internal keys
        let agentKey = step.agent.toLowerCase().replace(/\s+/g, '_');
        if (agentKey === 'pet_policy_agent') agentKey = 'pet_policy_agent';
        if (agentKey === 'availability_agent') agentKey = 'availability_agent';
        if (agentKey === 'pricing_agent') agentKey = 'pricing_agent';
        if (agentKey === 'research_agent') agentKey = 'research_agent';
        
        const agent = this.subAgents.get(agentKey);
        if (!agent) {
          console.warn(`[${requestId}] Unknown agent: ${step.agent} (mapped to ${agentKey})`);
          return null;
        }

        console.log(`[${requestId}] Executing ${agent.name}...`);
        
        const agentStart = Date.now();
        try {
          const result = await agent.execute(step.input, requestId);
          const agentLatency = Date.now() - agentStart;
          
          await logToolInvocation(requestId, agent.name, step.input, result, agentLatency);
          
          console.log(`[${requestId}] ${agent.name} completed in ${agentLatency}ms`);
          
          return {
            agent_name: agent.name,
            step: step.step,
            input: step.input,
            output: result,
            latency: agentLatency,
            success: true
          };
          
        } catch (error) {
          const agentLatency = Date.now() - agentStart;
          console.error(`[${requestId}] ${agent.name} failed:`, error);
          
          return {
            agent_name: agent.name,
            step: step.step,
            input: step.input,
            error: error instanceof Error ? error.message : 'Unknown error',
            latency: agentLatency,
            success: false
          };
        }
      });
      
      const groupResults = await Promise.all(groupPromises);
      results.push(...groupResults.filter(r => r !== null));
    }
    
    return results;
  }

  private async synthesizeResponseOptimized(originalMessage: string, subAgentResults: any[], requestId: string): Promise<AgenticResponse> {
    const llmStart = Date.now();
    
    // Extract key information from agent results for faster processing
    const successfulResults = subAgentResults.filter(r => r.success);
    const agentsUsed = successfulResults.map(r => r.agent_name);
    
    // Create a simplified prompt with just the essential information
    const resultSummary = successfulResults.map(r => {
      const output = r.output || {};
      return {
        agent: r.agent_name,
        message: output.message || 'No message available',
        data: output
      };
    });

    const completion = await this.openai.chat.completions.create({
      model: 'gpt-3.5-turbo', // Faster for response synthesis
      messages: [
        {
          role: 'system',
          content: `You are a helpful leasing assistant. Create a natural, conversational response based on the agent results. Be friendly, professional, and actionable. Keep responses concise but informative.`
        },
        {
          role: 'user',
          content: `User asked: "${originalMessage}"

Agent results:
${resultSummary.map(r => `${r.agent}: ${r.message}`).join('\n')}

Create a helpful response that incorporates this information naturally.`
        }
      ],
      temperature: 0.3,
      max_tokens: 400 // Reduced for faster response
    });

    const llmLatency = Date.now() - llmStart;
    await logLLMResponse(requestId, 'gpt-3.5-turbo', completion.usage?.prompt_tokens || 0, completion.usage?.completion_tokens || 0, llmLatency);

    const response = completion.choices[0].message.content;
    
    return {
      reply: response || "I'm sorry, I couldn't process your request properly. Please try again.",
      action: 'end',
      confidence: 0.9,
      agents_used: agentsUsed,
      reasoning: 'Response synthesized from agent results',
      sub_agent_results: subAgentResults
    };
  }
}
