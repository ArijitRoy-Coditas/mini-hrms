// Aggregation test file that imports all test modules
// to ensure the full test suite can be run via this entry point.

import './auth.test';
import './employees.test';
import './leave.test';
import './leaveWorkflow.test';
import './seeder.test';
import './types.test';
import './ui.test';
import './dashboardUI.test';

describe('Full test suite', () => {
  it('all test modules are loaded', () => {
    expect(true).toBe(true);
  });
});
