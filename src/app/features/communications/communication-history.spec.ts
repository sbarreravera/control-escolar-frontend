import { describe, expect, it } from 'vitest';
import { Communication, CommunicationStatus } from './communication.models';
import { filterCommunicationHistory, HistoryFilters } from './communication-history';

const notice = (id: number, author: number, status: CommunicationStatus, date: string): Communication => ({
  id, schoolId: 4, createdById: author, createdByName: 'Nombre igual',
  type: 'GENERAL_NOTICE', category: 'GENERAL', priority: 'NORMAL', status,
  audienceType: 'ALL_SCHOOL', audienceSummary: 'Escuela', title: 'Aviso',
  message: 'Prueba', requiresAcknowledgement: false, studentCount: 1, recipientCount: 1,
  pushRecipientCount: 0, sentCount: 0, failedCount: 0, viewedCount: 0, acknowledgedCount: 0,
  scheduledAt: null, publishedAt: null, createdAt: date
});
const history = [
  notice(1, 8, 'PUBLISHED', '2026-12-10T12:00:00'),
  notice(2, 9, 'SCHEDULED', '2026-12-11T12:00:00'),
  notice(3, 8, 'CANCELLED', '2026-12-12T12:00:00')
];
const filters: HistoryFilters = { authorId: '', status: '', from: '', to: '' };

describe('communication history filters', () => {
  it('distinguishes authors with the same name by id', () => {
    expect(filterCommunicationHistory(history, { ...filters, authorId: '8' })
      .map(item => item.id)).toEqual([1, 3]);
  });
  it('combines state and inclusive creation dates', () => {
    expect(filterCommunicationHistory(history, {
      ...filters, status: 'SCHEDULED', from: '2026-12-11', to: '2026-12-11'
    }).map(item => item.id)).toEqual([2]);
    expect(filterCommunicationHistory(history, { ...filters, from: '2026-12-12' })
      .map(item => item.id)).toEqual([3]);
  });
  it('returns all loaded entries with empty filters', () => {
    expect(filterCommunicationHistory(history, filters)).toEqual(history);
  });
});
