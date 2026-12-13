const http = require('node:http');

const CAMPOS = { nome: 'Nome do animal', especie: 'Espécie', tutor: 'Tutor' };
const LIMITE_CORPO = 1024 * 1024; // 1 MB

class HttpError extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// Impede campos ausentes, não-texto, vazios ou contendo apenas espaços
function validarPet(dados) {
  if (dados === null || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new HttpError(400, 'O corpo deve ser um objeto JSON');
  }
  const pet = {};
  const erros = [];
  for (const [campo, rotulo] of Object.entries(CAMPOS)) {
    const valor = dados[campo];
    if (typeof valor !== 'string' || valor.trim() === '') {
      erros.push(`Informe o campo ${rotulo}`);
    } else {
      pet[campo] = valor.trim();
    }
  }
  if (erros.length) {
    const erro = new HttpError(400, 'Dados inválidos');
    erro.detalhes = erros;
    throw erro;
  }
  return pet;
}

function lerJson(req) {
  return new Promise((resolve, reject) => {
    let tamanho = 0;
    const partes = [];
    req.on('data', (parte) => {
      tamanho += parte.length;
      if (tamanho > LIMITE_CORPO) {
        reject(new HttpError(413, 'Corpo da requisição muito grande'));
        req.destroy();
        return;
      }
      partes.push(parte);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(partes).toString('utf8')));
      } catch {
        reject(new HttpError(400, 'JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function enviar(res, status, corpo) {
  if (corpo === undefined) {
    res.writeHead(status).end();
    return;
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(corpo));
}

function createApp() {
  // Armazenamento em memória
  const pets = new Map();
  let proximoId = 1;

  function buscar(id) {
    const pet = pets.get(id);
    if (!pet) throw new HttpError(404, 'Registro não encontrado');
    return pet;
  }

  async function rotear(req, res) {
    const { pathname } = new URL(req.url, 'http://localhost');
    const partes = pathname.split('/').filter(Boolean);

    if (partes[0] !== 'pets' || partes.length > 2) {
      throw new HttpError(404, 'Rota não encontrada');
    }

    if (partes.length === 1) {
      if (req.method === 'GET') return enviar(res, 200, [...pets.values()]);
      if (req.method === 'POST') {
        const dados = validarPet(await lerJson(req));
        const pet = { id: proximoId++, ...dados };
        pets.set(pet.id, pet);
        res.setHeader('Location', `/pets/${pet.id}`);
        return enviar(res, 201, pet);
      }
      res.setHeader('Allow', 'GET, POST');
      throw new HttpError(405, 'Método não permitido');
    }

    const id = /^\d+$/.test(partes[1]) ? Number(partes[1]) : NaN;
    if (req.method === 'GET') return enviar(res, 200, buscar(id));
    if (req.method === 'PUT') {
      buscar(id);
      // Substitui no mesmo id: não cria duplicata
      const pet = { id, ...validarPet(await lerJson(req)) };
      pets.set(id, pet);
      return enviar(res, 200, pet);
    }
    if (req.method === 'DELETE') {
      buscar(id);
      pets.delete(id);
      return enviar(res, 204);
    }
    res.setHeader('Allow', 'GET, PUT, DELETE');
    throw new HttpError(405, 'Método não permitido');
  }

  return http.createServer(async (req, res) => {
    try {
      await rotear(req, res);
    } catch (erro) {
      if (erro instanceof HttpError) {
        enviar(res, erro.status, { erro: erro.message, detalhes: erro.detalhes });
      } else {
        console.error(erro);
        enviar(res, 500, { erro: 'Erro interno do servidor' });
      }
    }
  });
}

module.exports = { createApp };
