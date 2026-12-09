import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnchorStampSpot,
  formatCloneFilename,
  formatCloneNumber,
  parsePageRange,
  sanitizeFilenameBase,
  validateClonerConfig,
} from './clonerMath';
import type { ClonerConfig, ExtractedTextItem, FileNamingConfig, NumberingConfig } from '../types/pdfCloner';

const baseNumbering: NumberingConfig = {
  cloneCount: 10,
  startNumber: 1,
  zeroPad: 0,
  template: '{n}',
  fontFamily: 'sans',
  fontSize: 14,
  bold: true,
  colorHex: '#0F172A',
  maskBackground: false,
};

const baseNaming: FileNamingConfig = {
  baseName: 'azizjonslayd',
  preset: 'dash',
  customPattern: '{name}-{n}',
  padFilenameNumber: false,
};

test('formatCloneNumber formats plain numbers, zero-padding, and templates', () => {
  assert.equal(formatCloneNumber(0, baseNumbering), '1');
  assert.equal(formatCloneNumber(9, baseNumbering), '10');

  assert.equal(
    formatCloneNumber(0, { ...baseNumbering, startNumber: 5, zeroPad: 2, template: 'Nusxa № {n}' }),
    'Nusxa № 05'
  );
  assert.equal(
    formatCloneNumber(4, { ...baseNumbering, startNumber: 1, zeroPad: 3, template: '#{n}' }),
    '#005'
  );
});

test('formatCloneFilename produces azizjonslayd-1.pdf through azizjonslayd-10.pdf', () => {
  assert.equal(formatCloneFilename(0, baseNumbering, baseNaming), 'azizjonslayd-1.pdf');
  assert.equal(formatCloneFilename(9, baseNumbering, baseNaming), 'azizjonslayd-10.pdf');
  assert.equal(
    formatCloneFilename(2, baseNumbering, { ...baseNaming, preset: 'parens' }),
    'azizjonslayd (3).pdf'
  );
  assert.equal(
    formatCloneFilename(0, { ...baseNumbering, zeroPad: 2 }, { ...baseNaming, preset: 'custom', customPattern: 'shartnoma_{n}_{name}', padFilenameNumber: true }),
    'shartnoma_01_azizjonslayd.pdf'
  );
});

test('sanitizeFilenameBase strips .pdf and illegal path characters', () => {
  assert.equal(sanitizeFilenameBase('azizjonslayd.pdf'), 'azizjonslayd');
  assert.equal(sanitizeFilenameBase('my:file/name?.pdf'), 'my-file-name-');
  assert.equal(sanitizeFilenameBase('   '), 'hujjat');
});

test('parsePageRange resolves mixed ranges and single pages safely', () => {
  assert.deepEqual(parsePageRange('1, 3-5', 6), [0, 2, 3, 4]);
  assert.deepEqual(parsePageRange('all', 3), [0, 1, 2]);
  assert.deepEqual(parsePageRange('99', 3), []);
});

test('computeAnchorStampSpot calculates before, after, and replace coordinates', () => {
  const anchor: ExtractedTextItem = {
    id: 't1',
    pageIndex: 0,
    text: 'Nusxa —',
    x: 100,
    y: 700,
    width: 60,
    height: 14,
    fontSize: 14,
  };

  const afterSpot = computeAnchorStampSpot(anchor, 'after', 0, 0, 8, 20, 14);
  assert.equal(afterSpot.x, 168);
  assert.equal(afterSpot.y, 700);
  assert.equal(afterSpot.maskBox, undefined);

  const beforeSpot = computeAnchorStampSpot(anchor, 'before', 0, 0, 8, 20, 14);
  assert.equal(beforeSpot.x, 72);
  assert.equal(beforeSpot.y, 700);

  const replaceSpot = computeAnchorStampSpot(anchor, 'replace', 0, 0, 8, 20, 14);
  assert.equal(replaceSpot.x, 100);
  assert.ok(replaceSpot.maskBox);
  assert.ok(replaceSpot.maskBox.width >= 60);
});

test('validateClonerConfig catches missing PDF, empty baseName, or missing anchor', () => {
  const cfg: ClonerConfig = {
    placement: {
      mode: 'anchor',
      selectedAnchorId: null,
      anchorSearchQuery: '',
      relativePosition: 'after',
      gapPt: 8,
      offsetX: 0,
      offsetY: 0,
      manualPageIndex: 0,
      manualX: 100,
      manualY: 700,
      pageScope: 'current',
      customPageRange: '1',
    },
    numbering: baseNumbering,
    naming: baseNaming,
  };

  assert.equal(validateClonerConfig(cfg, false, 0, []).length, 1);
  const issues = validateClonerConfig({ ...cfg, naming: { ...baseNaming, baseName: '' } }, true, 1, []);
  assert.equal(issues.length, 2); // missing baseName + missing anchor
});
