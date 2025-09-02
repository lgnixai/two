import * as fs from 'fs';
import * as path from 'path';
import { defineMock } from 'vite-plugin-mock-dev-server';

export default defineMock([
    {
        url: '/api/getWorkspace',
        method: 'GET',
        body: {
            data: getAllFoldersAndFile(),
        },
    },
    {
        url: '/api/getFileContent/:id',
        method: 'GET',
        body(request) {
            const id = request.params.id as string;

            return { data: getFileContent(decodeURIComponent(id)) };
        },
    },
    {
        url: '/api/getFiles/:id',
        method: 'GET',
        body(request) {
            const id = request.params.id as string;

            return { data: getFiles(decodeURIComponent(id)) };
        },
    },
    {
        url: '/api/search',
        method: 'POST',
        async body(request) {
            const { value } = JSON.parse(request.body as any);
            const data = search(value);
            return { data };
        },
    },
    {
        url: '/api/extensions',
        method: 'GET',
        body: {
            data: [
                {
                    id: 'rss',
                    name: 'RSS 订阅',
                    version: '0.1.0',
                    enabled: true,
                    author: 'core',
                    description: '订阅源管理与阅读',
                    updatedAt: Date.now(),
                },
                {
                    id: 'cms',
                    name: 'CMS 内容管理',
                    version: '0.1.0',
                    enabled: false,
                    author: 'core',
                    description: '内容建模与发布',
                    updatedAt: Date.now(),
                },
            ],
        },
    },
    {
        url: '/api/extensions/:id',
        method: 'GET',
        body(request) {
            const id = request.params.id as string;
            const map: Record<string, any> = {
                rss: {
                    id: 'rss',
                    name: 'RSS 订阅',
                    version: '0.1.0',
                    enabled: true,
                    author: 'core',
                    homepage: 'https://example.com/rss',
                    repository: 'https://example.com/repo/rss',
                    description: '管理订阅源、抓取与阅读，支持未读计数与关键字过滤。',
                    capabilities: ['sidebar', 'panel', 'notification'],
                    installedAt: Date.now() - 86400000,
                    updatedAt: Date.now(),
                },
                cms: {
                    id: 'cms',
                    name: 'CMS 内容管理',
                    version: '0.1.0',
                    enabled: false,
                    author: 'core',
                    homepage: 'https://example.com/cms',
                    repository: 'https://example.com/repo/cms',
                    description: '内容建模、草稿、发布与历史版本管理。',
                    capabilities: ['sidebar', 'editor', 'search'],
                    installedAt: Date.now() - 172800000,
                    updatedAt: Date.now(),
                },
            };
            return { data: map[id] };
        },
    },
]);

function getFolderAndFiles(p: string) {
    const dirs = fs.readdirSync(p);
    const folders: string[] = [];
    const files: string[] = [];
    dirs.forEach((dir) => {
        const filePath = path.join(p, dir);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory()) {
            folders.push(dir);
        } else {
            files.push(dir);
        }
    });
    return {
        folders,
        files,
    };
}

function getAllFoldersAndFile() {
    const root = path.join(__dirname, '..', '..');
    return getFolderAndFiles(root);
}

function getFileContent(fileName: string) {
    const root = path.join(__dirname, '..', '..');
    const filePath = path.join(root, fileName.slice(1).replaceAll(/!/g, '/'));
    const content = fs.readFileSync(filePath, 'utf-8');
    return content;
}

function getFiles(p: string) {
    const root = path.join(__dirname, '..', '..');
    const dir = path.join(root, p.slice(1).replaceAll(/!/g, '/'));
    return getFolderAndFiles(dir);
}

function search(value: string) {
    const root = path.join(__dirname, '..', '..');
    const { folders, files } = getAllFoldersAndFile();
    const res: { filename: string; path: string; startline: number; data: string }[] = [];
    files.forEach((file) => {
        const content = fs.readFileSync(path.join(root, file), 'utf-8');
        const idx = content.indexOf(value);
        if (idx !== -1) {
            res.push({
                filename: file,
                path: file,
                startline: idx,
                data: content.slice(idx - 20, idx + value.length + 20),
            });
        }
    });

    folders.forEach((folder) => {
        const { files } = getFiles(`!${folder}`);
        files.forEach((file) => {
            const content = fs.readFileSync(path.join(root, folder, file), 'utf-8');
            const idx = content.indexOf(value);
            if (idx !== -1) {
                res.push({
                    filename: path.join(folder, file),
                    path: path.join(folder, file),
                    startline: idx,
                    data: content.slice(idx - 20, idx + value.length + 20),
                });
            }
        });
    });

    return res;
}
