import { validateLeaveApplication, calculateLeaveDays, LEAVE_BALANCE_DEFAULTS } from '../leave';

describe('Leave validation logic', () => {
  describe('validateLeaveApplication', () => {
    const employeeId = 4;

    describe('Missing or invalid fields', () => {
      it('should return errors for missing type', () => {
        const errors = validateLeaveApplication(
          { startDate: '2025-01-10', endDate: '2025-01-12', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'type',
          message: 'Leave type is required and must be CASUAL, SICK, or EARNED',
        });
      });

      it('should return errors for invalid type', () => {
        const errors = validateLeaveApplication(
          { type: 'UNPAID', startDate: '2025-01-10', endDate: '2025-01-12', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'type',
          message: 'Leave type is required and must be CASUAL, SICK, or EARNED',
        });
      });

      it('should return errors for missing start date', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', endDate: '2025-01-12', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'startDate',
          message: 'Start date is required (YYYY-MM-DD)',
        });
      });

      it('should return errors for invalid start date format', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: '01-10-2025', endDate: '2025-01-12', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'startDate',
          message: 'Start date must be in YYYY-MM-DD format',
        });
      });

      it('should return errors for missing end date', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: '2025-01-10', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'endDate',
          message: 'End date is required (YYYY-MM-DD)',
        });
      });

      it('should return errors for invalid end date format', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: '2025-01-10', endDate: '01-12-2025', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'endDate',
          message: 'End date must be in YYYY-MM-DD format',
        });
      });

      it('should return errors for missing reason', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: '2025-01-10', endDate: '2025-01-12', reason: '' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'reason',
          message: 'Reason is required',
        });
      });

      it('should return errors for all missing fields', () => {
        const errors = validateLeaveApplication({}, employeeId);
        expect(errors.length).toBeGreaterThan(0);
        expect(errors).toContainEqual({
          field: 'type',
          message: 'Leave type is required and must be CASUAL, SICK, or EARNED',
        });
        expect(errors).toContainEqual({
          field: 'startDate',
          message: 'Start date is required (YYYY-MM-DD)',
        });
        expect(errors).toContainEqual({
          field: 'endDate',
          message: 'End date is required (YYYY-MM-DD)',
        });
        expect(errors).toContainEqual({
          field: 'reason',
          message: 'Reason is required',
        });
      });
    });

    describe('Date order validation', () => {
      it('should return error when end date is before start date', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: '2025-01-15', endDate: '2025-01-10', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'endDate',
          message: 'End date must be on or after start date',
        });
      });

      it('should allow end date equal to start date', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: '2025-01-10', endDate: '2025-01-10', reason: 'Vacation' },
          employeeId
        );
        const dateOrderErrors = errors.filter(e => e.field === 'endDate' && e.message.includes('on or after'));
        expect(dateOrderErrors).toHaveLength(0);
      });

      it('should allow end date after start date', () => {
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: '2025-01-10', endDate: '2025-01-15', reason: 'Vacation' },
          employeeId
        );
        const dateOrderErrors = errors.filter(e => e.field === 'endDate' && e.message.includes('on or after'));
        expect(dateOrderErrors).toHaveLength(0);
      });
    });

    describe('Future date validation', () => {
      it('should return error when start date is in the past', () => {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: yesterdayStr, endDate: '2025-01-12', reason: 'Vacation' },
          employeeId
        );
        expect(errors).toContainEqual({
          field: 'startDate',
          message: 'Start date must be today or a future date',
        });
      });

      it('should allow start date today', () => {
        const today = new Date().toISOString().split('T')[0];
        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: today, endDate: today, reason: 'Vacation' },
          employeeId
        );
        const pastErrors = errors.filter(e => e.field === 'startDate' && e.message.includes('past'));
        expect(pastErrors).toHaveLength(0);
      });

      it('should allow start date in the future', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: tomorrowStr, endDate: tomorrowStr, reason: 'Vacation' },
          employeeId
        );
        const pastErrors = errors.filter(e => e.field === 'startDate' && e.message.includes('past'));
        expect(pastErrors).toHaveLength(0);
      });
    });

    describe('Valid application', () => {
      it('should return no errors for a valid CASUAL leave application', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        const errors = validateLeaveApplication(
          { type: 'CASUAL', startDate: tomorrowStr, endDate: tomorrowStr, reason: 'Personal work' },
          employeeId
        );
        expect(errors).toHaveLength(0);
      });

      it('should return no errors for a valid SICK leave application', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        const errors = validateLeaveApplication(
          { type: 'SICK', startDate: tomorrowStr, endDate: tomorrowStr, reason: 'Fever' },
          employeeId
        );
        expect(errors).toHaveLength(0);
      });

      it('should return no errors for a valid EARNED leave application', () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        const errors = validateLeaveApplication(
          { type: 'EARNED', startDate: tomorrowStr, endDate: tomorrowStr, reason: 'Planned vacation' },
          employeeId
        );
        expect(errors).toHaveLength(0);
      });
    });
  });

  describe('calculateLeaveDays', () => {
    it('should return 1 for same-day leave', () => {
      expect(calculateLeaveDays('2025-01-10', '2025-01-10')).toBe(1);
    });

    it('should return 2 for two consecutive days', () => {
      expect(calculateLeaveDays('2025-01-10', '2025-01-11')).toBe(2);
    });

    it('should return 5 for Monday to Friday', () => {
      expect(calculateLeaveDays('2025-01-06', '2025-01-10')).toBe(5);
    });

    it('should return 3 for Wednesday to Friday', () => {
      expect(calculateLeaveDays('2025-01-08', '2025-01-10')).toBe(3);
    });
  });

  describe('LEAVE_BALANCE_DEFAULTS', () => {
    it('should define CASUAL leave total as 12', () => {
      expect(LEAVE_BALANCE_DEFAULTS.CASUAL.total).toBe(12);
    });

    it('should define SICK leave total as 10', () => {
      expect(LEAVE_BALANCE_DEFAULTS.SICK.total).toBe(10);
    });

    it('should define EARNED leave total as 15', () => {
      expect(LEAVE_BALANCE_DEFAULTS.EARNED.total).toBe(15);
    });
  });
});
