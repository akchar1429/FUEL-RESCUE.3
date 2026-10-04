import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ErrorBoundary } from '../components/ErrorBoundary';

describe('ErrorBoundary Component Unit Tests', () => {
  it('getDerivedStateFromError captures the error and marks hasError as true', () => {
    const mockError = new Error('Simulation of unexpected geolocation failure');
    const state = ErrorBoundary.getDerivedStateFromError(mockError);

    assert.strictEqual(state.hasError, true, 'hasError must be set to true');
    assert.strictEqual(state.error, mockError, 'Captured error must match original exception');
    assert.ok(state.errorId, 'Must generate an error reference identifier');
    assert.ok(state.errorId.startsWith('ERR-'), 'Error ID must follow ERR- prefix format');
  });

  it('generates unique error IDs across consecutive runtime exceptions', () => {
    const error1 = new Error('Database read failure');
    const error2 = new Error('Render buffer overflow');

    const state1 = ErrorBoundary.getDerivedStateFromError(error1);
    const state2 = ErrorBoundary.getDerivedStateFromError(error2);

    assert.notStrictEqual(
      state1.errorId, 
      state2.errorId, 
      'Consecutive errors must receive distinct reference IDs for telemetry isolation'
    );
  });

  it('safely handles onReset invocation upon error recovery', () => {
    let resetInvoked = false;
    const boundary = new ErrorBoundary({
      children: null,
      onReset: () => {
        resetInvoked = true;
      },
    });

    boundary.setState = function (updater: any) {
      const nextState = typeof updater === 'function' ? updater(this.state) : updater;
      this.state = { ...this.state, ...nextState };
    };

    boundary.state = {
      hasError: true,
      error: new Error('Simulated runtime error'),
      errorId: 'ERR-TEST-001',
    };

    boundary.handleReset();

    assert.strictEqual(boundary.state.hasError, false, 'hasError should reset to false');
    assert.strictEqual(boundary.state.error, null, 'error should be cleared to null');
    assert.strictEqual(boundary.state.errorId, '', 'errorId should be cleared');
    assert.strictEqual(resetInvoked, true, 'onReset callback should be called');
  });

  it('safely handles onNavigateHome invocation to return user to safe screen', () => {
    let homeNavigated = false;
    const boundary = new ErrorBoundary({
      children: null,
      onNavigateHome: () => {
        homeNavigated = true;
      },
    });

    boundary.setState = function (updater: any) {
      const nextState = typeof updater === 'function' ? updater(this.state) : updater;
      this.state = { ...this.state, ...nextState };
    };

    boundary.state = {
      hasError: true,
      error: new Error('Simulated map crash'),
      errorId: 'ERR-TEST-002',
    };

    boundary.handleNavigateHome();

    assert.strictEqual(homeNavigated, true, 'onNavigateHome callback must be called');
    assert.strictEqual(boundary.state.hasError, false, 'hasError should reset upon navigating home');
  });
});
