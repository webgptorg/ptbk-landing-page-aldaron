import s from './companion.module.css';

export function chatPanel({ host, button, on, close, locale, blocked, onChatMount }) {
    const en = locale === 'en';
    const panel = document.createElement('section');
    panel.className = s.panel;
    panel.id = 'promptbook-chat';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'hero-chat-title');
    panel.innerHTML = `
        <div class="${s.bar}">
            <span id="hero-chat-title" class="${s.srOnly}">${en ? 'Chat with Promptbook' : 'Chat s Promptbookem'}</span>
            <div class="${s.headerTools}"></div>
            <button type="button" aria-label="${en ? 'Close chat' : 'Zavřít chat'}"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M5 15 15 5"/></svg></button>
        </div>
        <div class="${s.body}"></div>`;
    host.append(panel);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    const body = panel.querySelector('.' + s.body);
    const header = panel.querySelector('.' + s.headerTools);
    const closeButton = panel.querySelector('button');
    const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)');
    function updateFullscreen() {
        const fullscreen = !panel.hidden && mobile.matches;
        document.documentElement.toggleAttribute('data-homepage-chat-fullscreen', fullscreen);
        if (fullscreen) {
            panel.setAttribute('aria-modal', 'true');
            if (window.visualViewport) {
                panel.style.setProperty('--chat-viewport-height', window.visualViewport.height + 'px');
                panel.style.setProperty('--chat-viewport-top', window.visualViewport.offsetTop + 'px');
            }
        } else {
            panel.removeAttribute('aria-modal');
            panel.style.removeProperty('--chat-viewport-height');
            panel.style.removeProperty('--chat-viewport-top');
        }
    }
    on(mobile, 'change', updateFullscreen);
    if (window.visualViewport) {
        on(window.visualViewport, 'resize', updateFullscreen);
        on(window.visualViewport, 'scroll', updateFullscreen);
    }
    on(panel, 'keydown', event => {
        if (!mobile.matches || event.key !== 'Tab' || document.querySelector('[aria-modal=true]:not([hidden]):not(#promptbook-chat),dialog[open]')) return;
        const focusable = [...panel.querySelectorAll('button:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]')].filter(el => el.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (!first) return;
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    function mountConversation() {
        onChatMount({ element: body, header });
    }
    // On the stage the keyboard launcher would cover the drawing after a tap.
    // Restore focus for keyboard users and for the visible corner button.
    on(closeButton, 'click', event => close(event.detail === 0 || !button.disabled));
    on(
        window,
        'keydown',
        (event) => {
            if (
                panel.hidden ||
                event.key !== 'Escape' ||
                event.defaultPrevented ||
                blocked() ||
                document.fullscreenElement ||
                document.querySelector('[aria-modal=true]:not([hidden]):not(#promptbook-chat),dialog[open]')
            )
                return;
            event.preventDefault();
            event.stopPropagation();
            close(true);
        },
        { capture: true },
    );
    // Match the site's floating conversation event. While the panel is open
    // the cookie prompt waits, without changing the consent selection.
    on(window, 'floating-conversation-open', (event) => {
        if (event.detail !== panel.id) close();
    });
    return {
        show() {
            panel.hidden = false;
            updateFullscreen();
            panel.dataset.floatingOpen = panel.id;
            window.dispatchEvent(new CustomEvent('floating-conversation-open', { detail: panel.id }));
            button.setAttribute('aria-expanded', 'true');
            mountConversation();
            closeButton.focus({ preventScroll: true });
        },
        destroy() { panel.hidden = true; updateFullscreen(); onChatMount(null); },
        hide() {
            panel.hidden = true;
            updateFullscreen();
            delete panel.dataset.floatingOpen;
            button.setAttribute('aria-expanded', 'false');
        },
    };
}
