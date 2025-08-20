import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { v4 as uuidv4 } from 'uuid';
import { AgenticOrchestrator } from './agents/AgenticOrchestrator';
import { requestIdMiddleware, loggingMiddleware } from './middleware/logging';
import { LeadMessage, AgentResponse } from '../shared/types';

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize the agentic orchestrator
const orchestrator = new AgenticOrchestrator();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(requestIdMiddleware);
app.use(loggingMiddleware);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const status = {
      agents: ['AgenticOrchestrator', 'AvailabilityAgent', 'PricingAgent', 'PetPolicyAgent', 'ResearchAgent', 'TourAgent'],
      status: 'healthy',
      lastHealthCheck: new Date()
    };
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      agents: status
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Main chat endpoint
app.post('/api/reply', async (req, res) => {
  const requestId = req.headers['x-request-id'] as string || uuidv4();
  
  try {
    const { message } = req.body;
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        error: 'Invalid message format',
        message: 'Message must be a non-empty string'
      });
    }
    
    // Create lead message object
    const leadMessage: LeadMessage = {
      id: uuidv4(),
      content: message.trim(),
      timestamp: new Date()
    };
    
    console.log(`[${requestId}] Processing message: "${leadMessage.content}"`);
    
    // Process message through agent orchestrator
    const response: AgentResponse = await orchestrator.processMessage(leadMessage, requestId);
    
    console.log(`[${requestId}] Response generated with confidence: ${response.confidence}`);
    
    // Return response
    res.json({
      success: true,
      requestId,
      response,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error(`[${requestId}] API error:`, error);
    
    res.status(500).json({
      success: false,
      requestId,
      error: 'Internal server error',
      message: 'An error occurred while processing your request',
      timestamp: new Date().toISOString()
    });
  }
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: 'An unexpected error occurred',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    message: 'The requested endpoint does not exist',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Leasing Assistant Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`💬 Chat endpoint: http://localhost:${PORT}/api/reply`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

export default app;
