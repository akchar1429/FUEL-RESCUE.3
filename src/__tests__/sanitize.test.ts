import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../utils/sanitize';

describe('HTML Sanitization Utility Unit Tests', () => {
  it('escapes dangerous HTML and script injection payloads', () => {
    const payload = '<img src=x onerror="alert(\'xss\')"> & <script>evil()</script>';
    const escaped = escapeHtml(payload);

    assert.strictEqual(
      escaped,
      '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &lt;script&gt;evil()&lt;/script&gt;'
    );
    assert.ok(!escaped.includes('<'), 'Escaped output must not contain raw <');
    assert.ok(!escaped.includes('>'), 'Escaped output must not contain raw >');
  });

  it('preserves standard alphanumeric roadside vehicle and address strings unchanged', () => {
    assert.strictEqual(escapeHtml('Yamaha MT-07 ABS'), 'Yamaha MT-07 ABS');
    assert.strictEqual(escapeHtml('KA-04-MT-7742'), 'KA-04-MT-7742');
    assert.strictEqual(escapeHtml('NH-48 Expressway, Mile 84 Bypass'), 'NH-48 Expressway, Mile 84 Bypass');
  });

  it('safely handles null, undefined, empty strings, and numeric values', () => {
    assert.strictEqual(escapeHtml(null), '');
    assert.strictEqual(escapeHtml(undefined), '');
    assert.strictEqual(escapeHtml(''), '');
    assert.strictEqual(escapeHtml(12.9716), '12.9716');
  });
});
