# 🤖 Agentic Leasing Assistant

A **state-of-the-art multi-agent leasing assistant** built with TypeScript, featuring a truly agentic workflow with an **Orchestrator Agent** that intelligently delegates tasks to specialized **Sub-Agents**. This system demonstrates advanced AI agent architecture patterns for handling complex property inquiries, availability checks, pricing information, and pet policies.

## ✨ Key Highlights

- **🎯 True Agentic Workflow**: Orchestrator Agent with intelligent sub-agent delegation
- **🧠 LLM-Powered Intelligence**: GPT-4 integration for natural language understanding
- **⚡ Real-time Processing**: Fast, responsive chat interface with comprehensive logging
- **🔧 Modular Architecture**: Easy to extend with new agents and capabilities
- **📊 Production Ready**: Comprehensive testing, error handling, and monitoring

## 🏗️ Architecture Overview

### **Agentic Architecture**
This system implements a **truly agentic workflow** with an **Orchestrator Agent** that delegates tasks to specialized **Sub-Agents**:

- **Orchestrator Agent**: Analyzes requests, creates execution plans, and synthesizes responses
- **Sub-Agents**: Specialized agents for specific domains (availability, pricing, pet policy, research)
- **Intelligent Delegation**: LLM decides which agents to involve and in what sequence
- **Parallel/Sequential Execution**: Agents can run in parallel or sequence based on dependencies
- **Error Handling**: Graceful fallbacks when sub-agents fail
- **Response Synthesis**: Natural language responses combining multiple agent outputs

### System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React + Tailwind)             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   ChatInterface │  │   MessageList   │  │  MessageInput   │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Express.js Backend                           │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   /api/reply    │  │   /api/health   │  │  Middleware     │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                Agent Orchestration Layer                        │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │  IntentParser   │  │     Planner     │  │   Orchestrator  │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Domain-Specific Agents                       │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │AvailabilityAgent│  │  PricingAgent   │  │ PetPolicyAgent  │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │ ResponseAgent   │  │VoiceToneEnricher│  │                 │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Data Layer                                   │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │   SQLite DB     │  │  Mock Inventory │  │   Logging       │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Agent Workflow

1. **Request Analysis**: Orchestrator Agent analyzes the user message to determine:
   - Primary intent and required information
   - Which sub-agents should be involved
   - Execution sequence and dependencies
   - Required parameters for each agent

2. **Execution Planning**: Creates a detailed execution plan with:
   - Step-by-step agent execution sequence
   - Parallel vs sequential execution decisions
   - Data flow between agents
   - Error handling strategies

3. **Sub-Agent Execution**: Delegates tasks to specialized agents:
   - **Availability Agent**: Checks unit availability and filters by criteria
   - **Pricing Agent**: Calculates costs, deposits, and lease terms
   - **Pet Policy Agent**: Determines pet policies, fees, and restrictions
   - **Research Agent**: Gathers property amenities and community information

4. **Response Synthesis**: Combines all agent outputs into a natural, coherent response
5. **Action Selection**: Determines next steps (continue, end, or clarify)

### Key Features

- **Agentic Workflow**: True multi-agent orchestration with intelligent delegation
- **Specialized Sub-Agents**: Domain-specific agents for availability, pricing, pet policy, and research
- **Intelligent Execution Planning**: LLM-driven execution plans with parallel/sequential optimization
- **Response Synthesis**: Natural language responses combining multiple agent outputs
- **Modular Agent Architecture**: Each agent has a single responsibility and can be easily extended
- **Comprehensive Logging**: Request tracking, agent invocation logging, and performance metrics
- **Mock Data Integration**: SQLite database with realistic property inventory
- **Real-time Chat Interface**: Modern React UI with Tailwind CSS styling

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- SQLite3
- OpenAI API key (for full LLM functionality)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/simd-personal/agent-leasing.git
   cd agent-leasing
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up OpenAI API key**
   ```bash
   cp env.example .env
   # Edit .env and add your OpenAI API key
   OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Start development servers**
   ```bash
   npm run dev
   ```

   This will start:
   - Frontend: http://localhost:3000
   - Backend: http://localhost:3001

### 🎯 Try It Out

Once the servers are running, you can:

1. **Open the chat interface** at http://localhost:3000
2. **Test the API directly**:
   ```bash
   curl -X POST http://localhost:3001/api/reply \
     -H "Content-Type: application/json" \
     -d '{"message": "Do you have any 2-bedroom units available?"}'
   ```
3. **Check system health**:
   ```bash
   curl http://localhost:3001/api/health
   ```

### Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build both frontend and backend for production
- `npm run test` - Run all unit tests
- `npm run test:watch` - Run tests in watch mode
- `npm start` - Start production server

## 🧪 Testing

The project includes comprehensive unit tests covering all major scenarios:

- **No Availability**: Tests when no units match user criteria
- **Pets Not Allowed**: Tests pet policy restrictions
- **Successful Response**: Tests successful agent interactions
- **Unclear Message**: Tests intent detection for ambiguous inputs

Run tests with:
```bash
npm test
```

## 📊 API Endpoints

### POST `/api/reply`
Main chat endpoint that processes user messages through the agent orchestration layer.

**Request:**
```json
{
  "message": "Do you have any 2-bedroom units available?"
}
```

**Response:**
```json
{
  "success": true,
  "requestId": "uuid",
  "response": {
    "message": "Great news! We have 1 unit available...",
    "confidence": 0.9,
    "toolsUsed": ["AvailabilityAgent"],
    "metadata": {
      "action": "end",
      "reasoning": "Successfully retrieved availability information",
      "totalLatency": 12139,
      "llmModel": "gpt-4",
      "subAgentResults": [...],
      "executionPlan": {...}
    }
  }
}
```

### Example Queries

**Availability Check:**
```bash
curl -X POST http://localhost:3001/api/reply \
  -H "Content-Type: application/json" \
  -d '{"message": "Do you have any 2-bedroom units available?"}'
