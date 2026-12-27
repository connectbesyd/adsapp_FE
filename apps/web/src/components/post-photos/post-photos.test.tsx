import type { PhotoShape } from '@adsapp/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as PhotoCrop from '@/lib/photo-crop';
import { cropPhoto, openPhoto, UnreadablePhoto } from '@/lib/photo-crop';
import type { PostPhoto } from './post-photo';
import { PostPhotos } from './post-photos';

// jsdom can't open or draw pictures; the maths around them is real.
vi.mock('@/lib/photo-crop', async (original) => ({
  ...(await original<typeof PhotoCrop>()),
  openPhoto: vi.fn(),
  cropPhoto: vi.fn(),
}));

const file = (name: string) => new File(['x'], name, { type: 'image/jpeg' });
const saved = (n: number): PostPhoto => ({ key: `saved${n}`, url: `https://cdn.test/${n}.webp` });

const upload = vi.fn();
/** What the form last got from `onChange`. */
let latest: { photos: PostPhoto[]; shape: PhotoShape };

function Form({ photos = [], shape = 'tall' }: { photos?: PostPhoto[]; shape?: PhotoShape }) {
  const [state, setState] = useState({ photos, shape });
  return (
    <PostPhotos
      photos={state.photos}
      shape={state.shape}
      onChange={(p, s) => {
        latest = { photos: p, shape: s };
        setState(latest);
      }}
      upload={upload}
      post={{ name: 'Ravi Fancy Store', badge: '20% off', title: 'Onam sale' }}
    />
  );
}

/** The empty tile's file input comes after the photos' own. */
const addInput = () => [...document.querySelectorAll('input[type=file]')].at(-1)!;
/** Picks a file in the empty tile and waits for the sheet. */
async function pick(name: string) {
  fireEvent.change(addInput(), { target: { files: [file(name)] } });
  return screen.findByRole('dialog', { name: 'Your photo in the feed' });
}
const choose = (shape: RegExp) => fireEvent.click(screen.getByRole('radio', { name: shape }));
const use = () => fireEvent.click(screen.getByRole('button', { name: 'Use photo' }));
const sheetClosed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

