import { database } from '../database/setup';
import { TourSlot } from '../../shared/types';

export class TourAgent {
  public async getAvailableTours(unitId?: string): Promise<TourSlot[]> {
    try {
      const tours = await database.getAvailableTourSlots(unitId);
      return tours;
    } catch (error) {
      console.error('Error getting available tours:', error);
      return [];
    }
  }

  public async getToursForUnit(unitId: string): Promise<TourSlot[]> {
    try {
      const tours = await database.getTourSlots(unitId);
      return tours;
    } catch (error) {
      console.error('Error getting tours for unit:', error);
      return [];
    }
  }

  public async bookTour(slotId: string, customerEmail: string): Promise<{ success: boolean; message: string }> {
    try {
      const success = await database.bookTourSlot(slotId, customerEmail);
      if (success) {
        return {
          success: true,
          message: `Tour booked successfully! You will receive a confirmation email at ${customerEmail}`
        };
      } else {
        return {
          success: false,
          message: 'Sorry, that tour slot is no longer available. Please select another time.'
        };
      }
    } catch (error) {
      console.error('Error booking tour:', error);
      return {
        success: false,
        message: 'Sorry, there was an error booking your tour. Please try again.'
      };
    }
  }

  public async getTourSchedule(): Promise<{ [unitId: string]: TourSlot[] }> {
    try {
      const allTours = await database.getTourSlots();
      const schedule: { [unitId: string]: TourSlot[] } = {};
      
      allTours.forEach(tour => {
        if (!schedule[tour.unitId]) {
          schedule[tour.unitId] = [];
        }
        schedule[tour.unitId].push(tour);
      });

      return schedule;
    } catch (error) {
      console.error('Error getting tour schedule:', error);
      return {};
    }
  }

  public formatTourSlots(tours: TourSlot[]): string {
    if (tours.length === 0) {
      return 'No tour slots available at this time.';
    }

    const groupedByDate: { [date: string]: TourSlot[] } = {};
    tours.forEach(tour => {
      if (!groupedByDate[tour.date]) {
        groupedByDate[tour.date] = [];
      }
      groupedByDate[tour.date].push(tour);
    });

    let result = 'Available tour times:\n';
    Object.keys(groupedByDate).sort().forEach(date => {
      const dateTours = groupedByDate[date];
      const dateObj = new Date(date);
      const formattedDate = dateObj.toLocaleDateString('en-US', { 
        weekday: 'long', 
        month: 'long', 
        day: 'numeric' 
      });
      
      result += `\n${formattedDate}:\n`;
      dateTours.forEach(tour => {
        const status = tour.available ? 'Available' : 'Booked';
        result += `  • ${tour.time} (${tour.duration} min) - ${status}\n`;
      });
    });

    return result;
  }
}
