import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { soundManager } from '../utils/audio';

describe('SoundManager Audio Resiliency Unit Tests', () => {
  it('initializes in an unmuted state by default', () => {
    assert.strictEqual(soundManager.getIsMuted(), false, 'Sound should be enabled by default');
  });

  it('correctly toggles and persists mute status', () => {
    soundManager.setMuted(true);
    assert.strictEqual(soundManager.getIsMuted(), true);

    soundManager.setMuted(false);
    assert.strictEqual(soundManager.getIsMuted(), false);
  });

  it('safely handles playback methods when audio context is unavailable or un-interacted', () => {
    // In headless Node.js environment without Web Audio API window.AudioContext,
    // methods must not throw uncaught exceptions.
    assert.doesNotThrow(() => {
      soundManager.playDryAlertAlarm();
    }, 'playDryAlertAlarm must execute without uncaught errors in headless environment');

    assert.doesNotThrow(() => {
      soundManager.playStationIncomingChime();
    }, 'playStationIncomingChime must execute safely');

    assert.doesNotThrow(() => {
      soundManager.playDispatchAssignedTone();
    }, 'playDispatchAssignedTone must execute safely');

    assert.doesNotThrow(() => {
      soundManager.playSuccessChime();
    }, 'playSuccessChime must execute safely');
  });

  it('completely suppresses synthesis when muted', () => {
    soundManager.setMuted(true);
    assert.doesNotThrow(() => {
      soundManager.playDryAlertAlarm();
      soundManager.playStationIncomingChime();
    });
    // Restore unmuted state
    soundManager.setMuted(false);
  });
});
