import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { database } from '../database/setup';

export interface RequestWithId extends Request {
  requestId: string;
  startTime: number;
}

export const requestIdMiddleware = (req: RequestWithId, res: Response, next: NextFunction): void => {
  req.requestId = uuidv4();
  req.startTime = Date.now();
  
  // Add request ID to response headers
  res.setHeader('X-Request-ID', req.requestId);
  
  console.log(`[${req.requestId}] ${req.method} ${req.path} - Started`);
  next();
};

export const loggingMiddleware = (req: RequestWithId, res: Response, next: NextFunction): void => {
  const originalSend = res.send;
  
  res.send = function(data: any): Response {
    const endTime = Date.now();
    const duration = endTime - req.startTime;
    
    console.log(`[${req.requestId}] ${req.method} ${req.path} - Completed in ${duration}ms`);
    
    return originalSend.call(this, data);
  };
  
  next();
};

export const logToolInvocation = async (
  requestId: string,
  toolName: string,
  input: any,
  output: any,
  latency: number
): Promise<void> => {
  try {
    await database.logToolInvocation({
      requestId,
      toolName,
      input,
      output,
      latency
    });
    
    console.log(`[${requestId}] Tool ${toolName} invoked in ${latency}ms`);
  } catch (error) {
    console.error(`[${requestId}] Failed to log tool invocation:`, error);
  }
};

export const logLLMResponse = (
  requestId: string,
  model: string,
  inputTokens: number,
  outputTokens: number,
  latency: number
): void => {
  console.log(`[${requestId}] LLM ${model} - Input: ${inputTokens}, Output: ${outputTokens}, Latency: ${latency}ms`);
};
