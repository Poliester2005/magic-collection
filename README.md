# Magic Collection

Catálogo de cartas de Magic: digite o nome ou fotografe a carta, escolha a versão e consulte a coleção no PC ou no celular.

- `backend/`: FastAPI + SQLite + OCR (RapidOCR) + API do Scryfall
- `frontend/`: React + Vite

## Rodar (dois terminais)

**Backend** (Python 3.10+, sem precisar ativar o venv):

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

Abra `http://localhost:5173`. No celular, na mesma rede, use o endereço **Network** que o Vite mostra no terminal. O botão "Fotografar" abre a câmera nativa do celular, inclusive em HTTP.

Para manter a coleção que você já tem, copie o `cards.db` antigo para `backend/`.

## Limitações

- O Scryfall só reconhece nomes em inglês
- O OCR pode errar: confira o nome antes de escolher a versão
- Ainda não há edição nem remoção de cartas
- Se a rede da empresa bloquear `api.scryfall.com`, o backend mostra o erro na tela
