import { beforeEach, describe, expect, it } from 'vitest';
import {
  addMyComment, commentCount, commentsFor, creatorForPost, followSuggestions,
  getSocial, seededComments, toggleCommentLike, toggleFollow,
} from './social';
import { grantCommentReward, getWallet } from './rewards';
import { addDuetPost, getPosts } from './localStore';
import { mascotPresets, snapshotCharacter } from './characters';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  } as Storage;
});
const seeded = { postId: 'seed-quiz-x', seeded: true, topicId: 'kpop', artId: 'bp-group', quiz: { groupId: 'blackpink' } };

describe('creators', () => {
  it('maps quiz posts to the group fan creator, own posts to you', () => {
    expect(creatorForPost(seeded).handle).toBe('@blackpinkfans');
    expect(creatorForPost({ ...seeded, seeded: false }).id).toBe('you');
    expect(creatorForPost({ postId: 'seed-pets-1', seeded: true, topicId: 'pets', artId: 'cat' }).kind).toBe('mascot');
  });
});

describe('comments', () => {
  it('seeded comments are deterministic and fictional', () => {
    expect(seededComments(seeded)).toEqual(seededComments(seeded));
    expect(seededComments(seeded).every(c => c.fictional)).toBe(true);
  });
  it('curated comments persist, count, and like', () => {
    const { firstOnPost } = addMyComment(seeded.postId, 'love');
    expect(firstOnPost).toBe(true);
    expect(addMyComment(seeded.postId, 'fire').firstOnPost).toBe(false);
    expect(commentCount(seeded, getSocial())).toBe(6);
    expect(commentsFor(seeded, getSocial()).at(-1)?.mine).toBe(true);
    expect(() => addMyComment(seeded.postId, 'free text!')).toThrow();
    const id = seededComments(seeded)[0].id;
    expect(toggleCommentLike(id).likedComments).toContain(id);
    expect(toggleCommentLike(id).likedComments).not.toContain(id);
  });
  it('comment reward: +5 once per post, max 3 posts/day', () => {
    const before = getWallet().balance;
    expect(grantCommentReward('p1').earned).toBe(5);
    expect(grantCommentReward('p1').earned).toBe(0);
    grantCommentReward('p2'); grantCommentReward('p3');
    expect(grantCommentReward('p4').earned).toBe(0);
    expect(getWallet().balance).toBe(before + 15);
  });
});

describe('following', () => {
  it('toggles, persists, never follows yourself, suggests unfollowed', () => {
    expect(toggleFollow('you').following).toEqual([]);
    expect(toggleFollow('mascot-nibbles').following).toEqual(['mascot-nibbles']);
    expect(getSocial().following).toEqual(['mascot-nibbles']);
    expect(followSuggestions(getSocial()).some(c => c.id === 'mascot-nibbles')).toBe(false);
    expect(toggleFollow('mascot-nibbles').following).toEqual([]);
  });
});

describe('duet', () => {
  it('creates an own post snapshotting source + attribution', () => {
    const source = getPosts().find(p => p.seeded)!;
    const m = mascotPresets[0];
    const id = addDuetPost(source.postId,
      snapshotCharacter({ version: 1, kind: 'character', artifactId: m.artifactId, createdAt: 0, updatedAt: 0, recipe: m.recipe }),
      'Love this! 💖',
      { version: 1, sourcePostId: source.postId, creatorId: 'mascot-nibbles', creatorHandle: '@nibbles' });
    const duet = getPosts().find(p => p.postId === id)!;
    expect(duet.seeded).toBe(false);
    expect(duet.duet?.creatorHandle).toBe('@nibbles');
    expect(duet.duet?.character.recipe.name).toBe(m.recipe.name);
    expect(duet.text).toBe(source.text);
  });
});
