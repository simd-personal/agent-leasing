import { PricingRequest, PricingResponse, Unit } from '../../shared/types';
import { database } from '../database/setup';

export class PricingAgent {
  public async getPricing(request: PricingRequest): Promise<PricingResponse> {
    const startTime = Date.now();
    
    try {
      const unit = await database.getUnitById(request.unitId);
      
      if (!unit) {
        throw new Error('Unit not found');
      }
      
      // Calculate deposit (typically 1 month's rent)
      const deposit = unit.rent;
      
      // Calculate total first month (rent + deposit)
      const totalFirstMonth = unit.rent + deposit;
      
      // Generate lease terms based on request
      const leaseTerms = this.generateLeaseTerms(request.leaseTerm, unit.rent);
      
      const endTime = Date.now();
      const latency = endTime - startTime;
      
      console.log(`PricingAgent processed request in ${latency}ms`);
      
      return {
        monthlyRent: unit.rent,
        deposit,
        totalFirstMonth,
        leaseTerms
      };
      
    } catch (error) {
      console.error('PricingAgent error:', error);
      
      return {
        monthlyRent: 0,
        deposit: 0,
        totalFirstMonth: 0,
        leaseTerms: ["Unable to calculate pricing at this time. Please contact our leasing office."]
      };
    }
  }
  
  private generateLeaseTerms(leaseTerm: number, monthlyRent: number): string[] {
    const terms: string[] = [];
    
    // Base lease terms
    terms.push(`Lease term: ${leaseTerm} month${leaseTerm > 1 ? 's' : ''}`);
    terms.push(`Monthly rent: $${monthlyRent}`);
    terms.push(`Security deposit: $${monthlyRent} (refundable)`);
    
    // Additional terms based on lease length
    if (leaseTerm >= 12) {
      terms.push("Long-term lease discount: 5% off monthly rent");
      terms.push("Early termination fee: $500");
    } else if (leaseTerm >= 6) {
      terms.push("Medium-term lease: Standard rates apply");
      terms.push("Early termination fee: $300");
    } else {
      terms.push("Short-term lease: 10% premium on monthly rent");
      terms.push("Early termination fee: $200");
    }
    
    // Utility information
    terms.push("Utilities: Tenant responsible for electricity, gas, and internet");
    terms.push("Water and trash: Included in rent");
    
    // Payment terms
    terms.push("Rent due: 1st of each month");
    terms.push("Late fee: $50 after 5th of month");
    
    return terms;
  }
  
  public async getComparativePricing(unitType: string): Promise<{
    averageRent: number;
    priceRange: { min: number; max: number };
    units: Unit[];
  }> {
    try {
      const units = await database.getAvailableUnits();
      const typeUnits = units.filter(unit => unit.type === unitType);
      
      if (typeUnits.length === 0) {
        return {
          averageRent: 0,
          priceRange: { min: 0, max: 0 },
          units: []
        };
      }
      
      const rents = typeUnits.map(unit => unit.rent);
      const averageRent = rents.reduce((sum, rent) => sum + rent, 0) / rents.length;
      const priceRange = {
        min: Math.min(...rents),
        max: Math.max(...rents)
      };
      
      return {
        averageRent: Math.round(averageRent),
        priceRange,
        units: typeUnits
      };
      
    } catch (error) {
      console.error('PricingAgent getComparativePricing error:', error);
      return {
        averageRent: 0,
        priceRange: { min: 0, max: 0 },
        units: []
      };
    }
  }
  
  public async calculateTotalCost(unitId: string, leaseTerm: number): Promise<{
    totalRent: number;
    totalDeposit: number;
    estimatedUtilities: number;
    totalCost: number;
  }> {
    try {
      const unit = await database.getUnitById(unitId);
      
      if (!unit) {
        throw new Error('Unit not found');
      }
      
      const totalRent = unit.rent * leaseTerm;
      const totalDeposit = unit.rent;
      const estimatedUtilities = 150 * leaseTerm; // $150/month estimate
      const totalCost = totalRent + totalDeposit + estimatedUtilities;
      
      return {
        totalRent,
        totalDeposit,
        estimatedUtilities,
        totalCost
      };
      
    } catch (error) {
      console.error('PricingAgent calculateTotalCost error:', error);
      return {
        totalRent: 0,
        totalDeposit: 0,
        estimatedUtilities: 0,
        totalCost: 0
      };
    }
  }
}
