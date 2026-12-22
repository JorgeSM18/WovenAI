import { beforeEach, describe, expect, it } from 'vitest';

import { MAX_SCALE, useStudioDraft } from './studioDraft';

const AT = { posX: 10, posY: 20, scale: 1 };
const draft = () => useStudioDraft.getState();
const ids = () => draft().items.map((item) => item.garmentId);

beforeEach(() => draft().reset());

describe('useStudioDraft', () => {
  it('adds items and ignores duplicates', () => {
    draft().addItem('a', AT);
    draft().addItem('a', AT);
    draft().addItem('b', AT);
    expect(ids()).toEqual(['a', 'b']);
  });

  it('moves, scales (within limits) and removes items', () => {
    draft().addItem('a', AT);
    draft().updateItem('a', { posX: 100, posY: 50 });
    draft().updateItem('a', { scale: 2, rotation: 0.5 });
    expect(draft().items[0]).toMatchObject({ posX: 100, posY: 50, scale: 2, rotation: 0.5 });
    draft().updateItem('a', { scale: 99 });
    expect(draft().items[0]?.scale).toBe(MAX_SCALE);
    draft().removeItem('a');
    expect(draft().items).toHaveLength(0);
  });

  it('reorders the layers and keeps them unique', () => {
    ['a', 'b', 'c'].forEach((id) => draft().addItem(id, AT));
    draft().bringToFront('a');
    expect(ids()).toEqual(['b', 'c', 'a']);
    draft().sendToBack('c');
    expect(ids()).toEqual(['c', 'b', 'a']);
    draft().removeItem('b');
    draft().addItem('d', AT);
    expect(draft().items.map((item) => item.zIndex)).toEqual([0, 1, 2]);
  });

  it('undo/redo step through the history', () => {
    draft().addItem('a', AT);
    const { posX } = draft().items[0] ?? {};
    draft().updateItem('a', { posX: 100 });
    draft().undo();
    expect(draft().items[0]?.posX).toBe(posX);
    draft().redo();
    expect(draft().items[0]?.posX).toBe(100);
  });

  it('undo past the start and redo past the end are no-ops', () => {
    draft().undo();
    expect(draft().items).toHaveLength(0);
    draft().addItem('a', AT);
    draft().redo();
    expect(draft().items).toHaveLength(1);
  });

  it('loads a saved look to edit it, without a history to undo into', () => {
    draft().addItem('x', AT);
    const item = { garmentId: 'a', posX: 1, posY: 2, zIndex: 7, scale: 1, rotation: 0 };
    draft().load({ items: [item], name: 'Cena', outfitId: 'o1' });
    expect(draft()).toMatchObject({ name: 'Cena', outfitId: 'o1', past: [] });
    expect(draft().items).toEqual([{ ...item, zIndex: 0 }]);
  });

  it('starting a new look keeps the one in progress but not a saved one', () => {
    draft().addItem('a', AT);
    draft().startNew({ id: 'b', at: AT });
    expect(ids()).toEqual(['a', 'b']);
    draft().load({ items: draft().items, name: 'Cena', outfitId: 'o1' });
    draft().startNew({ id: 'c', at: AT });
    expect(draft()).toMatchObject({ name: '', outfitId: null });
    expect(ids()).toEqual(['c']);
  });
});
