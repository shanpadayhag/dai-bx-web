import { createContext, use } from 'react';
import { deviceTimeZone } from '@/core/time-zone';

const CalendarZoneContext = createContext<string | null>(null);

const useCalendarZone = (): string => use(CalendarZoneContext) ?? deviceTimeZone();

export { CalendarZoneContext };
export default useCalendarZone;
