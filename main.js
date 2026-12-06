// Ser Essência — interações do site (sem bibliotecas externas)
(function () {
  const header = document.querySelector('.menu-barra');
  const toggle = document.querySelector('.menu-botao');

  // Sombra na barra do menu quando fica presa no topo
  if (header) {
    const onScroll = () => header.classList.toggle('scrolled', header.getBoundingClientRect().top <= 0 && window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Menu no telemóvel (só existe em algumas páginas)
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    });
    document.querySelectorAll('.menu a').forEach((a) =>
      a.addEventListener('click', () => {
        document.body.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
      })
    );
  }

  // Elementos aparecem suavemente ao entrar no ecrã.
  // A classe "js" só é posta aqui: se este código falhar, nada fica escondido.
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('visible'));
  }

  // Mapa do Google só carrega com o clique (evita cookies de terceiros)
  const mapBtn = document.querySelector('[data-load-map]');
  if (mapBtn) {
    mapBtn.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src =
        'https://www.google.com/maps?q=Rua+Teresa+Gomes+22,+2725-177+Algueir%C3%A3o-Mem+Martins&output=embed';
      iframe.title = 'Mapa: Ser Essência, Rua Teresa Gomes 22, Algueirão-Mem Martins';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      document.getElementById('mapa').replaceChildren(iframe);
    });
  }

  // Fotos a passar sozinhas (onde existir data-slideshow)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-slideshow]').forEach((box) => {
    const slides = [...box.querySelectorAll('.slide')];
    const dots = box.querySelector('.dots');
    if (slides.length < 2 || !dots) return;
    let current = 0;
    let timer;
    const go = (k) => {
      slides[current].classList.remove('on');
      dots.children[current].classList.remove('on');
      current = k;
      slides[current].classList.add('on');
      dots.children[current].classList.add('on');
    };
    const restart = () => {
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(() => go((current + 1) % slides.length), 4500);
    };
    slides.forEach((_, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Imagem ' + (k + 1));
      b.addEventListener('click', () => { go(k); restart(); });
      dots.appendChild(b);
    });
    dots.children[0].classList.add('on');

    // Setas anterior / seguinte
    const arrow = (dir) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'arrow ' + (dir < 0 ? 'prev' : 'next');
      b.setAttribute('aria-label', dir < 0 ? 'Imagem anterior' : 'Imagem seguinte');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
        (dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>';
      b.addEventListener('click', () => { go((current + dir + slides.length) % slides.length); restart(); });
      box.appendChild(b);
    };
    arrow(-1);
    arrow(1);
    restart();
  });

  // Dados editáveis no painel da Carla (dados.json): preços, horário, ERS e aviso.
  // Se o ficheiro não carregar (ex.: página aberta com duplo clique), fica o texto que está no HTML.
  const dadosUrl = (document.querySelector('meta[name="dados"]') || {}).content || 'dados.json';
  const formatar = (v, f) => {
    if (f === 'euro' && v !== '' && !isNaN(v)) return Number(v).toLocaleString('pt-PT') + ' €';
    if (f === 'data' && /^\d{4}-\d{2}-\d{2}/.test(v)) { const [a, m, d] = String(v).slice(0, 10).split('-'); return d + '/' + m + '/' + a; }
    return String(v);
  };
  fetch(dadosUrl, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((dados) => {
      if (!dados) return;
      const ler = (caminho) => caminho.split('.').reduce((o, k) => (o == null ? undefined : o[k]), dados);
      document.querySelectorAll('[data-campo]').forEach((el) => {
        const v = ler(el.dataset.campo);
        const bloco = el.closest('[data-se-vazio]');
        // O painel apaga do ficheiro os campos que ficam vazios: em falta = vazio.
        if (v === undefined || v === null || String(v).trim() === '') {
          if (bloco) bloco.hidden = true;
          return;
        }
        el.textContent = formatar(v, el.dataset.formato);
        el.classList.remove('todo');
        if (bloco) bloco.hidden = false;
      });

      // Fotografias (caminhos relativos ao dados.json)
      const base = new URL(dadosUrl, location.href);
      const foto = (caminho) => new URL(String(caminho).replace(/^\/+/, ''), base).href;
      document.querySelectorAll('img[data-foto]').forEach((img) => {
        const v = ler(img.dataset.foto);
        if (v) img.src = foto(v);
      });
      document.querySelectorAll('[data-foto-caixa]').forEach((caixa) => {
        const v = ler(caixa.dataset.fotoCaixa);
        if (!v) return;
        const img = document.createElement('img');
        img.src = foto(v);
        img.alt = caixa.dataset.alt || '';
        caixa.replaceChildren(img);
      });
      document.querySelectorAll('[data-galeria]').forEach((grelha) => {
        const lista = (ler(grelha.dataset.galeria) || []).filter((f) => f && f.imagem);
        if (!lista.length) return;
        grelha.replaceChildren(...lista.map((f) => {
          const caixa = document.createElement('div');
          caixa.className = 'photo';
          const img = document.createElement('img');
          img.src = foto(f.imagem);
          img.alt = f.descricao || '';
          img.loading = 'lazy';
          caixa.appendChild(img);
          return caixa;
        }));
      });
      acertarGaleria();
    })
    .catch(() => {});

  // Galeria com qualquer número de fotos: a última estica até ao fim da linha, para não ficarem buracos.
  // (A 1.ª foto ocupa 2×2 células; as outras ocupam 1.)
  function acertarGaleria() {
    document.querySelectorAll('.gallery-grid').forEach((g) => {
      const fotos = g.children;
      if (!fotos.length) return;
      [...fotos].forEach((f) => (f.style.gridColumn = ''));
      if (getComputedStyle(g).display !== 'grid') return; // galeria em colunas: não precisa de acerto
      const colunas = getComputedStyle(g).gridTemplateColumns.split(' ').length;
      const resto = (4 + fotos.length - 1) % colunas;
      if (fotos.length > 1 && resto) fotos[fotos.length - 1].style.gridColumn = 'span ' + (colunas - resto + 1);
    });
  }
  acertarGaleria();
  window.addEventListener('resize', acertarGaleria, { passive: true });

  // Fotos em grande: clicar numa foto da galeria (ou com data-ampliar) abre-a em ecrã inteiro.
  const caixaFoto = document.createElement('dialog');
  caixaFoto.className = 'lightbox';
  caixaFoto.setAttribute('aria-label', 'Fotografia em grande');
  caixaFoto.innerHTML =
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<span class="lb-conta"></span>' +
    '<button type="button" class="lb-fechar" aria-label="Fechar">×</button>' +
    '<button type="button" class="lb-ant" aria-label="Foto anterior">‹</button>' +
    '<button type="button" class="lb-seg" aria-label="Foto seguinte">›</button>';
  document.body.appendChild(caixaFoto);
  const lbImg = caixaFoto.querySelector('img');
  const lbLegenda = caixaFoto.querySelector('figcaption');
  const lbConta = caixaFoto.querySelector('.lb-conta');
  let lbLista = [];
  let lbPos = 0;
  const lbMostrar = (i) => {
    lbPos = (i + lbLista.length) % lbLista.length;
    const f = lbLista[lbPos];
    lbImg.src = f.currentSrc || f.src;
    lbImg.alt = f.alt;
    lbLegenda.textContent = f.alt;
    lbConta.textContent = lbLista.length > 1 ? lbPos + 1 + ' / ' + lbLista.length : '';
    caixaFoto.classList.toggle('so-uma', lbLista.length < 2);
  };
  document.addEventListener('click', (e) => {
    const img = e.target.closest('.gallery-grid img, img[data-ampliar]');
    if (!img || typeof caixaFoto.showModal !== 'function') return;
    const grupo = img.closest('.gallery-grid');
    lbLista = grupo ? [...grupo.querySelectorAll('img')] : [img];
    lbMostrar(lbLista.indexOf(img));
    caixaFoto.showModal();
  });
  caixaFoto.querySelector('.lb-fechar').addEventListener('click', () => caixaFoto.close());
  caixaFoto.querySelector('.lb-ant').addEventListener('click', () => lbMostrar(lbPos - 1));
  caixaFoto.querySelector('.lb-seg').addEventListener('click', () => lbMostrar(lbPos + 1));
  caixaFoto.addEventListener('click', (e) => { if (e.target === caixaFoto) caixaFoto.close(); });
  caixaFoto.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') lbMostrar(lbPos - 1);
    if (e.key === 'ArrowRight') lbMostrar(lbPos + 1);
  });
  let lbX = null; // deslizar o dedo no telemóvel
  caixaFoto.addEventListener('touchstart', (e) => { lbX = e.touches[0].clientX; }, { passive: true });
  caixaFoto.addEventListener('touchend', (e) => {
    if (lbX === null) return;
    const dx = e.changedTouches[0].clientX - lbX;
    if (Math.abs(dx) > 50 && lbLista.length > 1) lbMostrar(lbPos + (dx < 0 ? 1 : -1));
    lbX = null;
  });

  // Ano atual no rodapé
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
