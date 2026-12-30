import s from './companion.module.css';

// Guided questions use the same examples and transcripts as the carousel.
// Nothing typed or selected by the visitor is sent to a chat service.
const csQuestions = {
    '01': 'Kde najdu chybějící doklady?',
    '02': 'Kdo zapíše dohodu z hovoru?',
    '03': 'Co se změnilo v dotační výzvě?',
    '04': 'Jak poznám obchodní příležitost?',
    '05': 'Co se skrývá za růstem tržeb?',
    '06': 'Co když nejde stáhnout katalog?',
    '07': 'Kdo připraví titulky k videu?',
    '08': 'Jak poznám, že v dodávce něco chybí?',
    '09': 'Co když se na faktuře změní účet?',
    10: 'Jak roztřídit e-maily od zákazníků?',
    11: 'Kde najdu adresu pro doručení?',
    12: 'Co se změnilo v servisním návodu?',
    13: 'Co když se zásilka zpozdí?',
    14: 'Jak ohlídat, že nabídka sedí?',
    15: 'Jak sladit e-shop se skladem?',
    16: 'Jak usnadnit nástup do týmu?',
    17: 'Stihneme vyrobit šest stolů navíc?',
};

const enQuestions = {
    '01': 'Where can I find missing receipts?',
    '02': 'Who records what we agreed on a call?',
    '03': 'What changed in the grant rules?',
    '04': 'How can I spot a sales opportunity?',
    '05': 'What’s driving revenue growth?',
    '06': 'What if the catalogue link is broken?',
    '07': 'Who can add subtitles to a video?',
    '08': 'How do I spot missing items in a delivery?',
    '09': 'What if an invoice lists a new bank account?',
    10: 'How can I sort customer emails?',
    11: 'Where can I find the delivery address?',
    12: 'What changed in the service manual?',
    13: 'What if a shipment is late?',
    14: 'How can I check a quote against the deal?',
    15: 'How do I keep my store in sync with inventory?',
    16: 'How can I help a new hire get started?',
    17: 'Can we make six extra tables on time?',
};

export function chatPanel({ host, button, on, story, close, play, stories, locale, blocked }) {
    const en = locale === 'en';
    const questions = en ? enQuestions : csQuestions;
    const panel = document.createElement('section');
    panel.className = s.panel;
    panel.id = 'promptbook-chat';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'hero-chat-title');
    panel.innerHTML = `
        <div class="${s.bar}">
            <strong id="hero-chat-title">Promptbook</strong>
            <button type="button" aria-label="${en ? 'Close chat' : 'Zavřít chat'}"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M5 15 15 5"/></svg></button>
        </div>
        <div class="${s.body}"></div>`;
    host.append(panel);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', 'false');
    const body = panel.querySelector('.' + s.body);
    const option = (text, action, style) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = style;
        el.textContent = text;
        el.onclick = action;
        return el;
    };
    function message(text, style = s.answer) {
        const el = document.createElement('p');
        el.className = style;
        el.textContent = text;
        return el;
    }
    function choices() {
        const first = story()?.film;
        const films = [...new Set([first, '10', '09', '08'])].filter(Boolean).slice(0, 3);
        const options = films.map((id) => {
            const item = stories.find((item) => item.film === id);
            return option(questions[id], () => answer(item), s.choice);
        });
        body.replaceChildren(
            message(en ? 'Hello, what would you like to know?' : 'Dobrý den, co Vás zajímá?'),
            ...options,
        );
        body.scrollTop = 0;
        options[0].focus({ preventScroll: true });
    }
    function answer(item) {
        const prompt = message(questions[item.film], s.question);
        const reply = message(item.synopsis);
        reply.tabIndex = -1;
        const watch = option(
            (en ? 'Play example · ' : 'Přehrát ukázku · ') + item.duration,
            () => {
                close();
                play(item);
            },
            s.watch,
        );
        watch.setAttribute('aria-label', item.label);
        const actions = document.createElement('div');
        actions.className = s.actions;
        actions.append(watch, option(en ? 'Another question' : 'Jiný dotaz', choices, s.back));
        body.replaceChildren(prompt, reply, actions);
        body.scrollTop = 0;
        reply.focus({ preventScroll: true });
    }
    on(panel.querySelector('button'), 'click', () => close(true));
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
            choices();
        },
        hide() {
            panel.hidden = true;
            delete panel.dataset.floatingOpen;
            button.setAttribute('aria-expanded', 'false');
        },
    };
}
