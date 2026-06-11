import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isInitialsAllowed, normalizeInitials } from './nameBlacklist.js';

describe('nameBlacklist', () => {
  it('normalizes to 3 alphanumeric chars', () => {
    assert.equal(normalizeInitials(' ab1 '), 'AB1');
    assert.equal(normalizeInitials('a-b!c'), 'ABC');
  });

  it('rejects short or blocked names', () => {
    assert.equal(isInitialsAllowed('AB').ok, false);
    assert.equal(isInitialsAllowed('SEX').ok, false);
    assert.equal(isInitialsAllowed('EMR').ok, true);
  });
});
