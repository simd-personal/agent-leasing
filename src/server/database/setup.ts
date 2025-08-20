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
          amenities TEXT NOT NULL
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
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony']
      },
      {
        number: '201',
        type: '1br',
        floor: 2,
        rent: 1500,
        available: true,
        availableDate: new Date('2024-02-15'),
        petPolicy: 'allowed',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony', 'Walk-in closet']
      },
      {
        number: '301',
        type: '2br',
        floor: 3,
        rent: 2100,
        available: false,
        availableDate: undefined,
        petPolicy: 'not_allowed',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony', 'Walk-in closet', 'Dishwasher']
      },
      {
        number: '401',
        type: '3br',
        floor: 4,
        rent: 2800,
        available: true,
        availableDate: new Date('2024-03-01'),
        petPolicy: 'restricted',
        amenities: ['Hardwood floors', 'In-unit laundry', 'Balcony', 'Walk-in closet', 'Dishwasher', 'Fireplace']
      },
      {
        number: '102',
        type: 'studio',
        floor: 1,
        rent: 1250,
        available: false,
        availableDate: undefined,
        petPolicy: 'not_allowed',
        amenities: ['Hardwood floors', 'In-unit laundry']
      }
    ];

    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO units (id, number, type, floor, rent, available, availableDate, petPolicy, amenities)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        JSON.stringify(unit.amenities)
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
          amenities: JSON.parse(row.amenities)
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
          amenities: JSON.parse(row.amenities)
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
          amenities: JSON.parse(row.amenities)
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

  public close(): void {
    this.db.close();
  }
}

export const database = new Database();
