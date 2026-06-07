/**
 * Tests for mockData.js
 */
import { describe, it, expect } from 'vitest';
import {
  MOCK_ASSETS,
  MOCK_RISKS,
  MOCK_LIBRARY,
  MOCK_CONTROLS,
  MOCK_TREATMENTS,
} from '../data/mockData';

describe('MOCK_ASSETS', () => {
  it('is an array', () => {
    expect(Array.isArray(MOCK_ASSETS)).toBe(true);
  });
  it('has at least one asset', () => {
    expect(MOCK_ASSETS.length).toBeGreaterThan(0);
  });
  it('each asset has an id', () => {
    MOCK_ASSETS.forEach((asset) => expect(asset.id).toBeDefined());
  });
  it('each asset has a name', () => {
    MOCK_ASSETS.forEach((asset) => expect(asset.name).toBeDefined());
  });
});

describe('MOCK_RISKS', () => {
  it('is an array', () => {
    expect(Array.isArray(MOCK_RISKS)).toBe(true);
  });
  it('has at least one risk', () => {
    expect(MOCK_RISKS.length).toBeGreaterThan(0);
  });
  it('each risk has an id', () => {
    MOCK_RISKS.forEach((risk) => expect(risk.id).toBeDefined());
  });
});

describe('MOCK_LIBRARY', () => {
  it('is an array', () => {
    expect(Array.isArray(MOCK_LIBRARY)).toBe(true);
  });
});

describe('MOCK_CONTROLS', () => {
  it('is an array', () => {
    expect(Array.isArray(MOCK_CONTROLS)).toBe(true);
  });
});

describe('MOCK_TREATMENTS', () => {
  it('is an array', () => {
    expect(Array.isArray(MOCK_TREATMENTS)).toBe(true);
  });
});
