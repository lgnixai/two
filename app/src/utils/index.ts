import { tree } from '@dtinsight/molecule';

export function getWorkspace(): Promise<tree.TreeNodeModel<any>> {
    return fetch('/api/getWorkspace')
        .then((res) => res.json())
        .then(({ data: { folders, files } }: { data: { folders: string[]; files: string[] } }) => {
            return new tree.TreeNodeModel<void>('molecule', 'molecule', 'RootFolder', [
                ...folders.map(
                    (folder) => new tree.TreeNodeModel<void>(`/${folder}`, folder, 'Folder', undefined, 'folder')
                ),
                ...files.map((file) => new tree.TreeNodeModel<void>(`/${file}`, file, 'File')),
            ]);
        });
}

export function getFileContent(path: string): Promise<string> {
    return fetch(`/api/getFileContent/${encodeURIComponent(path.replaceAll(/\//g, '!'))}`)
        .then((res) => res.json())
        .then(({ data }: { data: string }) => {
            return data;
        });
}

export function getFiles(path: string) {
    return fetch(`/api/getFiles/${encodeURIComponent(path.replaceAll(/\//g, '!'))}`)
        .then((res) => res.json())
        .then(({ data: { folders, files } }: { data: { folders: string[]; files: string[] } }) => {
            return [
                folders.map(
                    (folder) => new tree.TreeNodeModel<void>(`${path}/${folder}`, folder, 'Folder', undefined, 'folder')
                ),
                files.map((file) => new tree.TreeNodeModel<void>(`${path}/${file}`, file, 'File')),
            ];
        });
}

export function searchFileContents(value: string) {
    return fetch(`/api/search`, { method: 'post', body: JSON.stringify({ value }) })
        .then((res) => res.json())
        .then(({ data }: { data: { filename: string; path: string; startline: number; data: string }[] }) => data);
}

export interface ExtensionMeta {
    id: string;
    name: string;
    version: string;
    enabled: boolean;
    author?: string;
    description?: string;
    updatedAt?: number;
}

export interface ExtensionDetail extends ExtensionMeta {
    homepage?: string;
    repository?: string;
    capabilities?: string[];
    installedAt?: number;
}

export function listExtensions(): Promise<ExtensionMeta[]> {
    return fetch('/api/extensions')
        .then((res) => res.json())
        .then(({ data }: { data: ExtensionMeta[] }) => data);
}

export function getExtensionDetail(id: string): Promise<ExtensionDetail> {
    return fetch(`/api/extensions/${id}`)
        .then((res) => res.json())
        .then(({ data }: { data: ExtensionDetail }) => data);
}

export function installExtension(payload: { key: string; name: string; version?: string; source?: string; type: string }) {
    return fetch('/api/extensions/install', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }).then((res) => res.json());
}

export function enableExtension(key: string) {
    return fetch(`/api/extensions/${encodeURIComponent(key)}/enable`, { method: 'POST' }).then((res) => res.json());
}

export function disableExtension(key: string) {
    return fetch(`/api/extensions/${encodeURIComponent(key)}/disable`, { method: 'POST' }).then((res) => res.json());
}

export function uninstallExtension(key: string) {
    return fetch(`/api/extensions/${encodeURIComponent(key)}` , { method: 'DELETE' }).then((res) => res.json());
}
