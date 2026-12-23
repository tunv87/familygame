import { describe, expect, it } from 'vitest';
import { refFromUrl } from './visits';

describe('[UX-31] ?ref= source label', () => {
  it('accepts a short lowercase slug, also inside the hash, and lowercases capitals', () => {
    expect(refFromUrl('?ref=zalo')).toBe('zalo');
    expect(refFromUrl('?lang=vi&ref=Fb-Group-1')).toBe('fb-group-1');
    expect(refFromUrl('', '#/caro?ref=threads')).toBe('threads');
  });
  it('ignores anything that is not a short slug', () => {
    expect(refFromUrl('')).toBeNull();
    expect(refFromUrl('?ref=')).toBeNull();
    expect(refFromUrl('?ref=a_b')).toBeNull();
    expect(refFromUrl('?ref=hello%20world')).toBeNull();
    expect(refFromUrl('?ref=' + 'a'.repeat(25))).toBeNull();
    expect(refFromUrl('?ref=<script>')).toBeNull();
  });
});