```

**Pet Policy Inquiry:**
```bash
curl -X POST http://localhost:3001/api/reply \
  -H "Content-Type: application/json" \
  -d '{"message": "What is your pet policy for dogs?"}'
```

**Complex Multi-Agent Query:**
```bash
curl -X POST http://localhost:3001/api/reply \
  -H "Content-Type: application/json" \
  -d '{"message": "I need a 2-bedroom unit that allows pets. What are the prices and what amenities do you offer?"}'
```

### GET `/api/health`
Health check endpoint that returns system status and agent health.

## 🗄️ Database Schema

### Units Table
```sql
CREATE TABLE units (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL,
  type TEXT NOT NULL,
  floor INTEGER NOT NULL,
  rent REAL NOT NULL,
  available BOOLEAN NOT NULL,
  availableDate TEXT,
  petPolicy TEXT NOT NULL,
  amenities TEXT NOT NULL
);
```

### Tool Invocations Table
```sql
CREATE TABLE tool_invocations (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  input TEXT NOT NULL,
  output TEXT NOT NULL,
  latency INTEGER NOT NULL,
  timestamp TEXT NOT NULL
);
```

## 🔧 Configuration

### Environment Variables
- `PORT` - Backend server port (default: 3001)
- `NODE_ENV` - Environment mode (development/production)

### Database
The SQLite database is automatically created in the `data/` directory on first run.

## 🧠 Agentic Architecture Benefits

### Why Multi-Agent Orchestration?

This system demonstrates **true agentic AI** rather than simple function calling:

1. **Intelligent Delegation**: The Orchestrator Agent analyzes requests and decides which specialized agents to involve
2. **Dynamic Execution Planning**: Creates optimal execution sequences based on dependencies and requirements
3. **Context-Aware Responses**: Synthesizes information from multiple agents into coherent, natural responses
4. **Error Resilience**: Graceful handling of agent failures with intelligent fallbacks
5. **Scalable Architecture**: Easy to add new specialized agents without changing the core orchestration

### Agent Capabilities

| Agent | Purpose | Capabilities |
|-------|---------|--------------|
| **Orchestrator** | Request analysis & coordination | Intent detection, execution planning, response synthesis |
| **Availability** | Unit availability checks | Filter by type, budget, move-in date, suggest alternatives |
| **Pricing** | Cost calculations | Rent, deposits, specials, lease terms, total move-in costs |
| **Pet Policy** | Pet-related policies | Allowed pets, fees, restrictions, pet-friendly units |
| **Research** | Property information | Amenities, nearby services, community features |

## 🚀 Next-Phase Vision: Multi-Agent Workflow Platform

### Phase 2: Enhanced Agent Capabilities

1. **LLM Integration**
   - Replace keyword-based intent parsing with GPT-4 or Claude
   - Implement semantic understanding for complex queries
   - Add conversation memory and context awareness

2. **Advanced Planning**
   - Dynamic workflow generation based on conversation context
   - Multi-step reasoning chains for complex inquiries
   - Adaptive agent selection based on user needs

3. **Multi-Modal Support**
   - Image analysis for property photos
   - Document processing for lease agreements
   - Voice input/output capabilities

### Phase 3: Workflow Orchestration Platform

1. **Visual Workflow Builder**
   - Drag-and-drop interface for creating agent workflows
   - Conditional logic and branching based on agent outputs
   - Workflow templates for common use cases

2. **Agent Marketplace**
   - Pluggable agent architecture for third-party integrations
   - Specialized agents for different industries (real estate, insurance, etc.)
   - Agent performance metrics and A/B testing

3. **Advanced Analytics**
   - Conversation flow analysis
   - Agent performance optimization
   - User satisfaction tracking
   - Business intelligence dashboards

### Phase 4: Enterprise Features

1. **Multi-Tenant Architecture**
   - Support for multiple property management companies
   - Customizable agent behaviors per tenant
   - Role-based access control

2. **Integration Hub**
   - CRM system integrations (Salesforce, HubSpot)
   - Property management software (Yardi, RealPage)
   - Payment processing (Stripe, PayPal)
   - Communication platforms (Slack, Teams)

3. **AI Training & Optimization**
   - Continuous learning from user interactions
   - Automated agent behavior optimization
   - Custom model training for specific domains

### Phase 5: Autonomous Operations

1. **Self-Optimizing Agents**
   - Agents that learn and improve their own workflows
   - Automatic agent creation for new use cases
   - Performance-based agent evolution

2. **Predictive Analytics**
   - Anticipate user needs before they ask
   - Proactive property recommendations
   - Market trend analysis and insights

3. **Cross-Platform Deployment**
   - Mobile app with native agent capabilities
   - IoT integration for smart property management
   - AR/VR property tours with AI assistance

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the GitHub repository
- Contact the development team
- Check the documentation and examples

---

**Built with ❤️ using TypeScript, React, Express.js, and modern AI agent architecture patterns.**
