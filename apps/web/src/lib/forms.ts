import { errorMessage, isApiError } from '@adsapp/api';
import { type FieldValues, type Path, type UseFormReturn } from 'react-hook-form';

/**
 * Puts the server's answer on the form (PRD §1.1): every VALIDATION_FAILED
 * issue goes on its field (or the nearest parent field that exists); issues
 * with no matching field, and every other error, go in `errors.root.server`
 * for the banner at the top of the form.
 *
 * The client check uses the same @adsapp/shared schema, so this mostly
 * catches rules only the server can know (taken usernames, service areas…).
 */
export function applyServerError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  /** Text for codes the screen explains better than the default. */
  overrides: Partial<Record<string, string>> = {},
): void {
  if (isApiError(error, 'VALIDATION_FAILED') && error.issues.length > 0) {
    const known = leafPaths(form.getValues());
    const unmatched: string[] = [];
    let focused = false;
    for (const issue of error.issues) {
      const target = nearestField(issue.path, known);
      if (target) {
        form.setError(target as Path<T>, { type: 'server', message: issue.message }, {
          shouldFocus: !focused,
        });
        focused = true;
      } else {
        unmatched.push(issue.path ? `${issue.path}: ${issue.message}` : issue.message);
      }
    }
    if (unmatched.length) {
      form.setError('root.server', { type: 'server', message: unmatched.join(' · ') });
    }
    return;
  }
  const code = isApiError(error) ? error.code : undefined;
  form.setError('root.server', {
    type: code ?? 'unknown',
    message: (code && overrides[code]) ?? errorMessage(error),
  });
}

/** All paths in the form values, parents included ("timings", "timings.mon", "timings.mon.0"…). */
function leafPaths(values: unknown, prefix = '', out = new Set<string>()): Set<string> {
  if (prefix) out.add(prefix);
  if (values && typeof values === 'object' && !(values instanceof Date) && !(values instanceof File)) {
    for (const [k, v] of Object.entries(values as Record<string, unknown>)) {
      leafPaths(v, prefix ? `${prefix}.${k}` : k, out);
    }
  }
  return out;
}

function nearestField(path: string, known: Set<string>): string | null {
  const parts = path.split('.');
  while (parts.length) {
    const candidate = parts.join('.');
    if (known.has(candidate)) return candidate;
    parts.pop();
  }
  return null;
}
