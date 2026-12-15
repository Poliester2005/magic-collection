# Magic Collection

Catálogo de cartas de Magic: digite o nome ou fotografe a carta, escolha a versão e consulte a
coleção no PC ou no celular. Importa o CSV do ManaBox, mostra o valor da coleção, estatísticas e
uma vitrine com suas 6 cartas favoritas.

```
backend/    FastAPI + SQLite + OCR (RapidOCR) · catálogo local do Scryfall
frontend/   React + Vite
```

## Rodar (dois terminais)

**Backend** (Python 3.10+; no Windows dá para chamar o Python do venv sem ativá-lo):

```powershell
cd backend
python -m venv venv
venv\Scripts\python.exe -m pip install -r requirements.txt
venv\Scripts\python.exe -m uvicorn main:app --reload --host 0.0.0.0
```

**Front-end** (Node.js 18+):

```powershell
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`. No celular, na mesma rede, use o endereço **Network** que o Vite
mostra no terminal. O botão "Fotografar" abre a câmera nativa do celular, inclusive em HTTP.

## Catálogo (obrigatório, uma vez)

As buscas, os preços e as estatísticas usam um catálogo local.

1. Baixe o arquivo **Default Cards** em <https://scryfall.com/docs/api/bulk-data>
2. Coloque-o em `backend/` e rode:

```powershell
venv\Scripts\python.exe import_catalog.py
```

Rode de novo quando quiser atualizar cartas novas e preços (o Scryfall renova os preços todo dia).

## Estrutura do backend

| Arquivo | Função |
|---|---|
| `main.py` | Cria o app e registra as rotas |
| `config.py` | Caminho do banco (`cards.db`), CORS, rede |
| `db.py` | Modelos, sessão e acesso ao catálogo |
| `pricing.py` | Consulta de cartas e **a** regra de preço (foil, normal, estimado) |
| `ocr.py` | Leitura do nome da carta por foto |
| `routers/` | Rotas: `catalog`, `cards`, `importer`, `showcase`, `value` |
| `import_catalog.py` | Importa o bulk do Scryfall para o SQLite |

## Estrutura do front-end

| Pasta | Conteúdo |
|---|---|
| `src/App.jsx` | Abas (para criar uma nova, acrescente uma linha em `TABS`) |
| `src/components/` | Telas e peças reutilizáveis (`Sheet`, `Price`, `charts`, `StatGrid`…) |
| `src/lib/` | Lógica pura: filtros e estatísticas |
| `src/api.js` | Todas as chamadas ao backend |
| `src/money.js` | Formato de dinheiro e cotação do dólar |
| `src/constants.js`, `src/format.js`, `src/hooks.js` | Valores, formatadores e hooks compartilhados |

## Testes e formatação

```powershell
cd backend
venv\Scripts\python.exe -m pip install -r requirements-dev.txt
venv\Scripts\python.exe -m pytest        # testes da API
venv\Scripts\python.exe -m ruff check .  # lint
venv\Scripts\python.exe -m ruff format . # formatação

cd ..\frontend
npm run format                           # Prettier
```

## Limitações conhecidas

- O Scryfall só reconhece nomes em inglês
- O OCR pode errar: confira o nome antes de escolher a versão
- A importação do ManaBox define a quantidade de cada carta conforme o CSV: uma carta removida
  aqui volta se ainda estiver no ManaBox
- Cartas importadas por set e número (quando o ID do Scryfall do CSV não está no catálogo, como
  impressões em outros idiomas) entram sem preço e fora das estatísticas
