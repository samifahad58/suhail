/**
 * Tests for pdfGenerator.js
 * jsPDF and html-to-image are mocked.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock jsPDF — must be a proper class so `new jsPDF()` works
vi.mock('jspdf', () => {
  class jsPDF {
    constructor() {
      this.setFontSize = vi.fn();
      this.setFont = vi.fn();
      this.setTextColor = vi.fn();
      this.setFillColor = vi.fn();
      this.setDrawColor = vi.fn();
      this.text = vi.fn();
      this.rect = vi.fn();
      this.line = vi.fn();
      this.addPage = vi.fn();
      this.save = vi.fn();
      this.output = vi.fn(() => new Blob(['pdf'], { type: 'application/pdf' }));
      this.addImage = vi.fn();
      this.setLineWidth = vi.fn();
      this.internal = {
        pageSize: { getWidth: () => 210, getHeight: () => 297 },
      };
      this.getNumberOfPages = vi.fn(() => 1);
      this.setPage = vi.fn();
    }
  }
  return { default: jsPDF };
});

// Mock html-to-image
vi.mock('html-to-image', () => ({
  toCanvas: vi.fn(() =>
    Promise.resolve({
      toDataURL: vi.fn(() => 'data:image/png;base64,abc123'),
      height: 800,
      width: 600,
    })
  ),
}));

// Mock the ProjectLogo component
vi.mock('../../components/ui/ProjectLogo', () => ({
  getLogoHTML: vi.fn(() => '<svg>logo</svg>'),
}));

import { PDF_CONFIG, generatePDFFromElement } from '../pdfGenerator';

describe('PDF_CONFIG', () => {
  it('exports PDF_CONFIG object', () => {
    expect(PDF_CONFIG).toBeDefined();
    expect(typeof PDF_CONFIG).toBe('object');
  });

  it('has PAGE_SIZE set to a4', () => {
    expect(PDF_CONFIG.PAGE_SIZE).toBe('a4');
  });

  it('has ORIENTATION set to portrait', () => {
    expect(PDF_CONFIG.ORIENTATION).toBe('portrait');
  });

  it('has MARGINS object with top/right/bottom/left', () => {
    expect(PDF_CONFIG.MARGINS).toMatchObject({
      top: expect.any(Number),
      right: expect.any(Number),
      bottom: expect.any(Number),
      left: expect.any(Number),
    });
  });

  it('has COLORS object with required color keys', () => {
    expect(PDF_CONFIG.COLORS).toHaveProperty('primary');
    expect(PDF_CONFIG.COLORS).toHaveProperty('secondary');
    expect(PDF_CONFIG.COLORS).toHaveProperty('accent');
    expect(PDF_CONFIG.COLORS).toHaveProperty('success');
    expect(PDF_CONFIG.COLORS).toHaveProperty('warning');
    expect(PDF_CONFIG.COLORS).toHaveProperty('danger');
  });

  it('has FONTS object with header/subheader/body/caption', () => {
    expect(PDF_CONFIG.FONTS).toHaveProperty('header');
    expect(PDF_CONFIG.FONTS).toHaveProperty('subheader');
    expect(PDF_CONFIG.FONTS).toHaveProperty('body');
    expect(PDF_CONFIG.FONTS).toHaveProperty('caption');
  });

  it('header font has size and weight', () => {
    expect(PDF_CONFIG.FONTS.header.size).toBe(24);
    expect(PDF_CONFIG.FONTS.header.weight).toBe('bold');
  });
});

describe('generatePDFFromElement', () => {
  beforeEach(() => {
    // Clear DOM between tests
    document.body.innerHTML = '';
  });

  it('is a function', () => {
    expect(typeof generatePDFFromElement).toBe('function');
  });

  it('throws when element with given ID is not found', async () => {
    await expect(generatePDFFromElement('non-existent-id')).rejects.toThrow(
      'Element with ID "non-existent-id" not found'
    );
  });

  it('resolves with a Blob when element exists', async () => {
    const el = document.createElement('div');
    el.id = 'test-pdf-element';
    el.innerHTML = '<p>Test content</p>';
    document.body.appendChild(el);

    const result = await generatePDFFromElement('test-pdf-element');
    expect(result).toBeDefined();
  });

  it('resolves when watermark option is provided', async () => {
    const el = document.createElement('div');
    el.id = 'test-pdf-watermark';
    el.innerHTML = '<p>Content</p>';
    document.body.appendChild(el);

    const result = await generatePDFFromElement('test-pdf-watermark', {
      watermark: 'Internal Only',
      includeTimestamp: true,
      includeLogo: false,
    });
    expect(result).toBeDefined();
  });

  it('resolves when no watermark is provided', async () => {
    const el = document.createElement('div');
    el.id = 'test-pdf-no-watermark';
    el.innerHTML = '<p>Content</p>';
    document.body.appendChild(el);

    const result = await generatePDFFromElement('test-pdf-no-watermark', {
      watermark: '',
      includeTimestamp: false,
    });
    expect(result).toBeDefined();
  });
});
