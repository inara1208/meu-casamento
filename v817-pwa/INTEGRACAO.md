# Instalação de teste da V8.17

Acrescente a `app-v817.html`, no cabeçalho (dentro de `<head>`, caso já exista) antes do bloco de estilos:

```html
<link rel="manifest" href="./v817-pwa/manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="./v817-pwa/icon-180.png">
<meta name="apple-mobile-web-app-title" content="Casamento Teste">
```

Mantenha o `theme-color` existente. Publique os arquivos do manifesto e dos ícones junto a `app-v817.html` no mesmo host HTTPS. O manifesto tem escopo restrito à URL da V8.17; não altera a aplicação V8.16 nem a recuperação de senha.

- **iPhone (Safari):** Compartilhar → Adicionar à Tela de Início → Abrir como App da Web (se aparecer) → Adicionar.
- **Android (Chrome):** menu ⋮ → Instalar aplicativo ou Adicionar à tela inicial.
- **Notebook (Chrome/Edge):** opção de instalação na barra de endereço ou no menu do navegador.

A versão de teste não usa service worker ou cache offline próprio. A instalação pelo menu é compatível com Chromium moderno sem service worker; a presença de um botão automático não é requisito. Não há interceptação de chamadas à nuvem, de fotos particulares nem de navegações para login/recuperação. Este pacote não permite iniciar o app sem rede. Valide a instalação e a abertura da versão certa nos aparelhos reais após publicar.

Referências: [Chrome: critérios de instalação](https://developer.chrome.com/blog/update-install-criteria), [Apple: adicionar site à Tela de Início](https://support.apple.com/guide/iphone/iphea86e5236/ios).
