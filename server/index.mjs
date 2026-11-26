import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import express from 'express';

const databasePath = fileURLToPath(new URL('./data/livros.json', import.meta.url));
const tokenLifetimeMs = 8 * 60 * 60 * 1000;

async function lerBanco() {
  const contents = await readFile(databasePath, 'utf8');
  const livros = JSON.parse(contents);
  if (!Array.isArray(livros)) throw new Error('O banco de livros deve conter uma lista.');
  return livros;
}

function validarLivro(dados) {
  const camposDeTexto = ['titulo', 'autor', 'genero', 'comentario'];
  for (const campo of camposDeTexto) {
    if (typeof dados?.[campo] !== 'string' || (campo !== 'comentario' && !dados[campo].trim())) {
      return `O campo "${campo}" é obrigatório.`;
    }
  }
  if (
    typeof dados.anoPublicacao !== 'string'
    || !/^\d{4}-\d{2}-\d{2}$/.test(dados.anoPublicacao)
    || Number.isNaN(Date.parse(dados.anoPublicacao))
  ) {
    return 'Informe uma data de publicação válida.';
  }
  const [ano, mes, dia] = dados.anoPublicacao.split('-').map(Number);
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return 'Informe uma data de publicação válida.';
  }
  const hoje = new Date();
  const hojeFormatado = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  if (dados.anoPublicacao > hojeFormatado) return 'A data de publicação não pode ser futura.';
  if (typeof dados.lido !== 'boolean') return 'Informe se o livro já foi lido.';
  if (!Number.isInteger(dados.avaliacao) || dados.avaliacao < 0 || dados.avaliacao > 5) {
    return 'A avaliação deve ser um número inteiro entre 0 e 5.';
  }
  return null;
}

