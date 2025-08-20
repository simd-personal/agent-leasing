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

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    this.subAgents = new Map();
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
          { id: 'unit_3', type: '2br', rent: 2100, available: false }
        ];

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
        const { moveInDate } = input;
        
        // Mock pricing calculation
        const baseRent = 1200;
        const deposit = baseRent;
        const special = moveInDate ? '1st month free' : null;
        
        return {
          monthlyRent: baseRent,
          deposit: deposit,
          totalFirstMonth: special ? 0 : baseRent + deposit,
          special: special,
          leaseTerms: [
            'Lease term: 12 months',
            'Monthly rent: $1200',
            'Security deposit: $1200 (refundable)',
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
          'unit_3': { allowed: false, fee: 0, restrictions: ['No pets allowed'] }
        };

        const policy = petPolicies[unitId] || petPolicies['unit_1'];
        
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

      // Step 1: Analyze the request and determine which sub-agents to involve
      const analysis = await this.analyzeRequest(message.content, requestId);
      
      // Step 2: Create execution plan
      const executionPlan = await this.createExecutionPlan(analysis, requestId);
      
      // Step 3: Execute sub-agents in parallel or sequence as needed
      const results = await this.executeSubAgents(executionPlan, requestId);
      subAgentResults.push(...results);
      
      // Step 4: Synthesize final response
      const finalResponse = await this.synthesizeResponse(message.content, results, requestId);
      
      const totalLatency = Date.now() - startTime;
      console.log(`[${requestId}] Agentic Orchestrator completed in ${totalLatency}ms`);

      return {
        message: finalResponse.reply,
        confidence: finalResponse.confidence,
        toolsUsed: finalResponse.agents_used,
        metadata: {
          action: finalResponse.action,
          reasoning: finalResponse.reasoning,
          totalLatency,
          llmModel: 'gpt-4',
          subAgentResults,
          executionPlan
        }
      };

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

  private async analyzeRequest(content: string, requestId: string): Promise<any> {
    const llmStart = Date.now();
    
    const completion = await this.openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are an intelligent request analyzer for a leasing assistant. Analyze the user's request and determine:

1. What information they need
2. Which specialized agents should be involved
3. The priority and sequence of agent execution
4. Any additional context or parameters needed

Available agents:
${Array.from(this.subAgents.entries()).map(([key, agent]) => 
  `- ${agent.name} (${key}): ${agent.description}`
).join('\n')}

Return a JSON object with:
{
  "primary_intent": "availability|pricing|pet_policy|research|general",
  "required_agents": ["agent_name1", "agent_name2"],
  "execution_sequence": ["agent_name1", "agent_name2"],
  "parameters": {
    "unitType": "studio|1br|2br|3br",
    "budget": number,
    "petType": "dog|cat|other",
    "moveInDate": "YYYY-MM-DD",
    "unitId": "specific_unit_id"
  },
  "confidence": 0.0-1.0,
  "reasoning": "explanation of analysis"
}`
        },
        {
          role: 'user',
          content: content
        }
      ],
      temperature: 0.1,
      max_tokens: 500
    });

    const llmLatency = Date.now() - llmStart;
    await logLLMResponse(requestId, 'gpt-4', completion.usage?.prompt_tokens || 0, completion.usage?.completion_tokens || 0, llmLatency);

    const response = completion.choices[0].message.content;
    return JSON.parse(response || '{}');
  }

  private async createExecutionPlan(analysis: any, requestId: string): Promise<any> {
    const llmStart = Date.now();
    
    const completion = await this.openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are an execution planner for a multi-agent leasing system. Create a detailed execution plan based on the request analysis.

Consider:
- Which agents need to run in parallel vs sequence
- What data needs to be passed between agents
- Error handling and fallback strategies
- Expected outcomes and success criteria

Return a JSON object with:
{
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
}`
        },
        {
          role: 'user',
          content: `Create execution plan for: ${JSON.stringify(analysis)}`
        }
      ],
      temperature: 0.1,
      max_tokens: 500
    });

    const llmLatency = Date.now() - llmStart;
    await logLLMResponse(requestId, 'gpt-4', completion.usage?.prompt_tokens || 0, completion.usage?.completion_tokens || 0, llmLatency);

    const response = completion.choices[0].message.content;
    return JSON.parse(response || '{}');
  }

  private async executeSubAgents(executionPlan: any, requestId: string): Promise<any[]> {
    const results: any[] = [];
    
          for (const step of executionPlan.execution_steps || []) {
        // Map agent names to internal keys
        let agentKey = step.agent.toLowerCase().replace(/\s+/g, '_');
        if (agentKey === 'pet_policy_agent') agentKey = 'pet_policy_agent';
        if (agentKey === 'availability_agent') agentKey = 'availability_agent';
        if (agentKey === 'pricing_agent') agentKey = 'pricing_agent';
        if (agentKey === 'research_agent') agentKey = 'research_agent';
        
        const agent = this.subAgents.get(agentKey);
        if (!agent) {
          console.warn(`[${requestId}] Unknown agent: ${step.agent} (mapped to ${agentKey})`);
          continue;
        }

      console.log(`[${requestId}] Executing ${agent.name}...`);
      
      const agentStart = Date.now();
      try {
        const result = await agent.execute(step.input, requestId);
        const agentLatency = Date.now() - agentStart;
        
        await logToolInvocation(requestId, agent.name, step.input, result, agentLatency);
        
        results.push({
          agent_name: agent.name,
          step: step.step,
          input: step.input,
          output: result,
          latency: agentLatency,
          success: true
        });
        
        console.log(`[${requestId}] ${agent.name} completed in ${agentLatency}ms`);
        
      } catch (error) {
        const agentLatency = Date.now() - agentStart;
        console.error(`[${requestId}] ${agent.name} failed:`, error);
        
        results.push({
          agent_name: agent.name,
          step: step.step,
          input: step.input,
          error: error instanceof Error ? error.message : 'Unknown error',
          latency: agentLatency,
          success: false
        });
      }
    }
    
    return results;
  }

  private async synthesizeResponse(originalMessage: string, subAgentResults: any[], requestId: string): Promise<AgenticResponse> {
    const llmStart = Date.now();
    
    const completion = await this.openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: `You are a response synthesizer for a multi-agent leasing system. Create a natural, helpful response based on the results from multiple specialized agents.

Guidelines:
- Be conversational and professional
- Include relevant information from all successful agent results
- Handle cases where some agents failed gracefully
- Ask for clarification if needed
- Provide actionable next steps when appropriate

Return a JSON object with:
{
  "reply": "natural language response",
  "action": "continue|end|clarify",
  "confidence": 0.0-1.0,
  "agents_used": ["agent1", "agent2"],
  "reasoning": "explanation of response"
}`
        },
        {
          role: 'user',
          content: `Original message: "${originalMessage}"

Agent results:
${JSON.stringify(subAgentResults, null, 2)}

Synthesize a helpful response.`
        }
      ],
      temperature: 0.3,
      max_tokens: 800
    });

    const llmLatency = Date.now() - llmStart;
    await logLLMResponse(requestId, 'gpt-4', completion.usage?.prompt_tokens || 0, completion.usage?.completion_tokens || 0, llmLatency);

    const response = completion.choices[0].message.content;
    return JSON.parse(response || '{}');
  }
}
