from pathlib import Path
s=Path('app-v817.html').read_text()
s=s.replace('<meta name="viewport"', '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><meta name="viewport"',1)
s=s.replace('<main hidden>', '<aside style="margin:16px auto;padding:12px;max-width:770px;border:1px solid #b76e79;border-radius:12px"><b>Demonstração V8.17. Use só informações fictícias.</b><br>Abra este mesmo arquivo em duas abas do mesmo navegador. Entre como <code>inara@demo.invalid</code> em uma e <code>wigner@demo.invalid</code> na outra. Senha para ambas: <code>casamento-teste</code>.<br>Os testes ficam neste navegador. Esta prévia não se conecta ao Supabase.</aside><main hidden>',1)
s=s.replace('<script>','<script>\n'+Path('testes-v817/demo-api.js').read_text()+'\n</script>\n<script>',1)
for script in ('sync-v817.js','sync-ui-v817.js'):
 s=s.replace('<script src="'+script+'"></script>', '<script>\n'+Path(script).read_text()+'\n</script>')
import re
s=re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]*>', '', s)
Path('Meu-Casamento-V8.17-Demonstracao.html').write_text(s)
