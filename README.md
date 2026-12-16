# Laboratório Cavalcanti Orsi — site institucional

Conceito: **Science Meets Humanity**. HTML5, CSS3, JavaScript, GSAP + ScrollTrigger, Three.js e Lenis (sem frameworks).
Bibliotecas e fonte (Manrope) ficam em `assets/`, sem dependência de CDN.

## Estrutura
- `splash.html` (abertura animada que segue sozinha para o `index.html`)
- `index.html`, `style.css`, `script.js`
- `assets/logo-mark.png` (emblema extraído do logotipo enviado)
- `assets/img/` fotografias provisórias (renderizações 3D, para substituir por fotos reais)
- `assets/fonts/` e `assets/vendor/`

## Como visualizar
Abra `splash.html` (abertura) ou `index.html` (site direto) no navegador, ou sirva a pasta (`python3 -m http.server`).
Para a abertura ser a primeira página do domínio, renomeie `index.html` para `site.html`, `splash.html` para `index.html` e troque `index.html` por `site.html` dentro do (agora) `index.html`.

## Conteúdo provisório (substituir pelos dados reais do laboratório)
Todos os textos abaixo foram escritos como exemplo para a apresentação:
- História: 1969 e os marcos "Anos 1980", "Anos 2000" e "Hoje"
- Exames listados em cada uma das 12 áreas
- Orientações de preparo (5 categorias)
- Horários (seg a sex 6h30–17h, sáb 7h–11h) e número do WhatsApp (igual ao telefone fixo)
- Textos dos quadrantes Tecnologia e Precisão
- Fotografias em `assets/img/` e suas legendas (em `index.html`)
- Domínio e imagem de compartilhamento (`canonical`, Open Graph)
- Logotipo oficial em alta resolução (ou SVG), para reavaliar as cores da paleta
