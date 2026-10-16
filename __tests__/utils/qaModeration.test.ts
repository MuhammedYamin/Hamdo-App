import { validateQuestionBody } from '../../src/utils/qaModeration';

describe('validateQuestionBody', () => {
  it('passes a normal English question', () => {
    expect(
      validateQuestionBody('Is it permissible to pray while seated?'),
    ).toEqual({ ok: true });
  });

  it('passes a normal Malayalam question', () => {
    expect(validateQuestionBody('നമസ്കാരം എപ്പോൾ നിർബന്ധമാണ്?')).toEqual({
      ok: true,
    });
  });

  it('passes a normal Arabic question', () => {
    expect(validateQuestionBody('ما حكم الصلاة جالساً؟')).toEqual({ ok: true });
  });

  it('rejects all-digits', () => {
    const r = validateQuestionBody('738892992 78239 47298374');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue).toBe('ALL_DIGITS');
  });

  it('rejects low character variety', () => {
    const r = validateQuestionBody('aaaaaaaaaaaaaaaaaaaaaaaaaaa');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue).toBe('LOW_VARIETY');
  });

  it('rejects digit-heavy strings', () => {
    const r = validateQuestionBody('12345678901234 abc defg 56789');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue).toBe('DIGIT_HEAVY');
  });

  it('rejects long consonant runs', () => {
    const r = validateQuestionBody('sdfghjkl qwrtpsdfg kjhgfds');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue).toBe('CONSONANT_RUN');
  });

  it('rejects punctuation-heavy strings', () => {
    const r = validateQuestionBody('!!!!!!!!!!!!!!!!!!!!!????');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue).toBe('PUNCTUATION_HEAVY');
  });

  it('rejects a repeated token', () => {
    const r = validateQuestionBody(
      'spam spam spam spam spam spam spam spam',
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issue).toBe('REPEATED_TOKEN');
  });

  it('does not reject short strings — length is a separate check', () => {
    expect(validateQuestionBody('ab')).toEqual({ ok: true });
  });
});
