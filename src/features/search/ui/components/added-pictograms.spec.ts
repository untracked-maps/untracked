import { describe, expect, it } from 'vitest';
import { ADDED_PICTOGRAMS } from './added-pictograms';

const PIECE_OF_CHEESE = / d="M80-544 592-820/u;

describe('pictograms of the added categories', () => {
  it('draw the piece of cheese that the collection lacks', () => {
    expect(ADDED_PICTOGRAMS.cheese?.svg).toMatch(PIECE_OF_CHEESE);
  });
});
