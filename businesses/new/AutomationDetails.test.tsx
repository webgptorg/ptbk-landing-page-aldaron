// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AutomationDetails } from './AutomationDetails';

const originalUrl = window.location.href;
const originalScroll = HTMLElement.prototype.scrollIntoView;

afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', originalUrl);
    HTMLElement.prototype.scrollIntoView = originalScroll;
});

describe('shared automation preview', () => {
    it('opens the IT section on reload when the browser only restored the scroll position', () => {
        window.history.replaceState(null, '', '/cs/automatizace#it');
        HTMLElement.prototype.scrollIntoView = vi.fn();
        const { container } = render(<AutomationDetails id="it" points={[]} title="Pro IT">Obsah</AutomationDetails>);
        expect(container.querySelector('details')?.open).toBe(true);
        expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('opens a shared comparison without expanding the technical section', () => {
        window.history.replaceState(null, '', '/cs/automatizace#vs');
        HTMLElement.prototype.scrollIntoView = vi.fn();
        const { container } = render(<>
            <AutomationDetails id="it" title="Pro IT" points={[]}>Obsah</AutomationDetails>
            <AutomationDetails id="vs" title="Promptbook vs." points={[]}>Srovnání</AutomationDetails>
        </>);
        expect(container.querySelector('#vs')?.closest('details')?.open).toBe(true);
        expect(container.querySelector('#it')?.closest('details')?.open).toBe(false);
        expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('keeps the form link independent and allows the visitor to close the details', () => {
        window.history.replaceState(null, '', '/en/automation#discovery');
        HTMLElement.prototype.scrollIntoView = vi.fn();
        const { container } = render(<AutomationDetails id="it" points={[]} title="For IT">Content</AutomationDetails>);
        const details = container.querySelector('details')!;
        expect(details.open).toBe(false);
        expect(HTMLElement.prototype.scrollIntoView).not.toHaveBeenCalled();
        window.history.replaceState(null, '', '#it');
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        expect(details.open).toBe(true);
        details.querySelector('summary')!.click();
        expect(details.open).toBe(false);
    });
});
