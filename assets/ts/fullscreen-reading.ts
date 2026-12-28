/** Fullscreen reading keeps the article and its table of contents. */
export function setupFullscreenReading() {
    const article = document.querySelector('.article-page .main-article');
    const content = article?.querySelector('.article-content');
    if (!article || !content) return;

    // Create fullscreen toggle button
    const button = document.createElement('button');
    button.id = 'fullscreen-reading-toggle';
    button.setAttribute('aria-label', '全屏阅读');
    button.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
    </svg>`;
    button.title = '全屏阅读';
    button.setAttribute('aria-pressed', 'false');

    article.appendChild(button);

    const setFullscreen = (enabled: boolean) => {
        // Ignore the trailing lines of the preceding block near the top edge.
        const blocks = content.querySelectorAll('h2, h3, h4, p, li, figure, tr, pre, blockquote');
        const anchor = Array.from(blocks).find(el => {
            const rect = el.getBoundingClientRect();
            return rect.height > 0 && rect.top < window.innerHeight && (rect.top >= -1 || rect.bottom > 80);
        });
        const top = anchor?.getBoundingClientRect().top;

        const updateLayout = () => {
            document.body.classList.toggle('fullscreen-reading', enabled);
            button.classList.toggle('active', enabled);
            button.setAttribute('aria-pressed', String(enabled));
            button.title = enabled ? '退出全屏 (Esc)' : '全屏阅读';

            if (anchor && top !== undefined) {
                window.scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' });
            }
        };

        if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            document.startViewTransition(updateLayout);
        } else {
            updateLayout();
        }
    };

    button.addEventListener('click', () => {
        setFullscreen(!document.body.classList.contains('fullscreen-reading'));
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !event.defaultPrevented && document.body.classList.contains('fullscreen-reading')) {
            setFullscreen(false);
        }
    });

    // Show/hide toggle button based on scroll position
    const updateButtonVisibility = () => {
        const scrollY = window.scrollY;
        if (scrollY > 300) {
            button.classList.add('visible');
        } else {
            button.classList.remove('visible');
        }
    };

    window.addEventListener('scroll', updateButtonVisibility, { passive: true });
    updateButtonVisibility();
}
