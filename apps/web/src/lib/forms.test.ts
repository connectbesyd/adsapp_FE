import { ApiError } from '@adsapp/api';
import { renderHook, act } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { applyServerError } from './forms';

function setup() {
  return renderHook(() => {
    const form = useForm({ defaultValues: { name: '', timings: { mon: [{ open: '09:00', close: '21:00' }] }, pincode: '' } });
    // formState is a proxy: reading errors during render subscribes to them, as a real form does.
    void form.formState.errors;
    return form;
  }).result;
}

const validation = (issues: { path: string; message: string }[]) =>
  new ApiError(400, { code: 'VALIDATION_FAILED', message: 'Some fields are invalid', details: { issues } });

describe('applyServerError', () => {
  it('puts each server issue on its field', () => {
    const form = setup();
    act(() => applyServerError(form.current, validation([{ path: 'pincode', message: 'Enter a 6-digit PIN code' }])));
    expect(form.current.formState.errors.pincode?.message).toBe('Enter a 6-digit PIN code');
    expect(form.current.formState.errors.root?.server).toBeUndefined();
  });

  it('uses the nearest field that exists for deep paths', () => {
    const form = setup();
    act(() => applyServerError(form.current, validation([{ path: 'timings.mon.0.close', message: 'Closing time must be after opening time' }])));
    expect(form.current.getFieldState('timings.mon.0.close').error?.message).toBe('Closing time must be after opening time');
  });

  it('sends issues with no matching field to the form banner', () => {
    const form = setup();
    act(() => applyServerError(form.current, validation([{ path: 'shopId', message: 'Invalid UUID' }])));
    expect(form.current.formState.errors.root?.server?.message).toBe('shopId: Invalid UUID');
  });

  it('shows domain errors in the banner, with screen-specific text when given', () => {
    const form = setup();
    act(() => applyServerError(form.current, new ApiError(409, { code: 'ALREADY_REPORTED', message: 'x' }), { ALREADY_REPORTED: 'Already reported.' }));
    expect(form.current.formState.errors.root?.server?.message).toBe('Already reported.');
  });

  it('falls back to the shared message table', () => {
    const form = setup();
    act(() => applyServerError(form.current, new ApiError(403, { code: 'PLAN_LIMIT_REACHED', message: 'x', details: { resource: 'coupon', limit: 3, plan: 'basic' } })));
    expect(form.current.formState.errors.root?.server?.message).toBe('Your package allows 3 coupons. Choose a bigger package to add more.');
  });
});
