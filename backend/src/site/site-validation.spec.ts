import { BadRequestException } from '@nestjs/common';
import { FieldDef, mergeTheme, missingRequired, resolveInvitationSettings, validateCustomerTheme, validateFieldValue, validateThemePatch } from './site-validation';
import { visibleSections } from './site-render';
import { DEFAULT_THEME } from './site.constants';

const field = (type: string, extra: Partial<FieldDef> = {}): FieldDef => ({
  key: 'k', label: 'Field', type, isRequired: false, isEditable: true, isVisible: true, defaultValue: null, validation: {}, options: [], ...extra,
});
const ctx = { isAllowedImage: (u: string) => u.startsWith('/uploads/events/') };
const bad = (fn: () => unknown) => expect(fn).toThrow(BadRequestException);

describe('validateFieldValue', () => {
  it('trims text and enforces length limits (core keys capped by the event column)', () => {
    expect(validateFieldValue(field('TEXT'), '  Ayesha  ', ctx)).toBe('Ayesha');
    bad(() => validateFieldValue(field('TEXT', { validation: { maxLength: 3 } }), 'Ayesha', ctx));
    bad(() => validateFieldValue(field('TEXT', { key: 'venue' }), 'x'.repeat(201), ctx));
  });

  it('empty values clear the field', () => {
    expect(validateFieldValue(field('TEXT'), '   ', ctx)).toBeNull();
    expect(validateFieldValue(field('GALLERY'), [], ctx)).toBeNull();
  });

  it('only accepts https links (no javascript: or http:)', () => {
    expect(validateFieldValue(field('URL'), 'https://maps.app.goo.gl/x', ctx)).toBe('https://maps.app.goo.gl/x');
    bad(() => validateFieldValue(field('URL'), 'javascript:alert(1)', ctx));
    bad(() => validateFieldValue(field('URL'), 'http://example.com', ctx));
  });

  it('validates dates, times, numbers, selects and colours', () => {
    expect(validateFieldValue(field('DATETIME'), '2027-03-20T10:00:00Z', ctx)).toBe('2027-03-20T10:00:00.000Z');
    bad(() => validateFieldValue(field('DATETIME'), 'tomorrow', ctx));
    expect(validateFieldValue(field('TIME'), '16:30', ctx)).toBe('16:30');
    bad(() => validateFieldValue(field('TIME'), '25:00', ctx));
    expect(validateFieldValue(field('NUMBER', { validation: { min: 1, max: 99 } }), '25', ctx)).toBe(25);
    bad(() => validateFieldValue(field('NUMBER', { validation: { max: 99 } }), 120, ctx));
    expect(validateFieldValue(field('SELECT', { options: ['Formal', 'Casual'] }), 'Formal', ctx)).toBe('Formal');
    bad(() => validateFieldValue(field('SELECT', { options: ['Formal'] }), 'Pyjamas', ctx));
    expect(validateFieldValue(field('COLOR'), '#b8894d', ctx)).toBe('#B8894D');
  });

  it('images must be allowed by the context (e.g. the customer’s own uploads)', () => {
    expect(validateFieldValue(field('IMAGE'), '/uploads/events/a.png', ctx)).toBe('/uploads/events/a.png');
    bad(() => validateFieldValue(field('IMAGE'), 'https://evil.example/x.png', ctx));
    bad(() => validateFieldValue(field('GALLERY'), ['/uploads/events/a.png', '/uploads/events/../../x'.replace('events', 'other')], ctx));
  });

  it('list items are shape-checked', () => {
    expect(validateFieldValue(field('LIST'), [{ time: '4 PM', title: ' Ceremony ' }], ctx)).toEqual([{ time: '4 PM', title: 'Ceremony' }]);
    expect(validateFieldValue(field('LIST'), [{ title: 'Northstar', subtitle: 'Platinum', url: 'https://example.com', endTime: '10:30 AM' }], ctx)).toEqual([{ title: 'Northstar', subtitle: 'Platinum', url: 'https://example.com/', endTime: '10:30 AM' }]);
    bad(() => validateFieldValue(field('LIST'), [{ title: 'Northstar', url: 'http://example.com' }], ctx));
    bad(() => validateFieldValue(field('LIST'), [{ script: '<x>' }], ctx));
    bad(() => validateFieldValue(field('LIST'), [{ time: '4 PM' }], ctx));
  });
});

describe('theme rules', () => {
  it('rejects unknown keys and invalid values', () => {
    bad(() => validateThemePatch({ decoration: 'lasers' }));
    bad(() => validateThemePatch({ hacker: true }));
    expect(validateThemePatch({ primary: '#aabbcc' })).toEqual({ primary: '#AABBCC' });
  });

  it('customers may change only what the template allows', () => {
    expect(validateCustomerTheme({ primary: '#112233' }, { colors: true, fonts: false, sections: true })).toEqual({ primary: '#112233' });
    bad(() => validateCustomerTheme({ headingFont: 'Inter' }, { colors: true, fonts: false, sections: true }));
    bad(() => validateCustomerTheme({ heroLayout: 'split' }, { colors: true, fonts: true, sections: true }));
  });

  it('merges template theme with overrides, ignoring invalid stored values', () => {
    const t = mergeTheme({ primary: '#111111', decoration: 'florals' }, { primary: '#222222', decoration: 'bogus' });
    expect(t).toMatchObject({ primary: '#222222', decoration: 'florals', headingFont: DEFAULT_THEME.headingFont });
  });
});

describe('sections and settings', () => {
  const s = (id: string, extra: object = {}) => ({ id, templateId: 't', type: 'STORY', title: null, subtitle: null, body: null, isEnabled: true, customerCanHide: true, sortOrder: 0, config: {}, style: {}, createdAt: new Date(), updatedAt: new Date(), ...extra });

  it('customers can only hide sections the template marks hideable', () => {
    const list = visibleSections([s('a'), s('b', { customerCanHide: false, sortOrder: 1 }), s('c', { isEnabled: false })], { a: { hidden: true }, b: { hidden: true } });
    expect(list.map((x) => x.id)).toEqual(['b']);
  });

  it('invitation RSVP settings fall back to the template defaults', () => {
    expect(resolveInvitationSettings({ rsvp: { maxPartySize: 2, allowOpenRsvp: false } }, { allowOpenRsvp: true })).toMatchObject({ maxPartySize: 2, allowOpenRsvp: true, allowUpdates: true });
  });

  it('reports missing required visible fields', () => {
    const fields = [field('TEXT', { key: 'brideName', isRequired: true }), field('TEXT', { key: 'secret', isRequired: true, isVisible: false })];
    expect(missingRequired(fields, {}).map((f) => f.key)).toEqual(['brideName']);
  });
});
