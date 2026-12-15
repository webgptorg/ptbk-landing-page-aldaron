// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AutomationItDetails } from './AutomationItDetails';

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
        const { container } = render(<AutomationItDetails title="Pro IT">Obsah</AutomationItDetails>);
        expect(container.querySelector('details')?.open).toBe(true);
        expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('keeps the form link independent and allows the visitor to close the details', () => {
        window.history.replaceState(null, '', '/en/automation#discovery');
        HTMLElement.prototype.scrollIntoView = vi.fn();
        const { container } = render(<AutomationItDetails title="For IT">Content</AutomationItDetails>);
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
