"""Configuração central do backend."""

import os
import ssl
from pathlib import Path

# O banco fica ao lado do código (e não na pasta de onde o servidor foi iniciado).
# MAGIC_DB permite apontar para outro arquivo, por exemplo nos testes.
DB_PATH = Path(os.environ.get("MAGIC_DB", Path(__file__).parent / "cards.db"))
DB_URL = f"sqlite:///{DB_PATH.as_posix()}"

# O front fala com o backend pelo proxy do Vite (mesma origem), então CORS quase
# não é usado. Liberamos só localhost e redes privadas, para testar do celular.
CORS_ORIGIN_REGEX = r"https?://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?"

HTTP_HEADERS = {"User-Agent": "MagicCollection/1.0", "Accept": "application/json"}

ARCHIDEKT_API = "https://archidekt.com/api"

try:  # usa os certificados do Windows (proxy de redes corporativas)
    import truststore

    SSL_CTX = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
except ImportError:
    SSL_CTX = True
