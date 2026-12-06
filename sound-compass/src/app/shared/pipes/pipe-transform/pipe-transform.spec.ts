import { DecodeHtmlPipe } from './pipe-transform';

describe('DecodeHtmlPipe', () => {
  const pipe = new DecodeHtmlPipe();

  it('should create', () => {
    expect(pipe).toBeTruthy();
  });

  it('should decode HTML entities', () => {
    expect(pipe.transform('Rock &amp; Roll &quot;live&quot;')).toBe('Rock & Roll "live"');
  });

  it('should return an empty string for null, undefined or empty values', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
    expect(pipe.transform('')).toBe('');
  });
});
