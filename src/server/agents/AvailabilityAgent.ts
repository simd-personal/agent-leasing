import { AvailabilityRequest, AvailabilityResponse, Unit } from '../../shared/types';
import { database } from '../database/setup';

export class AvailabilityAgent {
  public async checkAvailability(request: AvailabilityRequest): Promise<AvailabilityResponse> {
    const startTime = Date.now();
    
    try {
      let units = await database.getAvailableUnits();
      
      // Filter by unit type if specified
      if (request.unitType) {
        units = units.filter(unit => unit.type === request.unitType);
      }
      
      // Filter by budget if specified
      if (request.budget) {
        units = units.filter(unit => unit.rent <= request.budget);
      }
      
      // Filter by move-in date if specified
      if (request.moveInDate) {
        units = units.filter(unit => 
          unit.availableDate && unit.availableDate <= request.moveInDate
        );
      }
      
      const available = units.length > 0;
      
      let message: string;
      if (available) {
        const unitTypes = [...new Set(units.map(u => u.type))];
        const priceRange = {
          min: Math.min(...units.map(u => u.rent)),
          max: Math.max(...units.map(u => u.rent))
        };
        
        message = `Great news! We have ${units.length} unit${units.length > 1 ? 's' : ''} available. `;
        message += `Available types: ${unitTypes.join(', ')}. `;
        message += `Rent ranges from $${priceRange.min} to $${priceRange.max} per month. `;
        
        if (units.length <= 3) {
          message += `Units: ${units.map(u => `${u.number} (${u.type}, $${u.rent})`).join(', ')}.`;
        }
      } else {
        message = "I'm sorry, but we don't have any units available that match your criteria. ";
        
        if (request.unitType) {
          message += `We don't have any ${request.unitType} units available right now. `;
        }
        
        if (request.budget) {
          message += `We don't have any units within your budget of $${request.budget}. `;
        }
        
        message += "Would you like me to check for different unit types or suggest alternative move-in dates?";
      }
      
      const endTime = Date.now();
      const latency = endTime - startTime;
      
      console.log(`AvailabilityAgent processed request in ${latency}ms`);
      
      return {
        available,
        units,
        message
      };
      
    } catch (error) {
      console.error('AvailabilityAgent error:', error);
      
      return {
        available: false,
        units: [],
        message: "I'm sorry, but I encountered an error while checking availability. Please try again or contact our leasing office directly."
      };
    }
  }
  
  public async getUnitDetails(unitId: string): Promise<Unit | null> {
    try {
      return await database.getUnitById(unitId);
    } catch (error) {
      console.error('AvailabilityAgent getUnitDetails error:', error);
      return null;
    }
  }
  
  public async getSimilarUnits(unitType: string, maxRent: number): Promise<Unit[]> {
    try {
      const units = await database.getAvailableUnits();
      return units.filter(unit => 
        unit.type === unitType && unit.rent <= maxRent
      );
    } catch (error) {
      console.error('AvailabilityAgent getSimilarUnits error:', error);
      return [];
    }
  }
}
