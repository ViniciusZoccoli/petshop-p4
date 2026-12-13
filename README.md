# petshop

API REST para gerenciar registros de pet shop em memória (Node.js, sem dependências).

## Executar

```bash
npm start        # http://localhost:3000 (porta via variável PORT)
npm test
```

## Endpoints

| Método | Rota         | Descrição                  | Sucesso |
|--------|--------------|----------------------------|---------|
| GET    | `/pets`      | Lista todos os registros   | 200     |
| GET    | `/pets/:id`  | Busca um registro          | 200     |
| POST   | `/pets`      | Cadastra um registro       | 201     |
| PUT    | `/pets/:id`  | Edita um registro          | 200     |
| DELETE | `/pets/:id`  | Exclui um registro         | 204     |

Corpo (POST/PUT):

```json
{ "nome": "Bidu", "especie": "Cão", "tutor": "Ana" }
```

Todos os campos são obrigatórios e não podem ser vazios ou só espaços (são salvos sem espaços nas pontas).
Erros: `400` dados/JSON inválidos, `404` registro ou rota inexistente, `405` método não permitido.

Os dados ficam em memória e são perdidos ao reiniciar o servidor.
