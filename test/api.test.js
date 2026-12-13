const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

let server;
let base;

before(async () => {
  server = createApp();
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => server.close());

function req(metodo, caminho, corpo) {
  return fetch(base + caminho, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
}

test('cadastra, edita, valida e exclui registro', async () => {
  let res = await req('GET', '/pets');
  assert.deepEqual(await res.json(), []);

  // Validação: não salva campos vazios ou só com espaços
  res = await req('POST', '/pets', { nome: '   ', especie: 'Cão', tutor: 'Ana' });
  assert.equal(res.status, 400);
  assert.deepEqual((await res.json()).detalhes, ['Informe o campo Nome do animal']);

  // Cadastro (com trim)
  res = await req('POST', '/pets', { nome: ' Bidu ', especie: 'Cão', tutor: 'Ana' });
  assert.equal(res.status, 201);
  const pet = await res.json();
  assert.deepEqual(pet, { id: 1, nome: 'Bidu', especie: 'Cão', tutor: 'Ana' });
  assert.equal(res.headers.get('location'), '/pets/1');

  // Edição sem duplicar
  res = await req('PUT', `/pets/${pet.id}`, { nome: 'Rex', especie: 'Cão', tutor: 'Ana' });
  assert.equal(res.status, 200);
  res = await req('GET', '/pets');
  assert.deepEqual(await res.json(), [{ id: 1, nome: 'Rex', especie: 'Cão', tutor: 'Ana' }]);

  // Exclusão
  res = await req('DELETE', `/pets/${pet.id}`);
  assert.equal(res.status, 204);
  res = await req('GET', `/pets/${pet.id}`);
  assert.equal(res.status, 404);
  res = await req('GET', '/pets');
  assert.deepEqual(await res.json(), []);
});

test('rejeita entradas inválidas', async () => {
  let res = await fetch(base + '/pets', { method: 'POST', body: '{quebrado' });
  assert.equal(res.status, 400);

  res = await req('POST', '/pets', ['lista']);
  assert.equal(res.status, 400);

  res = await req('PUT', '/pets/999', { nome: 'A', especie: 'B', tutor: 'C' });
  assert.equal(res.status, 404);

  res = await req('DELETE', '/pets/abc');
  assert.equal(res.status, 404);

  res = await req('PATCH', '/pets');
  assert.equal(res.status, 405);

  res = await req('GET', '/outra');
  assert.equal(res.status, 404);
});
