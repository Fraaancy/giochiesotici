from pathlib import Path

path = Path('index.html')
text = path.read_text(encoding='utf-8')

css_marker = "    iframe {\n      position: relative;"
css = r'''    /* Schermata di caricamento separata dall'iframe: resta fluida mentre il gioco si avvia. */
    .frame-loader {
      z-index: 3;
      overflow: hidden;
      opacity: 1;
      visibility: visible;
      transition: opacity 0.28s ease, visibility 0.28s ease;
      background:
        radial-gradient(680px 420px at 50% 44%, rgba(99, 102, 241, 0.22), transparent 68%),
        #05070e;
    }

    .frame-loader.is-hidden {
      opacity: 0;
      visibility: hidden;
    }

    .loading-card {
      display: grid;
      justify-items: center;
      gap: 14px;
      min-width: min(320px, calc(100vw - 40px));
      padding: 28px 30px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 26px;
      background: rgba(13, 17, 38, 0.78);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.18),
        0 24px 70px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(18px) saturate(150%);
      -webkit-backdrop-filter: blur(18px) saturate(150%);
      text-align: center;
    }

    .loading-spinner {
      width: 42px;
      height: 42px;
      border: 3px solid rgba(255, 255, 255, 0.16);
      border-top-color: #a5b4fc;
      border-right-color: #f472b6;
      border-radius: 50%;
      animation: playerSpin 0.8s linear infinite;
      box-shadow: 0 0 26px rgba(99, 102, 241, 0.25);
    }

    .loading-card strong {
      font-family: var(--disp);
      font-size: 1.05rem;
      color: #fff;
    }

    .loading-card span {
      max-width: 30ch;
      color: var(--muted);
      font-size: 0.84rem;
    }

    @keyframes playerSpin { to { transform: rotate(360deg); } }

    #frame {
      opacity: 0;
      transition: opacity 0.24s ease;
    }

    #player.is-ready #frame { opacity: 1; }

'''

if '.loading-card {' not in text:
    if css_marker not in text:
        raise SystemExit('Punto CSS non trovato')
    text = text.replace(css_marker, css + css_marker, 1)

old_loader = '      <div class="frame-loader">Caricamento del gioco...</div>'
new_loader = '''      <div class="frame-loader" role="status" aria-live="polite">
        <div class="loading-card">
          <div class="loading-spinner" aria-hidden="true"></div>
          <strong id="loading-title">Caricamento del gioco</strong>
          <span>Sto preparando tutto. Il gioco partirà appena è pronto.</span>
        </div>
      </div>'''
if old_loader in text:
    text = text.replace(old_loader, new_loader, 1)
elif 'id="loading-title"' not in text:
    raise SystemExit('Loader HTML non trovato')

start = text.find('    /* Transizione cinematografica tra catalogo e player.')
end_marker = "    $('ptoggle').addEventListener('click', () => {"
end = text.find(end_marker, start)
if start == -1 or end == -1:
    raise SystemExit('Blocco animazioni non trovato')

new_js = r'''    /*
     * La transizione anima solo un overlay leggero. L'iframe viene mostrato dopo il suo
     * evento load, così il lavoro pesante del gioco non interrompe l'animazione iniziale.
     */
    const openGameWithoutTransition = openGame;
    const closeGameWithoutTransition = closeGame;
    let playerTransition = null;
    let playerIsClosing = false;
    let playerLoadToken = 0;
    let loaderSafetyTimer = 0;

    function cancelPlayerTransition() {
      if (playerTransition) {
        playerTransition.cancel();
        playerTransition = null;
      }
    }

    function showPlayerLoader(game) {
      const player = $('player');
      const loader = player.querySelector('.frame-loader');
      const title = $('loading-title');
      player.classList.remove('is-ready');
      loader.classList.remove('is-hidden');
      if (title) title.textContent = game?.titolo ? `Caricamento di ${game.titolo}` : 'Caricamento del gioco';
    }

    function revealLoadedGame(token) {
      if (token !== playerLoadToken || $('player').hidden || playerIsClosing) return;
      clearTimeout(loaderSafetyTimer);
      const player = $('player');
      const loader = player.querySelector('.frame-loader');
      player.classList.add('is-ready');
      loader.classList.add('is-hidden');
    }

    openGame = function(game) {
      if (!game) return;
      playerIsClosing = false;
      cancelPlayerTransition();
      const token = ++playerLoadToken;

      openGameWithoutTransition(game);
      showPlayerLoader(game);

      // Se un gioco non emette correttamente load, non lascia il visitatore bloccato.
      clearTimeout(loaderSafetyTimer);
      loaderSafetyTimer = setTimeout(() => revealLoadedGame(token), 8000);

      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const loaderCard = $('player').querySelector('.loading-card');
      playerTransition = loaderCard.animate([
        { opacity: 0, transform: 'translateY(14px) scale(0.97)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' }
      ], {
        duration: 260,
        easing: 'cubic-bezier(.16, 1, .3, 1)',
        fill: 'both'
      });
      playerTransition.finished.catch(() => {}).finally(() => {
        if (playerTransition) playerTransition.cancel();
        playerTransition = null;
      });
    };

    closeGame = function() {
      const player = $('player');
      if (player.hidden || playerIsClosing) return;

      playerIsClosing = true;
      ++playerLoadToken;
      clearTimeout(loaderSafetyTimer);
      cancelPlayerTransition();
      setDockOpen(false);

      const finishClose = () => {
        cancelPlayerTransition();
        playerIsClosing = false;
        player.classList.remove('is-ready');
        player.querySelector('.frame-loader').classList.remove('is-hidden');
        closeGameWithoutTransition();
      };

      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finishClose();
        return;
      }

      // Niente blur o clip-path: opacity + transform restano sulla GPU e non fanno scattare l'iframe.
      playerTransition = player.animate([
        { opacity: 1, transform: 'translateY(0) scale(1)' },
        { opacity: 0, transform: 'translateY(12px) scale(0.985)' }
      ], {
        duration: 220,
        easing: 'cubic-bezier(.4, 0, 1, 1)',
        fill: 'both'
      });
      playerTransition.finished.then(finishClose).catch(finishClose);
    };

'''
text = text[:start] + new_js + text[end:]

old_frame_load = "    $('frame').addEventListener('load', () => {\n      makeFullBleed($('frame'));\n    });"
new_frame_load = "    $('frame').addEventListener('load', () => {\n      makeFullBleed($('frame'));\n      revealLoadedGame(playerLoadToken);\n    });"
if old_frame_load in text:
    text = text.replace(old_frame_load, new_frame_load, 1)
elif 'revealLoadedGame(playerLoadToken);' not in text:
    raise SystemExit('Listener load iframe non trovato')

path.write_text(text, encoding='utf-8')
print('Transizione di caricamento fluida applicata a index.html')
