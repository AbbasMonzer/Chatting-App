// End-to-end checks for the API. Start the server first (npm run dev), then: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';

const API = process.env.API_URL ?? 'http://localhost:5000';

// A tiny client that remembers its session cookie, like a browser would
const makeClient = () => {
  let cookie = '';
  return async (method, path, body) => {
    const res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', cookie },
      body: body ? JSON.stringify(body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, body: await res.json() };
  };
};

const signUp = async (client, name) => {
  const res = await client('POST', '/api/auth/register', {
    username: name,
    email: `${name}@test.com`,
    password: 'password123',
  });
  assert.equal(res.status, 201);
  return res.body.user;
};

test('two users can find each other and chat', async () => {
  const id = Date.now().toString().slice(-8);
  const alice = makeClient();
  const bob = makeClient();
  const aliceUser = await signUp(alice, `alice_${id}`);
  const bobUser = await signUp(bob, `bob_${id}`);

  // Alice searches for Bob; other people's emails are never shown
  const search = await alice('GET', `/api/users?search=bob_${id}`);
  assert.equal(search.status, 200);
  assert.equal(search.body.users.length, 1);
  assert.equal(search.body.users[0].username, `bob_${id}`);
  assert.equal(search.body.users[0].email, undefined);

  // Opening the same chat twice gives the same conversation
  const first = await alice('POST', '/api/conversations', { userId: bobUser.id });
  const again = await alice('POST', '/api/conversations', { userId: bobUser.id });
  assert.equal(first.status, 200);
  assert.equal(first.body.conversation.id, again.body.conversation.id);
  const chatId = first.body.conversation.id;

  // Alice sends a message
  const sent = await alice('POST', `/api/conversations/${chatId}/messages`, { text: 'Hi Bob!' });
  assert.equal(sent.status, 201);
  assert.equal(sent.body.message.text, 'Hi Bob!');

  // Bob sees the chat with Alice, and the message in it
  const bobList = await bob('GET', '/api/conversations');
  const chat = bobList.body.conversations.find((c) => c.id === chatId);
  assert.equal(chat.otherUser.username, aliceUser.username);
  assert.equal(chat.lastMessage.text, 'Hi Bob!');

  const bobMessages = await bob('GET', `/api/conversations/${chatId}/messages`);
  assert.deepEqual(bobMessages.body.messages.map((m) => m.text), ['Hi Bob!']);
});

test('chats are private and inputs are checked', async () => {
  const id = Date.now().toString().slice(-8);
  const alice = makeClient();
  const bob = makeClient();
  const eve = makeClient();
  await signUp(alice, `alice2_${id}`);
  const bobUser = await signUp(bob, `bob2_${id}`);
  const eveUser = await signUp(eve, `eve_${id}`);

  const chat = await alice('POST', '/api/conversations', { userId: bobUser.id });
  const chatId = chat.body.conversation.id;

  // Eve is not in the chat: she can't read or write it
  assert.equal((await eve('GET', `/api/conversations/${chatId}/messages`)).status, 404);
  assert.equal((await eve('POST', `/api/conversations/${chatId}/messages`, { text: 'hi' })).status, 404);

  // Bad input
  assert.equal((await alice('POST', `/api/conversations/${chatId}/messages`, { text: '   ' })).status, 400);
  assert.equal((await alice('GET', '/api/conversations/not-an-id/messages')).status, 400);
  assert.equal((await eve('POST', '/api/conversations', { userId: eveUser.id })).status, 400);

  // Logged out: nothing works
  assert.equal((await makeClient()('GET', '/api/conversations')).status, 401);
});
