/**
 * HTML & DOM Sanitization Utilities for FUEL-RESCUE
 *
 * Used before interpolating user-supplied or dynamic strings (vehicle models,
 * license plates, street addresses, driver names) into raw HTML templates such as
 * Leaflet map popups (`bindPopup`) and custom `L.divIcon` markup.
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * Escapes HTML special characters to neutralize script/tag injection in raw HTML strings.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] || char);
}
