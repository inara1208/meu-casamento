"""Gera um app isolado, sem chaves administrativas e sem URL da produção."""
import argparse
import json
from pathlib import Path
import re
import shutil
from urllib.parse import urlsplit

p = argparse.ArgumentParser()
p.add_argument("--destino", required=True, type=Path)
p.add_argument("--api", default="https://mc818-local.invalid")
p.add_argument("--publica", default="chave-ficticia")
p.add_argument("--retorno", default="https://mc818-local.invalid/index.html")
args = p.parse_args()
origem = Path(__file__).resolve().parents[1]
prod = "qxkxsgjtgapqzfewzflz"
if prod in args.api.lower():
    p.error("O ambiente de homologação não pode usar o Supabase principal.")
if args.api != "https://mc818-local.invalid":
    if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", args.api):
        p.error("Informe uma URL HTTPS de projeto Supabase, sem caminho.")
    if not re.fullmatch(r"sb_publishable_[a-zA-Z0-9_-]+", args.publica):
        p.error("Informe apenas a chave pública sb_publishable_ do ambiente de teste.")
    retorno = urlsplit(args.retorno)
    if retorno.scheme != "https" or not retorno.hostname or not retorno.path.endswith("/index.html") or retorno.fragment or retorno.query or retorno.username:
        p.error("Informe a URL HTTPS exata do index.html de homologação.")
    if retorno.hostname.lower() == "inara1208.github.io" and not retorno.path.startswith("/meu-casamento/homologacao/"):
        p.error("A URL de retorno não pode apontar para o Meu Casamento principal.")
elif args.publica != "chave-ficticia":
    p.error("Não use chaves reais em modo local.")
html = (origem / "app-v817.html").read_text(encoding="utf-8")
html = re.sub(r"const api='[^']+', pub='[^']+';", "const api="+json.dumps(args.api)+", pub="+json.dumps(args.publica)+";", html, count=1)
html = html.replace(f"https://{prod}.supabase.co", args.api)
html = html.replace("https://inara1208.github.io/meu-casamento/", args.retorno)
html = html.replace("V8.17 teste","V8.18 homologação")
# A homologação não replica os nomes nem a data exibida da festa real.
html = html.replace("Wigner &amp; Inara","Casal de teste").replace("20 de novembro de 2027","Data de exemplo").replace("new Date(2027,10,20)","new Date(2028,9,14)")
html = html.replace('<main hidden>', '<p role="note" style="text-align:center">Homologação V8.18. Use apenas contas e dados de teste.</p><main hidden>',1)
html = html.replace("</html>",'<script src="pastas-privadas.js"></script>\n</html>')
assert prod not in html
out = args.destino.resolve()
out.mkdir(parents=True, exist_ok=True)
(out / "index.html").write_text(html, encoding="utf-8")
for f in ("sync-v817.js","sync-ui-v817.js"):
    shutil.copyfile(origem/f,out/f)
shutil.copyfile(origem/"etapa-v818"/"pastas-privadas.js",out/"pastas-privadas.js")
icons=out/"v817-pwa"
icons.mkdir(exist_ok=True)
for f in ("icon-180.png","icon-192.png","icon-512.png"):
    shutil.copyfile(origem/"v817-pwa"/f,icons/f)
manifest=json.loads((origem/"v817-pwa"/"manifest.webmanifest").read_text())
manifest.update(id=urlsplit(args.retorno).path,start_url="../index.html",scope="../",name="Meu Casamento Homologação",short_name="Casamento Teste")
(icons/"manifest.webmanifest").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
