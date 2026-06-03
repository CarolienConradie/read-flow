import React from 'react';
// These are the REAL app tokens, synced from mobile/src/constants/theme.ts
// (see scripts/sync-theme.mjs). Edit the app's theme, not this.
import { Colors, Typography, Spacing, Radii } from '../theme.tokens';

export function ColorSwatches() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 12, marginTop: 16 }}>
      {Object.entries(Colors).map(([name, value]) => (
        <div key={name} style={{ border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
          <div style={{ height: 56, background: String(value) }} />
          <div style={{ padding: '6px 10px' }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{name}</div>
            <div style={{ fontSize: 11, color: '#6b7280', fontFamily: 'monospace' }}>{String(value)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TypeScale() {
  return (
    <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {Object.entries(Typography.fontSizes).map(([name, size]) => (
        <div key={name} style={{ display: 'flex', alignItems: 'baseline', gap: 14, borderBottom: '1px solid #f0f0f0', paddingBottom: 6 }}>
          <code style={{ width: 90, color: '#6b7280', fontSize: 12 }}>{name} · {String(size)}</code>
          <span style={{ fontSize: Number(size) }}>Read better, remember more</span>
        </div>
      ))}
    </div>
  );
}

export function SpacingScale() {
  return (
    <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {Object.entries(Spacing).map(([name, value]) => (
        <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <code style={{ width: 56, fontSize: 12, color: '#6b7280' }}>{name}</code>
          <div style={{ height: 12, width: Number(value), background: '#5B7FA6', borderRadius: 3 }} />
          <code style={{ fontSize: 11, color: '#9ca3af' }}>{String(value)}px</code>
        </div>
      ))}
    </div>
  );
}

export function RadiiScale() {
  return (
    <div style={{ marginTop: 16, display: 'flex', gap: 20, flexWrap: 'wrap' }}>
      {Object.entries(Radii).map(([name, value]) => (
        <div key={name} style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, background: '#EBF1F8', border: '1px solid #5B7FA6', borderRadius: Math.min(Number(value), 28) }} />
          <code style={{ fontSize: 11, color: '#6b7280' }}>{name}</code>
        </div>
      ))}
    </div>
  );
}
