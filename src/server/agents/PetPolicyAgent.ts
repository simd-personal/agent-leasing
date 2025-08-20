import { PetPolicyRequest, PetPolicyResponse, Unit } from '../../shared/types';
import { database } from '../database/setup';

export class PetPolicyAgent {
  public async getPetPolicy(request: PetPolicyRequest): Promise<PetPolicyResponse> {
    const startTime = Date.now();
    
    try {
      const unit = await database.getUnitById(request.unitId);
      
      if (!unit) {
        throw new Error('Unit not found');
      }
      
      let allowed = false;
      let restrictions: string[] = [];
      let additionalFees = 0;
      let message = '';
      
      switch (unit.petPolicy) {
        case 'allowed':
          allowed = true;
          additionalFees = this.calculatePetFees(request.petType, request.petSize);
          restrictions = this.getPetRestrictions(request.petType, request.petSize);
          
          message = `Great news! Pets are allowed in unit ${unit.number}. `;
          message += `There's a one-time pet fee of $${additionalFees}. `;
          
          if (restrictions.length > 0) {
            message += `Restrictions: ${restrictions.join(', ')}. `;
          }
          
          message += "Please ensure your pet is well-behaved and follows community guidelines.";
          break;
          
        case 'restricted':
          allowed = true;
          additionalFees = this.calculatePetFees(request.petType, request.petSize);
          restrictions = this.getPetRestrictions(request.petType, request.petSize);
          
          // Add building-specific restrictions
          restrictions.push('Maximum 2 pets per unit');
          restrictions.push('Breed restrictions may apply');
          restrictions.push('Pet interview required');
          
          message = `Pets are allowed in unit ${unit.number} with restrictions. `;
          message += `Pet fee: $${additionalFees}. `;
          message += `Restrictions: ${restrictions.join(', ')}. `;
          message += "Please contact our office to schedule a pet interview.";
          break;
          
        case 'not_allowed':
          allowed = false;
          message = `I'm sorry, but pets are not allowed in unit ${unit.number}. `;
          message += "This is a pet-free building. If you have a pet, I can help you find a pet-friendly unit in our other properties.";
          break;
          
        default:
          allowed = false;
          message = "I'm unable to determine the pet policy for this unit. Please contact our leasing office for clarification.";
      }
      
      const endTime = Date.now();
      const latency = endTime - startTime;
      
      console.log(`PetPolicyAgent processed request in ${latency}ms`);
      
      return {
        allowed,
        restrictions,
        additionalFees,
        message
      };
      
    } catch (error) {
      console.error('PetPolicyAgent error:', error);
      
      return {
        allowed: false,
        restrictions: ["Unable to determine pet policy at this time"],
        additionalFees: 0,
        message: "I'm sorry, but I encountered an error while checking the pet policy. Please contact our leasing office directly."
      };
    }
  }
  
  private calculatePetFees(petType: string, petSize: 'small' | 'medium' | 'large'): number {
    let baseFee = 0;
    
    // Base fee by pet type
    switch (petType.toLowerCase()) {
      case 'dog':
        baseFee = 300;
        break;
      case 'cat':
        baseFee = 200;
        break;
      default:
        baseFee = 250; // Other pets
    }
    
    // Size multiplier
    switch (petSize) {
      case 'small':
        return baseFee;
      case 'medium':
        return Math.round(baseFee * 1.2);
      case 'large':
        return Math.round(baseFee * 1.5);
      default:
        return baseFee;
    }
  }
  
  private getPetRestrictions(petType: string, petSize: 'small' | 'medium' | 'large'): string[] {
    const restrictions: string[] = [];
    
    // General pet restrictions
    restrictions.push('Pet must be at least 1 year old');
    restrictions.push('Current vaccinations required');
    restrictions.push('Spayed/neutered pets preferred');
    
    // Size-specific restrictions
    if (petSize === 'large') {
      restrictions.push('Large pets require additional screening');
      restrictions.push('Weight limit: 80 lbs maximum');
    }
    
    // Type-specific restrictions
    if (petType.toLowerCase() === 'dog') {
      restrictions.push('Dogs must be on leash in common areas');
      restrictions.push('Bark control training recommended');
    } else if (petType.toLowerCase() === 'cat') {
      restrictions.push('Cats must be indoor only');
      restrictions.push('Litter box maintenance required');
    }
    
    return restrictions;
  }
  
  public async findPetFriendlyUnits(petType: string, petSize: 'small' | 'medium' | 'large'): Promise<{
    units: Unit[];
    message: string;
  }> {
    try {
      const units = await database.getAvailableUnits();
      const petFriendlyUnits = units.filter(unit => 
        unit.petPolicy === 'allowed' || unit.petPolicy === 'restricted'
      );
      
      if (petFriendlyUnits.length === 0) {
        return {
          units: [],
          message: "I'm sorry, but we don't have any pet-friendly units available at the moment. Please check back later or contact our office for updates."
        };
      }
      
      const unitTypes = [...new Set(petFriendlyUnits.map(u => u.type))];
      const priceRange = {
        min: Math.min(...petFriendlyUnits.map(u => u.rent)),
        max: Math.max(...petFriendlyUnits.map(u => u.rent))
      };
      
      let message = `Great! We have ${petFriendlyUnits.length} pet-friendly unit${petFriendlyUnits.length > 1 ? 's' : ''} available. `;
      message += `Types: ${unitTypes.join(', ')}. `;
      message += `Rent ranges from $${priceRange.min} to $${priceRange.max} per month. `;
      message += `Pet fees range from $${this.calculatePetFees(petType, 'small')} to $${this.calculatePetFees(petType, petSize)}.`;
      
      return {
        units: petFriendlyUnits,
        message
      };
      
    } catch (error) {
      console.error('PetPolicyAgent findPetFriendlyUnits error:', error);
      return {
        units: [],
        message: "I'm sorry, but I encountered an error while searching for pet-friendly units. Please try again or contact our office directly."
      };
    }
  }
}
