import { describe, expect, it } from 'vitest';
import { parseGuestLines } from './GuestsManager';

describe('parseGuestLines (bulk add)', () => {
  it('parses names, optional emails and party sizes (comma, tab or semicolon)', () => {
    const { guests, errors } = parseGuestLines('Dilani, d@x.com, 2\nKasun\n\nRavi\t\t3\nSanduni; s@x.com');
    expect(errors).toEqual([]);
    expect(guests).toEqual([
      { name: 'Dilani', email: 'd@x.com', partySize: 2 },
      { name: 'Kasun', email: null, partySize: 1 },
      { name: 'Ravi', email: null, partySize: 3 },
      { name: 'Sanduni', email: 's@x.com', partySize: 1 },
    ]);
  });

  it('reports bad lines with their line numbers', () => {
    const { errors } = parseGuestLines('Good\nBad, not-an-email\nWorse, , 99');
    expect(errors).toEqual(['Line 2: “not-an-email” isn’t a valid email', 'Line 3: party size must be 1–20']);
  });
});

describe('parseGuestCsv (import)', () => {
  it('maps columns by header name in any order', async () => {
    const { parseGuestCsv } = await import('./GuestsManager');
    const { guests, errors } = parseGuestCsv('Email,Name,Group,Party size\nd@x.com,Dilani,Family,2\n,Kasun,,');
    expect(errors).toEqual([]);
    expect(guests).toEqual([
      { name: 'Dilani', email: 'd@x.com', phone: null, groupName: 'Family', partySize: 2 },
      { name: 'Kasun', email: null, phone: null, groupName: null, partySize: 1 },
    ]);
  });
  it('falls back to the line format without a header and keeps the group column', async () => {
    const { parseGuestCsv } = await import('./GuestsManager');
    expect(parseGuestCsv('Ravi, r@x.com, 3, Friends').guests).toEqual([{ name: 'Ravi', email: 'r@x.com', partySize: 3, groupName: 'Friends' }]);
  });
});
