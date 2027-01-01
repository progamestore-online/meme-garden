import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, resolveRecipe } from '../src/content.mjs';

test('all approved branches and compatible art resolve', () => {
  for (const topic of content.topics) for (const branch of topic.branches) for (const artId of topic.art) {
    assert.ok(resolveRecipe({version: content.version, topicId: topic.id, branchId: branch.id, artId}));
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