export async function startApiServer(port = Number(process.env.API_PORT ?? 3001)) {
  let livros = await lerBanco();
  let filaDeMutacoes = Promise.resolve();
  const usuarioConfigurado = process.env.AUTH_USER?.trim() || undefined;
  const senhaConfigurada = process.env.AUTH_PASSWORD;
  if (Boolean(usuarioConfigurado) !== Boolean(senhaConfigurada) || senhaConfigurada === '') {
    throw new Error('Configure AUTH_USER e AUTH_PASSWORD em conjunto.');
  }
  const username = usuarioConfigurado ?? 'biblioteca';
  const password = senhaConfigurada ?? 'livros123';
  if (process.env.NODE_ENV === 'production' && (!usuarioConfigurado || !senhaConfigurada)) {
    throw new Error('Em produção, configure AUTH_USER e AUTH_PASSWORD antes de iniciar a API.');
  }
  const sessoes = new Map();
  const tentativasLogin = new Map();
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  function compararSeguramente(valor, esperado) {
    if (typeof valor !== 'string') return false;
    const recebido = Buffer.from(valor);
    const correto = Buffer.from(esperado);
    return recebido.length === correto.length && timingSafeEqual(recebido, correto);
  }

  function exigirAutenticacao(request, response, next) {
    const autorizacao = request.get('authorization') ?? '';
    const token = autorizacao.startsWith('Bearer ') ? autorizacao.slice(7) : '';
    const expiracao = sessoes.get(token);
    if (!token || !expiracao || expiracao <= Date.now()) {
      if (token) sessoes.delete(token);
      response.status(401).json({ message: 'Sessão inválida ou expirada. Entre novamente.' });
      return;
    }
    request.tokenBiblioteca = token;
    next();
  }

  function mutarBanco(mutacao) {
    const operacao = filaDeMutacoes.then(async () => {
      const resultado = mutacao(livros);
      if (resultado.proximosLivros !== livros) {
        await writeFile(databasePath, `${JSON.stringify(resultado.proximosLivros, null, 2)}\n`, 'utf8');
        livros = resultado.proximosLivros;
      }
      return resultado.valor;
    });
    filaDeMutacoes = operacao.then(() => undefined, () => undefined);
    return operacao;
  }

  app.post('/api/auth/login', (request, response) => {
    const ip = request.ip;
    const tentativa = tentativasLogin.get(ip);
    if (tentativa?.bloqueadoAte && tentativa.bloqueadoAte > Date.now()) {
      response.status(429).json({ message: 'Muitas tentativas. Aguarde antes de tentar novamente.' });
      return;
    }
    const credenciaisValidas = compararSeguramente(request.body?.usuario, username)
      && compararSeguramente(request.body?.senha, password);
    if (!credenciaisValidas) {
      const tentativas = (tentativa?.quantidade ?? 0) + 1;
      tentativasLogin.set(ip, {
        quantidade: tentativas,
        bloqueadoAte: tentativas >= 5 ? Date.now() + 60_000 : 0,
      });
      response.status(401).json({ message: 'Usuário ou senha inválidos.' });
      return;
    }
    tentativasLogin.delete(ip);
    const token = randomBytes(32).toString('base64url');
    sessoes.set(token, Date.now() + tokenLifetimeMs);
    response.set('Cache-Control', 'no-store').json({
      accessToken: token,
      tokenType: 'Bearer',
      expiresIn: tokenLifetimeMs / 1000,
    });
  });
  app.post('/api/auth/logout', exigirAutenticacao, (request, response) => {
    sessoes.delete(request.tokenBiblioteca);
    response.status(204).end();
  });
  app.use('/api/livros', exigirAutenticacao);
  app.get('/api/livros', (_request, response) => response.json(livros));
  app.get('/api/livros/:id', (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      response.status(400).json({ message: 'Identificador de livro inválido.' });
      return;
    }
    const livro = livros.find((item) => item.id === id);
    if (!livro) {
      response.status(404).json({ message: 'Livro não encontrado.' });
      return;
    }
    response.json(livro);
  });
  app.post('/api/livros', async (request, response) => {
    const erro = validarLivro(request.body);
    if (erro) {
      response.status(400).json({ message: erro });
      return;
    }
    const livro = await mutarBanco((lista) => {
      const novo = { ...request.body, id: Math.max(0, ...lista.map((item) => item.id)) + 1 };
      return { proximosLivros: [...lista, novo], valor: novo };
    });
    response.status(201).json(livro);
  });
  app.put('/api/livros/:id', async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      response.status(400).json({ message: 'Identificador de livro inválido.' });
      return;
    }
    const erro = validarLivro(request.body);
    if (erro) {
      response.status(400).json({ message: erro });
      return;
    }
    const livro = await mutarBanco((lista) => {
      if (!lista.some((item) => item.id === id)) return { proximosLivros: lista, valor: null };
      const atualizado = { ...request.body, id };
      return {
        proximosLivros: lista.map((item) => item.id === id ? atualizado : item),
        valor: atualizado,
      };
    });
    if (!livro) {
      response.status(404).json({ message: 'Livro não encontrado.' });
      return;
    }
    response.json(livro);
  });
  app.delete('/api/livros/:id', async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      response.status(400).json({ message: 'Identificador de livro inválido.' });
      return;
    }
    const removido = await mutarBanco((lista) => {
      if (!lista.some((item) => item.id === id)) return { proximosLivros: lista, valor: false };
      return { proximosLivros: lista.filter((item) => item.id !== id), valor: true };
    });
    if (!removido) {
      response.status(404).json({ message: 'Livro não encontrado.' });
      return;
    }
    response.status(204).end();
  });
  app.use('/api', (_request, response) => response.status(404).json({ message: 'Rota não encontrada.' }));
  app.use((error, _request, response, _next) => {
    console.error('Falha ao processar requisição da API:', error);
    response.status(error.status ?? 500).json({
      message: error.status && error.status < 500
        ? error.message
        : 'Erro interno ao acessar a biblioteca.',
    });
  });

  const server = createServer(app);
  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(port, '127.0.0.1', resolveListen);
  });
  console.log(`API de livros disponível em http://localhost:${port}/api/livros`);
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await startApiServer();
}
