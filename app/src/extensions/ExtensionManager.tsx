import { IContributeType, IExtension, IMoleculeContext } from '@dtinsight/molecule';
import { useEffect, useState } from 'react';
import { listExtensions, getExtensionDetail, ExtensionDetail, ExtensionMeta, installExtension, enableExtension, disableExtension, uninstallExtension } from '../utils';

function SidebarView({ context }: { context: IMoleculeContext }) {
    const [items, setItems] = useState<ExtensionMeta[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setLoading(true);
        listExtensions()
            .then(setItems)
            .finally(() => setLoading(false));
    }, []);

    const openDetail = (id: string, name: string) => {
        context.editor.open(
            {
                id: `ext_${id}`,
                name: `${name}`,
                icon: 'extensions',
                breadcrumb: [
                    { id: 'extensions', name: 'Extensions' },
                    { id, name },
                ],
                render: () => <DetailPane id={id} />, // 自定义编辑器渲染网页
            },
            context.editor.getState().groups?.at(0)?.id
        );
    };

    return (
        <div style={{ padding: 8 }}>
            {loading ? (
                <div>Loading...</div>
            ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {items.map((it) => (
                        <li key={it.id} style={{ padding: '6px 4px', cursor: 'pointer' }} onClick={() => openDetail(it.id, it.name)}>
                            <div style={{ fontWeight: 600 }}>{it.name}</div>
                            <div style={{ fontSize: 12, opacity: 0.8 }}>{it.description}</div>
                            <div style={{ fontSize: 12, opacity: 0.6 }}>v{it.version} {it.enabled ? '启用' : '禁用'}</div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function DetailPane({ id }: { id: string }) {
    const [detail, setDetail] = useState<ExtensionDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        setLoading(true);
        getExtensionDetail(id)
            .then(setDetail)
            .finally(() => setLoading(false));
    }, [id]);

    if (loading || !detail) return <div style={{ padding: 12 }}>Loading...</div>;

    return (
        <div style={{ padding: 16, lineHeight: 1.6 }}>
            <h2 style={{ margin: '4px 0 8px' }}>{detail.name} <small>v{detail.version}</small></h2>
            <p style={{ opacity: 0.9 }}>{detail.description}</p>
            <div style={{ margin: '8px 0' }}>
                <b>状态：</b>{detail.enabled ? '启用' : '禁用'}
            </div>
            <div style={{ margin: '8px 0', display: 'flex', gap: 8 }}>
                <button disabled={busy} onClick={async () => {
                    setBusy(true);
                    try {
                        await installExtension({ key: id, name: detail.name, version: detail.version, type: 'esm' });
                        const fresh = await getExtensionDetail(id);
                        setDetail(fresh);
                    } finally {
                        setBusy(false);
                    }
                }}>安装/更新</button>
                {detail.enabled ? (
                    <button disabled={busy} onClick={async () => {
                        setBusy(true);
                        try {
                            await disableExtension(id);
                            const fresh = await getExtensionDetail(id);
                            setDetail(fresh);
                        } finally {
                            setBusy(false);
                        }
                    }}>禁用</button>
                ) : (
                    <button disabled={busy} onClick={async () => {
                        setBusy(true);
                        try {
                            await enableExtension(id);
                            const fresh = await getExtensionDetail(id);
                            setDetail(fresh);
                        } finally {
                            setBusy(false);
                        }
                    }}>启用</button>
                )}
                <button disabled={busy} onClick={async () => {
                    setBusy(true);
                    try {
                        await uninstallExtension(id);
                        const fresh = await getExtensionDetail(id);
                        setDetail(fresh);
                    } finally {
                        setBusy(false);
                    }
                }}>卸载</button>
            </div>
            <div style={{ margin: '8px 0' }}>
                <b>能力：</b>
                <ul>
                    {(detail.capabilities || []).map((c) => (
                        <li key={c}>{c}</li>
                    ))}
                </ul>
            </div>
            <div style={{ margin: '8px 0' }}>
                <b>作者：</b>{detail.author || '-'}
            </div>
            <div style={{ margin: '8px 0' }}>
                <b>主页：</b>{detail.homepage || '-'}
            </div>
            <div style={{ margin: '8px 0' }}>
                <b>仓库：</b>{detail.repository || '-'}
            </div>
        </div>
    );
}

export const ExtensionManager: IExtension = {
    id: 'ExtensionManager',
    name: 'ExtensionManager',
    contributes: {
        [IContributeType.Modules]: {
            menuBar: undefined,
        },
    },
    activate(molecule: IMoleculeContext) {
        molecule.activityBar.add({ id: 'extensions', name: '扩展', icon: 'extensions', alignment: 'top', sortIndex: 3 });
        molecule.sidebar.add({ id: 'extensions', name: '扩展管理', render: () => <SidebarView context={molecule} /> });
    },
};


