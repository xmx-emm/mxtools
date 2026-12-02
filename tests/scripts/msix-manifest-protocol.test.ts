import {describe, expect, it} from 'vitest';
import {renderAppxManifest} from '../../scripts/msix-manifest.mjs';

describe('msix manifest preset link protocol', () => {
  it('declares the mxtools:// protocol for shared preset links', () => {
    const xml = renderAppxManifest({
      version: '0.1.4',
      executable: 'mxtools.exe',
      displayName: '萌新工具箱',
      description: 'Apex',
    });
    expect(xml).toContain('<uap:Extension Category="windows.protocol">');
    expect(xml).toContain('<uap:Protocol Name="mxtools">');
  });
});
