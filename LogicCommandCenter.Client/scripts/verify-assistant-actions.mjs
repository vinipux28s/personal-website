import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const source = await readFile(new URL('../src/components/features/assistant/assistant-actions.ts', import.meta.url), 'utf8');
const { parseAssistantContent, assistantBlogHref, readAssistantNavigation, saveAssistantNavigation, clearAssistantNavigation } = await import('data:text/javascript;base64,' +
  Buffer.from(stripTypeScriptTypes(source)).toString('base64'));

const parsed = parseAssistantContent(`Article summary.
[UI_ACTION: open_metric_drawer, label="Removed"]
[UI_ACTION: scroll_to_feedback, label="Removed"]
[UI_ACTION: open_blog, label="Browse blog"]
[UI_ACTION: open_blog_post, target="valid-article", label="Article title"]
[UI_ACTION: open_blog_post, target="valid-article", label="Duplicate"]
[UI_ACTION: open_blog_post, target="https://evil.example", label="Bad"]
[UI_ACTION: open_blog_post, target="../../admin", label="Bad"]
[UI_ACTION: open_blog_post, target="javascript:alert(1)", label="Bad"]
[UI_ACTION: scroll_to_section, target="background", label="Timeline"]
[UI_ACTION: scroll_to_project, target="DotLink", label="Project"]`);
assert.equal(parsed.content, 'Article summary.');
assert.deepEqual(parsed.actions.map(a => a.type), ['open_blog', 'open_blog_post', 'scroll_to_section', 'scroll_to_project']);
assert.equal(assistantBlogHref(parsed.actions[0]), '/blog');
assert.equal(assistantBlogHref(parsed.actions[1]), '/blog/valid-article');
assert.equal(assistantBlogHref({ type: 'open_blog_post', target: '//evil.example', label: 'Bad' }), undefined);
assert.equal(parseAssistantContent('Summary [UI_ACTION: open_blog_post, target="unfinished').content, 'Summary');
assert.equal(parseAssistantContent('[UI_ACTION: open_blog_post, target="valid", label="Title \\"quoted\\" \\\\ path"]').actions[0].label, 'Title "quoted" \\ path');
assert.equal(readAssistantNavigation(), undefined, 'Server rendering has no navigation handoff.');
const session = new Map();
globalThis.window = { sessionStorage: {
  getItem: key => session.get(key) ?? null,
  setItem: (key, value) => session.set(key, value),
  removeItem: key => session.delete(key),
} };
const chat = { messages: [{ id: 'reply', role: 'assistant', content: 'Existing reply', createdAt: 1, status: 'complete' }], inputValue: 'Unsent draft', conversationId: 'same-conversation' };
saveAssistantNavigation(chat);
assert.deepEqual(readAssistantNavigation(), chat, 'The static-to-React handoff preserves the conversation and draft.');
clearAssistantNavigation();
assert.equal(readAssistantNavigation(), undefined, 'The handoff is removed after restoration.');
session.set('lcc-assistant-navigation', '{broken');
assert.equal(readAssistantNavigation(), undefined, 'Corrupt handoffs do not crash rendering.');
session.set('lcc-assistant-navigation', JSON.stringify({ version: 1, messages: [{}], inputValue: '' }));
assert.equal(readAssistantNavigation(), undefined, 'Invalid message shapes are rejected.');
globalThis.window = { get sessionStorage() { throw new Error('Storage unavailable'); } };
assert.equal(readAssistantNavigation(), undefined);
assert.doesNotThrow(() => saveAssistantNavigation(chat));
assert.doesNotThrow(clearAssistantNavigation);
delete globalThis.window;
console.log('Assistant action verification passed: canonical links, duplicate suppression, unsafe targets, incomplete tokens, escaped titles, and existing portfolio actions.');
