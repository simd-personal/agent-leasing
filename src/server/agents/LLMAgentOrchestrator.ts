import OpenAI from 'openai';
import { LeadMessage, AgentResponse } from '../../shared/types';
import { AvailabilityAgent } from './AvailabilityAgent';
import { PricingAgent } from './PricingAgent';
import { PetPolicyAgent } from './PetPolicyAgent';
import { logToolInvocation, logLLMResponse } from '../middleware/logging';

export interface ToolResult {
  tool_name: string;
  input: any;
  output: any;
  latency: number;
}

export interface LLMResponse {
  reply: string;
  action: 'continue' | 'end' | 'clarify';
  confidence: number;
  tools_used: string[];
  reasoning: string;
}

export class LLMAgentOrchestrator {
  private openai: OpenAI;
  private availabilityAgent: AvailabilityAgent;
  private pricingAgent: PricingAgent;
  private petPolicyAgent: PetPolicyAgent;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.warn('⚠️  OPENAI_API_KEY not found. Using mock LLM mode.');
      this.openai = null as any;
    } else {
      this.openai = new OpenAI({
        apiKey,
      });
    }
    this.availabilityAgent = new AvailabilityAgent();
    this.pricingAgent = new PricingAgent();
    this.petPolicyAgent = new PetPolicyAgent();
  }

  public async processMessage(message: LeadMessage, requestId: string): Promise<AgentResponse> {
    const startTime = Date.now();
    const toolResults: ToolResult[] = [];
    
    try {
      console.log(`[${requestId}] LLM Agent processing: "${message.content}"`);

      // If no OpenAI API key, use mock mode
      if (!this.openai) {
        return this.processMessageMock(message, requestId, startTime);
      }

      // Define the available tools/functions
      const tools = [
        {
          type: 'function' as const,
          function: {
            name: 'check_availability',
            description: 'Check unit availability for a specific community and bedroom count',
            parameters: {
              type: 'object',
              properties: {
                community_id: {
                  type: 'string',
                  description: 'The community/property ID (default: "main")'
                },
                bedrooms: {
                  type: 'string',
                  description: 'Number of bedrooms (studio, 1br, 2br, 3br)'
                }
              },
              required: ['bedrooms']
            }
          }
        },
        {
          type: 'function' as const,
          function: {
            name: 'check_pet_policy',
            description: 'Check pet policy for a specific community and pet type',
            parameters: {
              type: 'object',
              properties: {
                community_id: {
                  type: 'string',
                  description: 'The community/property ID (default: "main")'
                },
                pet_type: {
                  type: 'string',
                  description: 'Type of pet (dog, cat, bird, etc.)'
                }
              },
              required: ['pet_type']
            }
          }
        },
        {
          type: 'function' as const,
          function: {
            name: 'get_pricing',
            description: 'Get pricing information for a specific unit and move-in date',
            parameters: {
              type: 'object',
              properties: {
                community_id: {
                  type: 'string',
                  description: 'The community/property ID (default: "main")'
                },
                unit_id: {
                  type: 'string',
                  description: 'The specific unit ID'
                },
                move_in_date: {
                  type: 'string',
                  description: 'Move-in date in YYYY-MM-DD format'
                }
              },
              required: ['unit_id', 'move_in_date']
            }
          }
        }
      ];

      // Initial conversation with the user
      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        {
          role: 'system',
          content: `You are an AI leasing assistant that helps potential tenants find and lease apartments. You have access to three tools:

1. check_availability - Check what units are available
2. check_pet_policy - Check pet policies and fees
3. get_pricing - Get pricing for specific units

Your job is to:
- Understand what the user is asking for
- Decide which tools to call (if any)
- Chain tool calls when needed (e.g., check availability first, then get pricing for available units)
- Provide helpful, accurate responses
- Ask for clarification when needed

Always be helpful and professional. If you need more information from the user, ask for it clearly.`
        },
        {
          role: 'user',
          content: message.content
        }
      ];

      let maxIterations = 5; // Prevent infinite loops
      let currentIteration = 0;

      while (currentIteration < maxIterations) {
        currentIteration++;
        
        console.log(`[${requestId}] LLM iteration ${currentIteration}`);

        // Call OpenAI with function calling
        const llmStart = Date.now();
        const completion = await this.openai.chat.completions.create({
          model: 'gpt-4',
          messages,
          tools,
          tool_choice: 'auto',
          temperature: 0.1,
          max_tokens: 1000
        });

        const llmLatency = Date.now() - llmStart;
        const response = completion.choices[0];
        
        // Log LLM response
        await logLLMResponse(
          requestId, 
          'gpt-4', 
          completion.usage?.prompt_tokens || 0,
          completion.usage?.completion_tokens || 0,
          llmLatency
        );

        // Check if the model wants to call a function
        if (response.message.tool_calls && response.message.tool_calls.length > 0) {
          // Add the assistant's message to the conversation
          messages.push(response.message);

          // Process each tool call
          for (const toolCall of response.message.tool_calls) {
            const toolStart = Date.now();
            const functionName = toolCall.function.name;
            const functionArgs = JSON.parse(toolCall.function.arguments);

            console.log(`[${requestId}] Calling tool: ${functionName} with args:`, functionArgs);

            let toolOutput: any;

            // Execute the appropriate tool
            switch (functionName) {
              case 'check_availability':
                toolOutput = await this.executeAvailabilityCheck(functionArgs, requestId);
                break;
              case 'check_pet_policy':
                toolOutput = await this.executePetPolicyCheck(functionArgs, requestId);
                break;
              case 'get_pricing':
                toolOutput = await this.executePricingCheck(functionArgs, requestId);
                break;
              default:
                toolOutput = { error: `Unknown function: ${functionName}` };
            }

            const toolLatency = Date.now() - toolStart;

            // Log tool invocation
            await logToolInvocation(requestId, functionName, functionArgs, toolOutput, toolLatency);

            // Store tool result
            toolResults.push({
              tool_name: functionName,
              input: functionArgs,
              output: toolOutput,
              latency: toolLatency
            });

            // Add the tool result to the conversation
            messages.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              content: JSON.stringify(toolOutput)
            });
          }
        } else {
          // No tool calls, the model is ready to respond
          const llmResponse = response.message.content;
          
          if (llmResponse) {
            // Parse the response to extract structured information
            const parsedResponse = this.parseLLMResponse(llmResponse, toolResults);
            
            const totalLatency = Date.now() - startTime;
            console.log(`[${requestId}] LLM Agent completed in ${totalLatency}ms`);

            return {
              message: parsedResponse.reply,
              confidence: parsedResponse.confidence,
              toolsUsed: parsedResponse.tools_used,
              metadata: {
                action: parsedResponse.action,
                reasoning: parsedResponse.reasoning,
                totalLatency,
                llmModel: 'gpt-4',
                toolResults
              }
            };
          }
        }
      }

      // If we've exceeded max iterations, return a fallback response
      return {
        message: "I'm sorry, but I'm having trouble processing your request. Please try rephrasing your question or contact our leasing office directly.",
        confidence: 0.1,
        toolsUsed: toolResults.map(t => t.tool_name),
        metadata: {
          action: 'end',
          reasoning: 'Max iterations exceeded',
          totalLatency: Date.now() - startTime,
          error: 'Max iterations exceeded'
        }
      };

    } catch (error) {
      console.error(`[${requestId}] LLM Agent error:`, error);
      
      return {
        message: "I'm sorry, but I encountered an error while processing your request. Please try again or contact our leasing office directly.",
        confidence: 0.1,
        toolsUsed: toolResults.map(t => t.tool_name),
        metadata: {
          action: 'end',
          reasoning: 'Error occurred',
          totalLatency: Date.now() - startTime,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  private async executeAvailabilityCheck(args: any, requestId: string): Promise<any> {
    const { community_id = 'main', bedrooms } = args;
    
    // Convert bedroom format if needed
    let unitType = bedrooms;
    if (bedrooms === 'studio') unitType = 'studio';
    else if (bedrooms === '1') unitType = '1br';
    else if (bedrooms === '2') unitType = '2br';
    else if (bedrooms === '3') unitType = '3br';

    const availabilityResponse = await this.availabilityAgent.checkAvailability({
      unitType,
      budget: undefined,
      moveInDate: undefined
    });

    // Format response to match the expected schema
    if (availabilityResponse.available && availabilityResponse.units.length > 0) {
      const unit = availabilityResponse.units[0]; // Return first available unit
      return {
        unit_id: unit.id,
        description: `${unit.type} unit on floor ${unit.floor}`,
        available: true,
        rent: unit.rent,
        amenities: unit.amenities,
        available_date: unit.availableDate?.toISOString().split('T')[0] || 'immediate'
      };
    } else {
      return {
        available: false,
        message: availabilityResponse.message
      };
    }
  }

  private async executePetPolicyCheck(args: any, requestId: string): Promise<any> {
    const { community_id = 'main', pet_type } = args;
    
    // Get a sample unit to check pet policy (in a real system, you'd specify the unit)
    const units = await this.availabilityAgent.getAvailableUnits();
    const sampleUnit = units.find(u => u.petPolicy !== 'not_allowed') || units[0];
    
    if (!sampleUnit) {
      return {
        allowed: false,
        fee: 0,
        notes: "No pet-friendly units available"
      };
    }

    const petPolicyResponse = await this.petPolicyAgent.getPetPolicy({
      unitId: sampleUnit.id,
      petType: pet_type,
      petSize: 'medium' // Default size
    });

    return {
      allowed: petPolicyResponse.allowed,
      fee: petPolicyResponse.additionalFees,
      notes: petPolicyResponse.restrictions.join(', '),
      unit_id: sampleUnit.id
    };
  }

  private async executePricingCheck(args: any, requestId: string): Promise<any> {
    const { community_id = 'main', unit_id, move_in_date } = args;
    
    const pricingResponse = await this.pricingAgent.getPricing({
      unitId: unit_id,
      leaseTerm: 12, // Default to 12 months
      moveInDate: new Date(move_in_date)
    });

    // Check for specials based on move-in date
    const moveInDate = new Date(move_in_date);
    const currentDate = new Date();
    const daysUntilMoveIn = Math.ceil((moveInDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));
    
    let special = null;
    if (daysUntilMoveIn <= 30) {
      special = "1st month free";
    } else if (daysUntilMoveIn <= 60) {
      special = "$500 move-in credit";
    }

    return {
      rent: pricingResponse.monthlyRent,
      deposit: pricingResponse.deposit,
      total_first_month: pricingResponse.totalFirstMonth,
      special: special,
      lease_terms: pricingResponse.leaseTerms
    };
  }

  private parseLLMResponse(content: string, toolResults: ToolResult[]): LLMResponse {
    // Extract tools used from tool results
    const tools_used = toolResults.map(t => t.tool_name);
    
    // Simple parsing - in a production system, you might want more sophisticated parsing
    let action: 'continue' | 'end' | 'clarify' = 'end';
    let confidence = 0.8;
    
    if (content.toLowerCase().includes('need more information') || 
        content.toLowerCase().includes('could you clarify') ||
        content.toLowerCase().includes('please provide')) {
      action = 'clarify';
      confidence = 0.6;
    } else if (tools_used.length > 0) {
      action = 'end';
      confidence = 0.9;
    }

    return {
      reply: content,
      action,
      confidence,
      tools_used,
      reasoning: `Used ${tools_used.length} tools to process the request`
    };
  }

  private async processMessageMock(message: LeadMessage, requestId: string, startTime: number): Promise<AgentResponse> {
    const content = message.content.toLowerCase();
    const toolResults: ToolResult[] = [];
    
    // Simple keyword-based routing for mock mode
    if (content.includes('available') || content.includes('availability') || content.includes('unit')) {
      const toolStart = Date.now();
      const args = { community_id: 'main', bedrooms: '2' };
      const output = await this.executeAvailabilityCheck(args, requestId);
      const toolLatency = Date.now() - toolStart;
      
      toolResults.push({
        tool_name: 'check_availability',
        input: args,
        output,
        latency: toolLatency
      });

      return {
        message: `I found ${output.available ? 'a unit available' : 'no units available'} for your search. ${output.available ? `Unit ${output.unit_id} is a ${output.description} for $${output.rent}/month.` : 'Please check back later or contact our office.'}`,
        confidence: 0.8,
        toolsUsed: ['check_availability'],
        metadata: {
          action: 'end',
          reasoning: 'Mock availability check',
          totalLatency: Date.now() - startTime,
          llmModel: 'mock',
          toolResults
        }
      };
    } else if (content.includes('pet') || content.includes('dog') || content.includes('cat')) {
      const toolStart = Date.now();
      const args = { community_id: 'main', pet_type: 'dog' };
      const output = await this.executePetPolicyCheck(args, requestId);
      const toolLatency = Date.now() - toolStart;
      
      toolResults.push({
        tool_name: 'check_pet_policy',
        input: args,
        output,
        latency: toolLatency
      });

      return {
        message: `Our pet policy: ${output.allowed ? 'Pets are allowed' : 'Pets are not allowed'}. ${output.allowed ? `Pet fee: $${output.fee}. ${output.notes}` : ''}`,
        confidence: 0.8,
        toolsUsed: ['check_pet_policy'],
        metadata: {
          action: 'end',
          reasoning: 'Mock pet policy check',
          totalLatency: Date.now() - startTime,
          llmModel: 'mock',
          toolResults
        }
      };
    } else if (content.includes('rent') || content.includes('price') || content.includes('cost')) {
      const toolStart = Date.now();
      const args = { community_id: 'main', unit_id: 'unit_1', move_in_date: '2024-03-01' };
      const output = await this.executePricingCheck(args, requestId);
      const toolLatency = Date.now() - toolStart;
      
      toolResults.push({
        tool_name: 'get_pricing',
        input: args,
        output,
        latency: toolLatency
      });

      return {
        message: `Pricing for unit ${args.unit_id}: Rent $${output.rent}/month, deposit $${output.deposit}. ${output.special ? `Special: ${output.special}` : ''}`,
        confidence: 0.8,
        toolsUsed: ['get_pricing'],
        metadata: {
          action: 'end',
          reasoning: 'Mock pricing check',
          totalLatency: Date.now() - startTime,
          llmModel: 'mock',
          toolResults
        }
      };
    } else {
      return {
        message: "I'm here to help with availability, pricing, and pet policies. What would you like to know?",
        confidence: 0.6,
        toolsUsed: [],
        metadata: {
          action: 'clarify',
          reasoning: 'Mock general response',
          totalLatency: Date.now() - startTime,
          llmModel: 'mock',
          toolResults
        }
      };
    }
  }
}
