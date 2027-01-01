import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, resolveRecipe, getPatterns, resolvePattern } from '../src/content.mjs';

test('all approved branches and compatible art resolve', () => {
  for (const topic of content.topics) for (const branch of topic.branches) for (const artId of topic.art) {
    assert.ok(resolveRecipe({version: content.version, topicId: topic.id, branchId: branch.id, artId}));
  }
});
test('explicit seed artwork belongs to its topic', () => {
  for (const topic of content.topics) for (const branch of topic.branches) {
    if (branch.artId !== undefined) {
      assert.ok(topic.art.includes(branch.artId), `${topic.id}/${branch.id} references unknown art ${branch.artId}`);
      assert.ok(resolveRecipe({version: content.version, topicId: topic.id, branchId: branch.id, artId: branch.artId}));
    }
  }
});
test('rejects extra fields, unknown ids, incompatible branches and versions', () => {
  const valid = {version:'1', topicId:'pets', branchId:'pet-nap', artId:'cat'};
  for (const invalid of [null, [], {...valid, text:'<script>'}, {...valid, artId:'https://example.com'}, {...valid, branchId:'food-pizza'}, {...valid, topicId:'unknown'}, {...valid, version:'2'}]) assert.equal(resolveRecipe(invalid), null);
});
test('content and returned recipes are deeply immutable', () => {
  assert.throws(() => { content.topics[0].branches[0].text = 'changed'; });
  assert.throws(() => { content.topics[0].art.push('changed'); });
  const recipe = resolveRecipe({version:'1', topicId:'pets', branchId:'pet-nap', artId:'cat'});
  assert.throws(() => { recipe.artId = 'dog'; });
});

test('pattern choices resolve and invalid selections are rejected', () => {
  const resolve = (pattern, choices) => resolvePattern('1', 'pets', pattern, choices);
  assert.equal(resolve('pet-pattern-1', { animal: 'cat', mood: 'napping' }), 'My cat is always napping!');
  assert.equal(resolve('unknown', { animal: 'cat', mood: 'napping' }), null);
  assert.equal(resolve('pet-pattern-1', { animal: 'cat', mood: 'unknown' }), null);
  assert.equal(resolve('pet-pattern-1', { animal: 'cat' }), null);
  assert.equal(resolve('pet-pattern-1', { animal: 'cat', mood: 'napping', extra: 'x' }), null);
  assert.equal(resolvePattern('2', 'pets', 'pet-pattern-1', {}), null);
  assert.equal(getPatterns('1', 'unknown'), null);
});

test('every curated pattern combination resolves without placeholders', () => {
  for (const topic of content.topics) for (const pattern of getPatterns(content.version, topic.id)) {
    let combinations = [{}];
    for (const slot of pattern.slots) combinations = combinations.flatMap(selection => slot.choices.map(choice => ({ ...selection, [slot.id]: choice.id })));
    for (const choices of combinations) {
      const sentence = resolvePattern(content.version, topic.id, pattern.id, choices);
      if (topic.id === 'kpop' && pattern.slots.find(s => s.id === 'member').choices.find(c => c.id === choices.member).groupId !== choices.group) { assert.equal(sentence, null); continue; }
      assert.equal(typeof sentence, 'string');
      assert.doesNotMatch(sentence, /[{}]/);
    }
  }
});