describe('PostPhotos', () => {
  beforeEach(() => {
    let n = 0;
    latest = { photos: [], shape: 'tall' };
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    URL.createObjectURL = vi.fn(() => `blob:${++n}`);
    URL.revokeObjectURL = vi.fn();
    vi.mocked(openPhoto).mockResolvedValue({
      url: 'blob:open',
      image: new Image(),
      size: { width: 2000, height: 1500 },
    });
    vi.mocked(cropPhoto).mockImplementation((f, shape) =>
      Promise.resolve(file(`${shape}-${f.name}`)),
    );
    upload.mockImplementation((f: File) => Promise.resolve(`key:${f.name}`));
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('shows the picked photo as the post in the feed, and uploads it in the chosen shape', async () => {
    render(<Form />);
    await pick('a.jpg');
    // The post around it, as customers will see it.
    for (const text of ['Ravi Fancy Store', '20% off', 'Onam sale']) screen.getByText(text);
    // It is wider than tall, so it starts Wide.
    expect(screen.getByRole('radio', { name: /Wide/ })).toHaveProperty('checked', true);
    const frame = () => screen.getByRole('group', { name: /Your photo in the feed/ });
    expect(Number.parseFloat(frame().style.aspectRatio)).toBeCloseTo(16 / 9);
    choose(/Tall/);
    expect(Number.parseFloat(frame().style.aspectRatio)).toBeCloseTo(4 / 5);
    expect(upload).not.toHaveBeenCalled();

    use();
    await sheetClosed();
    expect(latest.shape).toBe('tall');
    expect(latest.photos.map((p) => p.key)).toEqual(['key:tall-a.jpg']);
  });

  it('the next photos start in the shape the post already has', async () => {
    render(<Form photos={[saved(1)]} shape="square" />);
    await pick('a.jpg');
    expect(screen.getByRole('radio', { name: /Square/ })).toHaveProperty('checked', true);
  });

  it('uploads the part the owner moved to', async () => {
    render(<Form />);
    await pick('a.jpg');
    choose(/Tall/);
    const frame = screen.getByRole('group', { name: /Your photo in the feed/ });
    for (let i = 0; i < 50; i++) fireEvent.keyDown(frame, { key: 'ArrowRight' });
    use();
    await sheetClosed();
    // 2000 × 1500 at 4:5 shows 1,200 px across: moved right to the end, its middle is at 600.
    expect(vi.mocked(cropPhoto).mock.calls[0]![2]).toEqual({
      x: expect.closeTo(0.3) as number,
      y: 0.5,
      zoom: 1,
    });
  });

  it('changing the shape changes every photo of the post; saved ones keep their file', async () => {
    render(<Form photos={[saved(1)]} />);
    await pick('a.jpg');
    use();
    await sheetClosed();
    await pick('b.jpg');
    choose(/Square/);
    screen.getByText(
      /^Your other photos change to Square too\. Photos you saved earlier are trimmed/,
    );
    use();
    await sheetClosed();
    expect(latest.shape).toBe('square');
    expect(latest.photos.map((p) => p.key)).toEqual([
      'saved1',
      'key:square-a.jpg',
      'key:square-b.jpg',
    ]);
  });

  it('a photo saved earlier can change shape without a new upload, but not be moved', async () => {
    render(<Form photos={[saved(1)]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Move or reshape cover photo' }));
    await screen.findByRole('dialog');
    expect(screen.queryByRole('slider', { name: 'Zoom' })).toBeNull();
    choose(/Wide/);
    use();
    await sheetClosed();
    expect(latest).toEqual({ photos: [saved(1)], shape: 'wide' });
    expect(upload).not.toHaveBeenCalled();
  });

  it('opening a photo and changing nothing uploads nothing', async () => {
    render(<Form />);
    await pick('a.jpg');
    use();
    await sheetClosed();
    fireEvent.click(screen.getByRole('button', { name: 'Move or reshape cover photo' }));
    await screen.findByRole('dialog');
    use();
    await sheetClosed();
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('a designed poster is drawn again when a photo beside it changes the shape', async () => {
    const draw = vi.fn((shape: PhotoShape) => Promise.resolve(file(`poster-${shape}.jpg`)));
    render(<Form photos={[{ ...saved(1), draw }]} />);
    await pick('banner.jpg');
    choose(/Wide/);
    screen.getByText('Your other photo changes to Wide too.');
    use();
    await sheetClosed();
    expect(latest.shape).toBe('wide');
    expect(latest.photos.map((p) => p.key)).toEqual(['key:poster-wide.jpg', 'key:wide-banner.jpg']);
    // And again later: it still knows how to draw itself.
    expect(latest.photos[0]!.draw).toBe(draw);
  });

  it('opening a designed poster shows it drawn in the picked shape', async () => {
    const draw = vi.fn((shape: PhotoShape) => Promise.resolve(file(`poster-${shape}.jpg`)));
    render(<Form photos={[{ ...saved(1), draw }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Move or reshape cover photo' }));
    await screen.findByRole('dialog');
    const shown = () => screen.getByRole('img', { name: 'Your photo' }).getAttribute('src');
    expect(shown()).toBe('https://cdn.test/1.webp');
    choose(/Square/);
    await waitFor(() => expect(shown()).toMatch(/^blob:/));
    expect(draw).toHaveBeenLastCalledWith('square');
    use();
    await sheetClosed();
    expect(latest.photos.map((p) => p.key)).toEqual(['key:poster-square.jpg']);
  });

  it('says when a photo is too small for a shape, and blocks only that shape', async () => {
    vi.mocked(openPhoto).mockResolvedValue({
      url: 'blob:small',
      image: new Image(),
      size: { width: 400, height: 500 },
    });
    render(<Form />);
    await pick('a.jpg');
    const button = () => screen.getByRole('button', { name: 'Use photo' });
    expect(button()).toHaveProperty('disabled', false);
    choose(/Wide/);
    screen.getByText('This photo is too small for Wide');
    expect(button()).toHaveProperty('disabled', true);
  });

  it('keeps the sheet open with the reason when the upload fails', async () => {
    upload.mockRejectedValueOnce(new Error('offline'));
    render(<Form />);
    await pick('a.jpg');
    use();
    await screen.findByText('Something went wrong. Please try again.');
    expect(latest.photos).toEqual([]);
    use();
    await sheetClosed();
    expect(latest.photos).toHaveLength(1);
  });

  it('says so when the picked file is not a photo', async () => {
    vi.mocked(openPhoto).mockRejectedValueOnce(new UnreadablePhoto());
    render(<Form />);
    fireEvent.change(addInput(), { target: { files: [file('broken.jpg')] } });
    await screen.findByText(/This photo can't be opened/);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
