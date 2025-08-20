import sqlite3 from 'sqlite3';
import { Unit } from '../../shared/types';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data/leasing.db');

export class Database {
  private db: sqlite3.Database;

  constructor() {
    this.db = new sqlite3.Database(dbPath);
    this.init();
  }

  private init(): void {
    this.db.serialize(() => {
      // Create units table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS units (
          id TEXT PRIMARY KEY,
          number TEXT NOT NULL,
          type TEXT NOT NULL,
          floor INTEGER NOT NULL,
          rent REAL NOT NULL,
          available BOOLEAN NOT NULL,
          availableDate TEXT,
          petPolicy TEXT NOT NULL,
          amenities TEXT NOT NULL,
          squareFootage INTEGER,
          parkingSpaces INTEGER DEFAULT 0,
          description TEXT
        )
      `);

      // Create tour_slots table
      this.db.run(`
        CREATE TABLE IF NOT EXISTS tour_slots (
          id TEXT PRIMARY KEY,
          unit_id TEXT NOT NULL,
          date TEXT NOT NULL,
          time TEXT NOT NULL,
          duration INTEGER DEFAULT 30,
          available BOOLEAN DEFAULT 1,
          booked_by TEXT,
          notes TEXT,
          FOREIGN KEY (unit_id) REFERENCES units (id)
        )
      `);

      // Create tool_invocations table for logging
      this.db.run(`
        CREATE TABLE IF NOT EXISTS tool_invocations (
          id TEXT PRIMARY KEY,
          request_id TEXT NOT NULL,
          tool_name TEXT NOT NULL,
          input TEXT NOT NULL,
          output TEXT NOT NULL,
          latency INTEGER NOT NULL,
          timestamp TEXT NOT NULL
        )
      `);

      // Insert mock data
      this.insertMockData();
    });
  }

  private insertMockData(): void {
    const mockUnits: Omit<Unit, 'id'>[] = [
      {
        number: '101',
        type: 'studio',
        floor: 1,
        rent: 1200,
        available: true,
        availableDate: new Date('2024-02-01'),
        petPolicy: 'allowed',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony', 'Dishwasher', 'Central AC'],
        squareFootage: 550,
        parkingSpaces: 1,
        description: 'Cozy studio with city views, perfect for young professionals'
      },
      {
        number: '201',
        type: '1br',
        floor: 2,
        rent: 1500,
        available: true,
        availableDate: new Date('2024-02-15'),
        petPolicy: 'allowed',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony', 'Walk-in closet', 'Dishwasher', 'Central AC'],
        squareFootage: 750,
        parkingSpaces: 1,
        description: 'Spacious 1-bedroom with large balcony and mountain views'
      },
      {
        number: '301',
        type: '2br',
        floor: 3,
        rent: 2100,
        available: true,
        availableDate: new Date('2024-03-01'),
        petPolicy: 'restricted',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony', 'Walk-in closet', 'Dishwasher', 'Central AC', 'Fireplace'],
        squareFootage: 1100,
        parkingSpaces: 2,
        description: 'Premium 2-bedroom corner unit with fireplace and panoramic views'
      },
      {
        number: '401',
        type: '3br',
        floor: 4,
        rent: 2800,
        available: true,
        availableDate: new Date('2024-03-01'),
        petPolicy: 'restricted',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony', 'Walk-in closet', 'Dishwasher', 'Central AC', 'Fireplace', 'Den'],
        squareFootage: 1400,
        parkingSpaces: 2,
        description: 'Luxury 3-bedroom penthouse with den, fireplace, and city skyline views'
      },
      {
        number: '102',
        type: 'studio',
        floor: 1,
        rent: 1250,
        available: false,
        availableDate: new Date('2024-04-01'),
        petPolicy: 'not_allowed',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Dishwasher'],
        squareFootage: 500,
        parkingSpaces: 0,
        description: 'Compact studio with garden access, available April 1st'
      }
    ];

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO units (id, number, type, floor, rent, available, availableDate, petPolicy, amenities, squareFootage, parkingSpaces, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    mockUnits.forEach((unit, index) => {
      const id = `unit_${index + 1}`;
      stmt.run(
        id,
        unit.number,
        unit.type,
        unit.floor,
        unit.rent,
        unit.available ? 1 : 0,
        unit.availableDate?.toISOString() || null,
        unit.petPolicy,
        JSON.stringify(unit.amenities),
        unit.squareFootage || null,
        unit.parkingSpaces || 0,
        unit.description || null
      );
    });

    stmt.finalize();

    // Insert tour slots
    this.insertTourSlots();
  }

  private insertTourSlots(): void {
    const tourSlots = [
      // Unit 101 tours
      { unitId: 'unit_1', date: '2024-02-15', time: '10:00', duration: 30, available: true },
      { unitId: 'unit_1', date: '2024-02-15', time: '14:00', duration: 30, available: true },
      { unitId: 'unit_1', date: '2024-02-16', time: '11:00', duration: 30, available: true },
      { unitId: 'unit_1', date: '2024-02-16', time: '15:00', duration: 30, available: false, bookedBy: 'john.doe@email.com' },
      
      // Unit 201 tours
      { unitId: 'unit_2', date: '2024-02-15', time: '12:00', duration: 30, available: true },
      { unitId: 'unit_2', date: '2024-02-15', time: '16:00', duration: 30, available: true },
      { unitId: 'unit_2', date: '2024-02-17', time: '10:00', duration: 30, available: true },
      { unitId: 'unit_2', date: '2024-02-17', time: '13:00', duration: 30, available: false, bookedBy: 'jane.smith@email.com' },
      
      // Unit 301 tours
      { unitId: 'unit_3', date: '2024-02-18', time: '10:00', duration: 45, available: true },
      { unitId: 'unit_3', date: '2024-02-18', time: '14:00', duration: 45, available: true },
      { unitId: 'unit_3', date: '2024-02-19', time: '11:00', duration: 45, available: true },
      
      // Unit 401 tours
      { unitId: 'unit_4', date: '2024-02-20', time: '10:00', duration: 60, available: true },
      { unitId: 'unit_4', date: '2024-02-20', time: '15:00', duration: 60, available: true },
      { unitId: 'unit_4', date: '2024-02-21', time: '12:00', duration: 60, available: true }
    ];

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO tour_slots (id, unit_id, date, time, duration, available, booked_by, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    tourSlots.forEach((slot, index) => {
      const id = `tour_${index + 1}`;
      stmt.run(
        id,
        slot.unitId,
        slot.date,
        slot.time,
        slot.duration,
        slot.available ? 1 : 0,
        slot.bookedBy || null,
        slot.available ? 'Available for viewing' : 'Booked'
      );
    });

    stmt.finalize();
  }

  public async getUnits(): Promise<Unit[]> {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM units', (err, rows) => {
        if (err) {
          reject(err);
          return;
        }

        const units: Unit[] = rows.map(row => ({
          id: row.id,
          number: row.number,
          type: row.type as Unit['type'],
          floor: row.floor,
          rent: row.rent,
          available: Boolean(row.available),
          availableDate: row.availableDate ? new Date(row.availableDate) : undefined,
          petPolicy: row.petPolicy as Unit['petPolicy'],
          amenities: JSON.parse(row.amenities),
          squareFootage: row.squareFootage,
          parkingSpaces: row.parkingSpaces,
          description: row.description
        }));

        resolve(units);
      });
    });
  }

  public async getAvailableUnits(): Promise<Unit[]> {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM units WHERE available = 1', (err, rows) => {
        if (err) {
          reject(err);
          return;
        }

        const units: Unit[] = rows.map(row => ({
          id: row.id,
          number: row.number,
          type: row.type as Unit['type'],
          floor: row.floor,
          rent: row.rent,
          available: Boolean(row.available),
          availableDate: row.availableDate ? new Date(row.availableDate) : undefined,
          petPolicy: row.petPolicy as Unit['petPolicy'],
          amenities: JSON.parse(row.amenities),
          squareFootage: row.squareFootage,
          parkingSpaces: row.parkingSpaces,
          description: row.description
        }));

        resolve(units);
      });
    });
  }

  public async getUnitById(id: string): Promise<Unit | null> {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM units WHERE id = ?', [id], (err, row) => {
        if (err) {
          reject(err);
          return;
        }

        if (!row) {
          resolve(null);
          return;
        }

        const unit: Unit = {
          id: row.id,
          number: row.number,
          type: row.type as Unit['type'],
          floor: row.floor,
          rent: row.rent,
          available: Boolean(row.available),
          availableDate: row.availableDate ? new Date(row.availableDate) : undefined,
          petPolicy: row.petPolicy as Unit['petPolicy'],
          amenities: JSON.parse(row.amenities),
          squareFootage: row.squareFootage,
          parkingSpaces: row.parkingSpaces,
          description: row.description
        };

        resolve(unit);
      });
    });
  }

  public async logToolInvocation(invocation: {
    requestId: string;
    toolName: string;
    input: any;
    output: any;
    latency: number;
  }): Promise<void> {
    return new Promise((resolve, reject) => {
      const stmt = this.db.prepare(`
        INSERT INTO tool_invocations (id, request_id, tool_name, input, output, latency, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        invocation.requestId,
        invocation.toolName,
        JSON.stringify(invocation.input),
        JSON.stringify(invocation.output),
        invocation.latency,
        new Date().toISOString()
      );

      stmt.finalize((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  public async getTourSlots(unitId?: string): Promise<TourSlot[]> {
    return new Promise((resolve, reject) => {
      const query = unitId 
        ? 'SELECT * FROM tour_slots WHERE unit_id = ? ORDER BY date, time'
        : 'SELECT * FROM tour_slots ORDER BY date, time';
      const params = unitId ? [unitId] : [];

      this.db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
          return;
        }

        const slots: TourSlot[] = rows.map(row => ({
          id: row.id,
          unitId: row.unit_id,
          date: row.date,
          time: row.time,
          duration: row.duration,
          available: Boolean(row.available),
          bookedBy: row.booked_by,
          notes: row.notes
        }));

        resolve(slots);
      });
    });
  }

  public async getAvailableTourSlots(unitId?: string): Promise<TourSlot[]> {
    return new Promise((resolve, reject) => {
      const query = unitId 
        ? 'SELECT * FROM tour_slots WHERE unit_id = ? AND available = 1 ORDER BY date, time'
        : 'SELECT * FROM tour_slots WHERE available = 1 ORDER BY date, time';
      const params = unitId ? [unitId] : [];

      this.db.all(query, params, (err, rows) => {
        if (err) {
          reject(err);
          return;
        }

        const slots: TourSlot[] = rows.map(row => ({
          id: row.id,
          unitId: row.unit_id,
          date: row.date,
          time: row.time,
          duration: row.duration,
          available: Boolean(row.available),
          bookedBy: row.booked_by,
          notes: row.notes
        }));

        resolve(slots);
      });
    });
  }

  public async bookTourSlot(slotId: string, bookedBy: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE tour_slots SET available = 0, booked_by = ? WHERE id = ? AND available = 1',
        [bookedBy, slotId],
        function(err) {
          if (err) {
            reject(err);
            return;
          }
          resolve(this.changes > 0);
        }
      );
    });
  }

  public close(): void {
    this.db.close();
  }
}

export const database = new Database();
