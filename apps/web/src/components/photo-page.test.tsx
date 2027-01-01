import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PhotoPage } from './photo-page';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ back: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/events/e1',
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** jsdom has no layout: the bar is 64 px tall, the white part and its heading are where we say. */
let sheetTop = 0;
function layout() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const rect = (top: number, bottom: number) => ({ top, bottom }) as DOMRect;
    if (this.tagName === 'H1') return rect(sheetTop + 20, sheetTop + 80);
    if (this.querySelector('[data-test-sheet]')) return rect(sheetTop, sheetTop + 900);
    return rect(0, 64);
  });
}
async function slideTo(top: number) {
  sheetTop = top;
  await act(async () => {
    fireEvent.scroll(window);
    await new Promise((r) => requestAnimationFrame(r));
  });
}
const barName = () => screen.getByText('Onam sale', { selector: 'p' });
const round = () => screen.getByTestId('action').className;

function page(headingInside: boolean) {
  return (
    <PhotoPage
      label="Onam sale"
      title="Onam sale"
      fallback="/events"
      actions={(look) => <span data-testid="action" className={look} />}
      photo={<div>photo</div>}
      photoHeight="125vw"
    >
      <div data-test-sheet="">{headingInside && <h1>Onam sale</h1>}</div>
    </PhotoPage>
  );
}

describe('the white part sliding over the photo (30 Dec 2026)', () => {
  it('turns the buttons into a bar once the photo is covered, with the name when its heading is gone', async () => {
    layout();
    render(page(true));
    await slideTo(400);
    expect(round()).toContain('bg-surface/85');
    expect(barName().className).toContain('opacity-0');
    // Covered, but the heading is still on the screen: the name isn't shown twice.
    await slideTo(60);
    expect(round()).toContain('bg-canvas');
    expect(barName().className).toContain('opacity-0');
    await slideTo(-40);
    expect(barName().className).not.toContain('opacity-0');
    await slideTo(400);
    expect(round()).toContain('bg-surface/85');
    expect(barName().className).toContain('opacity-0');
  });

  it('shows the name as soon as the photo is covered when the heading was on the photo', async () => {
    layout();
    render(page(false));
    await slideTo(60);
    expect(barName().className).not.toContain('opacity-0');
  });
});
