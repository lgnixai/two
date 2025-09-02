import { useEffect, useRef } from 'react';
import { create } from '@dtinsight/molecule';
import { listExtensions } from './utils';

const instance = create({
    extensions: (async () => {
        const base = [
            import('./extensions/TestExtension').then(({ TestExtension }) => TestExtension),
            import('./extensions/ExtensionManager').then(({ ExtensionManager }) => ExtensionManager),
        ];
        try {
            const list = await listExtensions();
            const enabled = list.filter((e) => e.enabled).map((e) => e.id);
            // 动态按需加载已启用的 ESM 扩展
            if (enabled.includes('rss')) {
                base.push(import('./extensions/RssExtension').then(({ RssExtension }) => RssExtension));
            }
        } catch {}
        return Promise.all(base);
    })(),
    defaultLocale: 'zh-CN',
    defaultColorTheme: 'Default Dark+',
    onigurumPath: '/wasm/onig.wasm',
});

export default function App() {
    const container = useRef<HTMLDivElement>(null);
    useEffect(() => {
        instance.render(container.current);

        return () => {
            instance.dispose();
        };
    }, []);
    return <div ref={container} />;
}
