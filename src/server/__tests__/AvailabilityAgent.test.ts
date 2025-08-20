import { AvailabilityAgent } from '../agents/AvailabilityAgent';
import { database } from '../database/setup';

// Mock the database
jest.mock('../database/setup', () => ({
  database: {
    getAvailableUnits: jest.fn(),
    getUnitById: jest.fn(),
  }
}));

describe('AvailabilityAgent', () => {
  let agent: AvailabilityAgent;
  const mockDatabase = database as jest.Mocked<typeof database>;

  beforeEach(() => {
    agent = new AvailabilityAgent();
    jest.clearAllMocks();
  });

  describe('checkAvailability', () => {
    it('should return no availability when no units match criteria', async () => {
      // Mock database to return no units
      mockDatabase.getAvailableUnits.mockResolvedValue([]);

      const request = {
        unitType: '2br',
        budget: 1500,
        moveInDate: new Date('2024-03-01')
      };

      const result = await agent.checkAvailability(request);

      expect(result.available).toBe(false);
      expect(result.units).toHaveLength(0);
      expect(result.message).toContain("don't have any units available");
      expect(result.message).toContain("2br");
      expect(result.message).toContain("$1500");
    });

    it('should return available units when criteria match', async () => {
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
          amenities: ['Hardwood floors', 'In-unit laundry']
        }
      ];

      mockDatabase.getAvailableUnits.mockResolvedValue(mockUnits);

      const request = {
        unitType: 'studio',
        budget: 1500
      };

      const result = await agent.checkAvailability(request);

      expect(result.available).toBe(true);
      expect(result.units).toHaveLength(1);
      expect(result.message).toContain('Great news!');
      expect(result.message).toContain('1 unit');
      expect(result.message).toContain('studio');
      expect(result.message).toContain('$1200');
    });

    it('should filter by unit type when specified', async () => {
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
          petPolicy: 'allowed' as const,
          amenities: ['Hardwood floors', 'Balcony']
        }
      ];

      mockDatabase.getAvailableUnits.mockResolvedValue(mockUnits);

      const request = {
        unitType: 'studio'
      };

      const result = await agent.checkAvailability(request);

      expect(result.available).toBe(true);
      expect(result.units).toHaveLength(1);
      expect(result.units[0].type).toBe('studio');
    });

    it('should filter by budget when specified', async () => {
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
          petPolicy: 'allowed' as const,
          amenities: ['Hardwood floors', 'Balcony']
        }
      ];

      mockDatabase.getAvailableUnits.mockResolvedValue(mockUnits);

      const request = {
        budget: 1300
      };

      const result = await agent.checkAvailability(request);

      expect(result.available).toBe(true);
      expect(result.units).toHaveLength(1);
      expect(result.units[0].rent).toBe(1200);
    });

    it('should handle database errors gracefully', async () => {
      mockDatabase.getAvailableUnits.mockRejectedValue(new Error('Database connection failed'));

      const request = {
        unitType: 'studio'
      };

      const result = await agent.checkAvailability(request);

      expect(result.available).toBe(false);
      expect(result.units).toHaveLength(0);
      expect(result.message).toContain('encountered an error');
      expect(result.message).toContain('contact our leasing office');
    });
  });

  describe('getUnitDetails', () => {
    it('should return unit details when unit exists', async () => {
      const mockUnit = {
        id: 'unit_1',
        number: '101',
        type: 'studio' as const,
        floor: 1,
        rent: 1200,
        available: true,
        availableDate: new Date('2024-02-01'),
        petPolicy: 'allowed' as const,
        amenities: ['Hardwood floors']
      };

      mockDatabase.getUnitById.mockResolvedValue(mockUnit);

      const result = await agent.getUnitDetails('unit_1');

      expect(result).toEqual(mockUnit);
    });

    it('should return null when unit does not exist', async () => {
      mockDatabase.getUnitById.mockResolvedValue(null);

      const result = await agent.getUnitDetails('nonexistent_unit');

      expect(result).toBeNull();
    });
  });
});
