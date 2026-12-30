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
    function mountConversation() {
        onChatMount({ element: body, header });
    }
    on(closeButton, 'click', () => close(true));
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
                document.querySelector('[aria-modal=true]:not([hidden]),dialog[open]')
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
            panel.dataset.floatingOpen = panel.id;
            window.dispatchEvent(new CustomEvent('floating-conversation-open', { detail: panel.id }));
            button.setAttribute('aria-expanded', 'true');
            mountConversation();
            closeButton.focus({ preventScroll: true });
        },
        destroy() { onChatMount(null); },
        hide() {
            panel.hidden = true;
            delete panel.dataset.floatingOpen;
            button.setAttribute('aria-expanded', 'false');
        },
    };
}
