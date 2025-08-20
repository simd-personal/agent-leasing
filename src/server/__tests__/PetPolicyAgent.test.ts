import { PetPolicyAgent } from '../agents/PetPolicyAgent';
import { database } from '../database/setup';

// Mock the database
jest.mock('../database/setup', () => ({
  database: {
    getUnitById: jest.fn(),
    getAvailableUnits: jest.fn(),
  }
}));

describe('PetPolicyAgent', () => {
  let agent: PetPolicyAgent;
  const mockDatabase = database as jest.Mocked<typeof database>;

  beforeEach(() => {
    agent = new PetPolicyAgent();
    jest.clearAllMocks();
  });

  describe('getPetPolicy', () => {
    it('should return pets not allowed for pet-free units', async () => {
      const mockUnit = {
        id: 'unit_1',
        number: '301',
        type: '2br' as const,
        floor: 3,
        rent: 2100,
        available: false,
        availableDate: undefined,
        petPolicy: 'not_allowed' as const,
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony']
      };

      mockDatabase.getUnitById.mockResolvedValue(mockUnit);

      const request = {
        unitId: 'unit_1',
        petType: 'dog',
        petSize: 'medium' as const
      };

      const result = await agent.getPetPolicy(request);

      expect(result.allowed).toBe(false);
      expect(result.additionalFees).toBe(0);
      expect(result.restrictions).toHaveLength(0);
      expect(result.message).toContain('pets are not allowed');
      expect(result.message).toContain('pet-free building');
      expect(result.message).toContain('find a pet-friendly unit');
    });

    it('should return pets allowed with fees for pet-friendly units', async () => {
      const mockUnit = {
        id: 'unit_2',
        number: '101',
        type: 'studio' as const,
        floor: 1,
        rent: 1200,
        available: true,
        availableDate: new Date('2024-02-01'),
        petPolicy: 'allowed' as const,
        amenities: ['Hardwood floors', 'In-unit laundry']
      };

      mockDatabase.getUnitById.mockResolvedValue(mockUnit);

      const request = {
        unitId: 'unit_2',
        petType: 'dog',
        petSize: 'large' as const
      };

      const result = await agent.getPetPolicy(request);

      expect(result.allowed).toBe(true);
      expect(result.additionalFees).toBe(450); // 300 * 1.5 for large dog
      expect(result.restrictions.length).toBeGreaterThan(0);
      expect(result.message).toContain('Pets are allowed');
      expect(result.message).toContain('pet fee of $450');
      expect(result.message).toContain('well-behaved');
    });

    it('should return pets allowed with restrictions for restricted units', async () => {
      const mockUnit = {
        id: 'unit_3',
        number: '401',
        type: '3br' as const,
        floor: 4,
        rent: 2800,
        available: true,
        availableDate: new Date('2024-03-01'),
        petPolicy: 'restricted' as const,
        amenities: ['Hardwood floors', 'Fireplace', 'Balcony']
      };

      mockDatabase.getUnitById.mockResolvedValue(mockUnit);

      const request = {
        unitId: 'unit_3',
        petType: 'cat',
        petSize: 'small' as const
      };

      const result = await agent.getPetPolicy(request);

      expect(result.allowed).toBe(true);
      expect(result.additionalFees).toBe(200); // 200 for small cat
      expect(result.restrictions.length).toBeGreaterThan(0);
      expect(result.message).toContain('allowed with restrictions');
      expect(result.message).toContain('pet interview required');
      expect(result.message).toContain('Maximum 2 pets per unit');
    });

    it('should handle different pet types and sizes correctly', async () => {
      const mockUnit = {
        id: 'unit_4',
        number: '501',
        type: '1br' as const,
        floor: 5,
        rent: 1800,
        available: true,
        availableDate: new Date('2024-02-01'),
        petPolicy: 'allowed' as const,
        amenities: ['Hardwood floors']
      };

      mockDatabase.getUnitById.mockResolvedValue(mockUnit);

      // Test cat fees
      const catRequest = {
        unitId: 'unit_4',
        petType: 'cat',
        petSize: 'medium' as const
      };

      const catResult = await agent.getPetPolicy(catRequest);
      expect(catResult.additionalFees).toBe(240); // 200 * 1.2 for medium cat

      // Test other pet fees
      const otherPetRequest = {
        unitId: 'unit_4',
        petType: 'bird',
        petSize: 'small' as const
      };

      const otherPetResult = await agent.getPetPolicy(otherPetRequest);
      expect(otherPetResult.additionalFees).toBe(250); // 250 for other pets
    });

    it('should handle database errors gracefully', async () => {
      mockDatabase.getUnitById.mockRejectedValue(new Error('Database connection failed'));

      const request = {
        unitId: 'unit_1',
        petType: 'dog',
        petSize: 'medium' as const
      };

      const result = await agent.getPetPolicy(request);

      expect(result.allowed).toBe(false);
      expect(result.message).toContain('encountered an error');
      expect(result.message).toContain('contact our leasing office');
    });

    it('should handle unit not found', async () => {
      mockDatabase.getUnitById.mockResolvedValue(null);

      const request = {
        unitId: 'nonexistent_unit',
        petType: 'dog',
        petSize: 'medium' as const
      };

      await expect(agent.getPetPolicy(request)).rejects.toThrow('Unit not found');
    });
  });

  describe('findPetFriendlyUnits', () => {
    it('should return pet-friendly units when available', async () => {
      const mockUnits = [
        {
          id: 'unit_1',
          number: '101',
          type: 'studio' as const,
          floor: 1,
          rent: 1200,
          available: true,
          availableDate: new Date('2024-02-01'),
          petPolicy: 'allowed' as const,
          amenities: ['Hardwood floors']
        },
        {
          id: 'unit_2',
          number: '201',
          type: '1br' as const,
          floor: 2,
          rent: 1500,
          available: true,
          availableDate: new Date('2024-02-15'),
          petPolicy: 'restricted' as const,
          amenities: ['Hardwood floors', 'Balcony']
        }
      ];

      mockDatabase.getAvailableUnits.mockResolvedValue(mockUnits);

      const result = await agent.findPetFriendlyUnits('dog', 'medium');

      expect(result.units).toHaveLength(2);
      expect(result.message).toContain('2 pet-friendly units');
      expect(result.message).toContain('studio, 1br');
      expect(result.message).toContain('$1200 to $1500');
      expect(result.message).toContain('Pet fees range from $300 to $360');
    });

    it('should return empty result when no pet-friendly units available', async () => {
      mockDatabase.getAvailableUnits.mockResolvedValue([]);

      const result = await agent.findPetFriendlyUnits('cat', 'small');

      expect(result.units).toHaveLength(0);
      expect(result.message).toContain("don't have any pet-friendly units");
    });
  });
});
