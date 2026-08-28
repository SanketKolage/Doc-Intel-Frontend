import { describe, it, expect } from 'vitest';
import { formatBytes, truncate } from '../format';

describe('formatBytes', () => {
  it('formats bytes under 1KB as B', () => {
    expect(formatBytes(500)).toBe('500 B');
  });

  it('formats KB range', () => {
    expect(formatBytes(2048)).toBe('2 KB');
  });

  it('formats MB range with one decimal', () => {
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
  });

  it('handles zero bytes', () => {
    expect(formatBytes(0)).toBe('0 B');
  });
});

describe('truncate', () => {
  it('returns text unchanged if under max length', () => {
    expect(truncate('short text', 50)).toBe('short text');
  });

  it('truncates and appends ellipsis if over max length', () => {
    const result = truncate('this is a fairly long piece of text', 10);
    expect(result.length).toBeLessThanOrEqual(10);
    expect(result.endsWith('…')).toBe(true);
  });

  it('trims whitespace before checking length', () => {
    expect(truncate('  padded  ', 20)).toBe('padded');
  });
});
