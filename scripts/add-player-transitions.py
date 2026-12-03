from pathlib import Path

path = Path('index.html')
text = path.read_text(encoding='utf-8')
marker = "    $('ptoggle').addEventListener('click', () => {"

if 'const openGameWithoutTransition = openGame;' in text:
    print('Animazioni già presenti, nessuna modifica necessaria.')
    raise SystemExit(0)

if marker not in text:
    raise SystemExit('Punto di inserimento non trovato in index.html')

code = r'''    /* Transizione cinematografica tra catalogo e player.
     * Web Animations API: fluida su PC, senza dipendenze e con fallback immediato.
     */
    const openGameWithoutTransition = openGame;
    const closeGameWithoutTransition = closeGame;
    let playerTransition = null;
    let playerIsClosing = false;

    openGame = function(game) {
      playerIsClosing = false;
      if (playerTransition) playerTransition.cancel();
      openGameWithoutTransition(game);

      const player = $('player');
      const frameWrap = player.querySelector('.frame-wrap');
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      playerTransition = player.animate([
        { opacity: 0, transform: 'scale(0.965) translateY(18px)', filter: 'blur(10px)' },
        { opacity: 1, transform: 'scale(1) translateY(0)', filter: 'blur(0)' }
      ], {
        duration: 460,
        easing: 'cubic-bezier(.16, 1, .3, 1)',
        fill: 'both'
      });

      frameWrap.animate([
        { clipPath: 'inset(7% 5% 7% 5% round 30px)' },
        { clipPath: 'inset(0 0 0 0 round 0)' }
      ], {
        duration: 560,
        easing: 'cubic-bezier(.16, 1, .3, 1)',
        fill: 'both'
      });

      playerTransition.finished.finally(() => {
        playerTransition = null;
        player.getAnimations().forEach(a => a.cancel());
        frameWrap.getAnimations().forEach(a => a.cancel());
      });
    };

    closeGame = function() {
      const player = $('player');
      if (player.hidden || playerIsClosing) return;

      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        closeGameWithoutTransition();
        return;
      }

      playerIsClosing = true;
      if (playerTransition) playerTransition.cancel();
      setDockOpen(false);

      playerTransition = player.animate([
        { opacity: 1, transform: 'scale(1) translateY(0)', filter: 'blur(0)' },
        { opacity: 0, transform: 'scale(0.97) translateY(22px)', filter: 'blur(9px)' }
      ], {
        duration: 330,
        easing: 'cubic-bezier(.4, 0, 1, 1)',
        fill: 'both'
      });

      playerTransition.finished.then(() => {
        playerTransition = null;
        playerIsClosing = false;
        player.getAnimations().forEach(a => a.cancel());
        closeGameWithoutTransition();
      }).catch(() => {
        playerTransition = null;
        playerIsClosing = false;
        closeGameWithoutTransition();
      });
    };

'''

text = text.replace(marker, code + marker, 1)
path.write_text(text, encoding='utf-8')
print('Animazioni del player aggiunte a index.html')
