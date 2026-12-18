import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { DialogueChoices } from './DialoguePanel';
import { dialogueKeyAction } from '@app/ui/dialogueKeys';

const choices = [
  { index: 0, text: 'Secret option', locked: false, hidden: true },
  { index: 1, text: 'Hello', locked: false, hidden: false },
  {
    index: 2,
    text: 'Needs level',
    locked: true,
    hidden: false,
    requirementText: 'Requires Magic 5',
  },
  { index: 3, text: 'Bye', locked: false, hidden: false },
];

const strip = (h: string) => h.replace(/<!-- -->/g, '');

describe('DialogueChoices', () => {
  it('does not render hidden choices and greys locked ones with requirement', () => {
    const html = strip(
      renderToStaticMarkup(<DialogueChoices choices={choices} onPick={() => {}} />),
    );
    expect(html).not.toContain('Secret option');
    expect(html).toContain('Hello');
    expect(html).toContain('Requires Magic 5');
    expect(html).toContain('aria-disabled="true"');
  });

  it('tapping the 2nd visible choice advances with its original index', () => {
    const onPick = vi.fn();
    const root = DialogueChoices({ choices, onPick }) as ReactElement<{ children: ReactElement[] }>;
    const items = root.props.children as ReactElement<{
      children: ReactElement<{ onClick: () => void }>;
    }>[];
    expect(items).toHaveLength(3);
    items[1]!.props.children.props.onClick();
    expect(onPick).toHaveBeenCalledWith(2);
  });

  it('number keys map through the original index', () => {
    expect(dialogueKeyAction('1', { choices })).toEqual({ type: 'choose', index: 1 });
    expect(dialogueKeyAction('2', { choices })).toBeNull();
    expect(dialogueKeyAction('3', { choices })).toEqual({ type: 'choose', index: 3 });
    expect(dialogueKeyAction('4', { choices })).toBeNull();
  });
});
