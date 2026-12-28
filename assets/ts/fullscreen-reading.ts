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

    const keepPosition = (change: () => void) => {
        // Ignore the trailing lines of the preceding block near the top edge.
        const blocks = content.querySelectorAll('h2, h3, h4, p, li, figure, tr, pre, blockquote');
        const anchor = Array.from(blocks).find(el => {
            const rect = el.getBoundingClientRect();
            return rect.height > 0 && rect.top < window.innerHeight && (rect.top >= -1 || rect.bottom > 80);
        });
        const top = anchor?.getBoundingClientRect().top;

        change();
        if (anchor && top !== undefined) {
            window.scrollBy({ top: anchor.getBoundingClientRect().top - top, behavior: 'instant' });
        }
    };

    const widthPanel = setupReadingWidth(keepPosition);

    const setFullscreen = (enabled: boolean) => {
        const updateLayout = () => keepPosition(() => {
            document.body.classList.toggle('fullscreen-reading', enabled);
            button.classList.toggle('active', enabled);
            button.setAttribute('aria-pressed', String(enabled));
            button.title = enabled ? '退出全屏 (Esc)' : '全屏阅读';
        });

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
        // Let Escape dismiss the popover before leaving reading mode.
        if (widthPanel?.matches(':popover-open')) return;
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

function setupReadingWidth(keepPosition: (change: () => void) => void) {
    const container = document.querySelector<HTMLElement>('.main-container');
    const main = container?.querySelector<HTMLElement>('main.main');
    if (!container || !main || !('showPopover' in HTMLElement.prototype)) return;

    const trigger = document.createElement('button');
    trigger.id = 'reading-width-toggle';
    trigger.title = '调节正文宽度';
    trigger.setAttribute('aria-label', trigger.title);
    trigger.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M2 4v16M22 4v16M6 12h12M9 9l-3 3 3 3M15 9l3 3-3 3"/>
    </svg>`;

    const panel = document.createElement('div');
    panel.id = 'reading-width-panel';
    panel.popover = 'auto';
    trigger.popoverTargetElement = panel;
    panel.innerHTML = `<label for="reading-width">正文宽度</label>
        <output for="reading-width"></output>
        <input id="reading-width" type="range" autofocus>
        <button type="button">恢复默认</button>`;
    document.body.append(trigger, panel);

    const slider = panel.querySelector('input')!;
    const output = panel.querySelector('output')!;
    const key = 'StackReadingWidth';
    const apply = (width: number) => {
        if (width) container.style.setProperty('--reading-width', width + 'px');
        else container.style.removeProperty('--reading-width');
    };
    try {
        const saved = Number(localStorage.getItem(key));
        if (Number.isInteger(saved) && saved >= 280) apply(saved);
    } catch { /* Storage may be disabled. */ }

    const showWidth = () => {
        output.value = main.offsetWidth + ' px';
        slider.setAttribute('aria-valuetext', output.value);
    };
    const sync = () => {
        const sidebar = container.querySelector<HTMLElement>('.right-sidebar');
        const style = getComputedStyle(container);
        const available = container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
            - (sidebar?.offsetWidth ? sidebar.offsetWidth + parseFloat(style.columnGap) : 0);
        slider.max = String(Math.round(available));
        slider.min = String(Math.min(parseFloat(getComputedStyle(main).getPropertyValue('--reading-min-width')), Math.round(available)));
        slider.value = String(main.offsetWidth);
        showWidth();
    };
    const resize = new ResizeObserver(sync);
    panel.addEventListener('toggle', () => {
        if (panel.matches(':popover-open')) resize.observe(container);
        else resize.disconnect();
    });

    const save = (width: number) => {
        try {
            if (width) localStorage.setItem(key, String(width));
            else localStorage.removeItem(key);
        } catch { /* The current page still uses the selected width. */ }
    };
    slider.addEventListener('input', () => {
        keepPosition(() => apply(slider.valueAsNumber));
        showWidth();
    });
    slider.addEventListener('change', () => save(slider.valueAsNumber));
    panel.querySelector('button')!.addEventListener('click', () => {
        keepPosition(() => apply(0));
        save(0);
        sync();
    });
    return panel;
}
