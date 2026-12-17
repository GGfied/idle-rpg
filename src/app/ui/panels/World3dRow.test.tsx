import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { World3dRow } from './SettingsPanel';

const text = (html: string) => html.replace(/<!-- -->/g, '');

describe('World3dRow', () => {
  it('renders off by default with the positive label and helper text', () => {
    const html = text(renderToStaticMarkup(<World3dRow on={false} onChange={() => {}} />));
    expect(html).toContain('3D world');
    expect(html).toContain('Experimental. Shows the world in 3D.');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('Off');
  });
  it('reflects the store value when on', () => {
    const html = text(renderToStaticMarkup(<World3dRow on onChange={() => {}} />));
    expect(html).toContain('aria-checked="true"');
  });
  it('clicking asks to set world3d true', () => {
    const onChange = vi.fn();
    const el = World3dRow({ on: false, onChange }) as unknown as {
      props: { onChange: (v: boolean) => void };
    };
    el.props.onChange(true);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
