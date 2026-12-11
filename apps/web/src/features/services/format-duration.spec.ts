import { formatDuration } from './format-duration';

describe('formatDuration', () => {
  it('keeps minutes under one hour', () => {
    expect(formatDuration(45)).toBe('45 min');
  });

  it('writes a full hour without minutes', () => {
    expect(formatDuration(60)).toBe('1 h');
  });

  it('writes hours and the rest in minutes', () => {
    expect(formatDuration(90)).toBe('1 h 30 min');
  });

  it('counts more than one hour', () => {
    expect(formatDuration(150)).toBe('2 h 30 min');
  });
});
