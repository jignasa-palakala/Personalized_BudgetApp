import fs from 'fs';
import path from 'path';

describe('navigation', () => {
  it('includes Import tab in tabs layout', () => {
    const file = path.resolve(__dirname, '../app/(tabs)/_layout.tsx');
    const content = fs.readFileSync(file, 'utf8');
    expect(content.includes('name="import"')).toBe(true);
  });
});