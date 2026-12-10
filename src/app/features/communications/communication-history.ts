import { Communication } from './communication.models';

export interface HistoryFilters {
  authorId: string;
  status: string;
  from: string;
  to: string;
}

export function filterCommunicationHistory(
  history: Communication[], filters: HistoryFilters
): Communication[] {
  return history.filter(item => {
    if (filters.authorId && String(item.createdById) !== filters.authorId) return false;
    if (filters.status && item.status !== filters.status) return false;
    const date = new Date(item.createdAt);
    const day = Number.isNaN(date.getTime()) ? '' :
      [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')].join('-');
    return (!filters.from || (day !== '' && day >= filters.from)) &&
      (!filters.to || (day !== '' && day <= filters.to));
  });
}
