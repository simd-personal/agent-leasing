export interface LeadMessage {
  id: string;
  content: string;
  timestamp: Date;
  sentiment?: 'positive' | 'negative' | 'neutral';
}

export interface Unit {
  id: string;
  number: string;
  type: 'studio' | '1br' | '2br' | '3br';
  floor: number;
  rent: number;
  available: boolean;
  availableDate?: Date;
  petPolicy: 'allowed' | 'not_allowed' | 'restricted';
  amenities: string[];
  squareFootage?: number;
  parkingSpaces?: number;
  description?: string;
}

export interface TourSlot {
  id: string;
  unitId: string;
  date: string;
  time: string;
  duration: number;
  available: boolean;
  bookedBy?: string;
  notes?: string;
}

export interface AvailabilityRequest {
  unitType?: string;
  moveInDate?: Date;
  budget?: number;
}

export interface AvailabilityResponse {
  available: boolean;
  units: Unit[];
  message: string;
}

export interface PricingRequest {
  unitId: string;
  leaseTerm: number; // months
  moveInDate: Date;
}

export interface PricingResponse {
  monthlyRent: number;
  deposit: number;
  totalFirstMonth: number;
  leaseTerms: string[];
}

export interface PetPolicyRequest {
  unitId: string;
  petType: string;
  petSize: 'small' | 'medium' | 'large';
}

export interface PetPolicyResponse {
  allowed: boolean;
  restrictions: string[];
  additionalFees: number;
  message: string;
}

export interface IntentAnalysis {
  intent: 'availability' | 'pricing' | 'pet_policy' | 'general' | 'unclear';
  confidence: number;
  entities: Record<string, any>;
  sentiment: 'positive' | 'negative' | 'neutral';
}

export interface AgentResponse {
  message: string;
  confidence: number;
  toolsUsed: string[];
  metadata: Record<string, any>;
}

export interface LogEntry {
  requestId: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error';
  message: string;
  metadata: Record<string, any>;
}

export interface ToolInvocation {
  requestId: string;
  toolName: string;
  input: any;
  output: any;
  latency: number;
  timestamp: Date;
}
