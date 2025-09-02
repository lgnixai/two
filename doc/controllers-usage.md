### Molecule 控制器使用手册（基于 app 示例）

本手册汇总 `app/` 示例中对各控制器的实际用法，便于在扩展中复用。示例主要来源于 `app/src/extensions/TestExtension.tsx`。

---

## 快速开始：创建与渲染

```ts
import { create } from '@dtinsight/molecule';

const instance = create({
    extensions: import('./extensions/TestExtension').then(({ TestExtension }) => [TestExtension]),
    defaultLocale: 'zh-CN',
    defaultColorTheme: 'Default Dark+',
    onigurumPath: '/wasm/onig.wasm',
});

// React 中渲染
instance.render(container);
// 组件卸载时释放
instance.dispose();
```

扩展结构参见：

```ts
export const TestExtension: IExtension = {
    id: 'TestExtension',
    name: 'TestExtension',
    contributes: {
        [IContributeType.Modules]: { menuBar: import('../components/menuBar') },
        [IContributeType.Grammar]: grammars,
    },
    activate(molecule, monaco) {
        // 控制器用法均在此处
    },
};
```

---

## ActivityBar 控制器

- 添加图标项：

```ts
molecule.activityBar.add({
    id: 'testPane',
    name: 'testPane',
    alignment: 'top',
    sortIndex: 2,
    icon: 'beaker',
});
```

- 右键菜单触发：

```ts
molecule.activityBar.onContextMenu(() => {
    molecule.contextMenu.add([
        { id: 'testPane__activityBar__molecule', name: 'Molecule' },
        { id: 'testPane__activityBar__molecule--disabled', name: 'disabled', disabled: true },
        { id: '2', type: 'divider' },
    ]);
});
```

---

## Sidebar 控制器

- 注册侧边面板视图：

```tsx
molecule.sidebar.add({
    id: 'testPane',
    name: 'testPane',
    render: () => <TestPane context={molecule} />,
});
```

- 加载态控制：

```ts
molecule.sidebar.setLoading(true);
// ... 异步完成后
molecule.sidebar.setLoading(false);
```

---

## ContextMenu 控制器

- 添加菜单项：

```ts
molecule.contextMenu.add([
    { id: 'testPane', name: '打开 testPane 面板' },
    { id: 'testPane_divider', type: 'divider' },
]);
```

- 点击回调：

```ts
molecule.contextMenu.onClick((item) => {
    if (item.id === 'testPane__activityBar__molecule') {
        alert('Molecule');
    }
});
```

---

## FolderTree 控制器（资源管理器树）

- 校验重命名：

```ts
molecule.folderTree.onRename((ele, treeNode) => {
    const value = ele.value;
    if (!value) {
        ele.focus();
        molecule.folderTree.setValidateInfo({
            status: 'error',
            message: `必须提供${treeNode.fileType === 'File' ? '文件' : '文件夹'}名`,
        });
        return false;
    }
});
```

- 初始化根目录：

```ts
molecule.folderTree.onCreateRoot(() => {
    getWorkspace().then((tree) => {
        molecule.folderTree.add(tree);
        // 同步 Explorer 标题与 Sidebar 工具栏
        const { EXPLORER_ITEM_WORKSPACE, SIDEBAR_ITEM_EXPLORER } = molecule.builtin.getConstants();
        molecule.explorer.update({ id: EXPLORER_ITEM_WORKSPACE, name: tree.name });
        molecule.sidebar.updateToolbar(SIDEBAR_ITEM_EXPLORER, { id: EXPLORER_ITEM_WORKSPACE, name: tree.name });
    });
});
```

- 异步加载子节点：

```ts
molecule.folderTree.onLoad((id) => {
    molecule.folderTree.addLoading(id);
    getFiles(id as string)
        .then(([folder, files]) => {
            molecule.folderTree.update({ id, children: [...folder, ...files] });
        })
        .catch((err) => {
            molecule.layout.setNotification(true);
            molecule.notification.add({ id: `getFiles${id}`, value: err.message });
        })
        .finally(() => molecule.folderTree.removeLoading(id));
});
```

- 选择与打开文件：

```ts
molecule.folderTree.onSelect((treeNode) => {
    const group = molecule.editor.getGroups().find((g) => molecule.editor.getTab(treeNode.id, g.id));
    if (group) {
        const tab = molecule.editor.getTab(treeNode.id, group.id)!;
        molecule.editor.setCurrent(tab.id, group.id);
    } else if (treeNode.fileType === 'File') {
        openFile(treeNode);
    }
});
```

- 更新后联动编辑器 Tab：

```ts
molecule.folderTree.onUpdate((treeNode) => {
    const next = molecule.folderTree.get(treeNode.id);
    if (!next) return;
    molecule.editor.setLoading(true);
    const { groups } = molecule.editor.getState();
    groups.forEach((group) => {
        const tab = molecule.editor.getTab(treeNode.id, group.id);
        if (tab) {
            molecule.editor.updateTab({
                id: next.id,
                name: treeNode.name,
                icon: treeNode.icon || 'file',
                value: tab.value,
                breadcrumb: String(treeNode.id)
                    .split('/')
                    .filter(Boolean)
                    .map((i) => ({ id: i, name: i })),
            }, group.id);
        }
    });
    molecule.editor.setLoading(false);
});
```

- 拖拽：

```ts
molecule.folderTree.onDrop((source, target) => {
    molecule.folderTree.drop(source.id, target.id);
});
```

- 右键菜单点击（与内置常量联动）：

```ts
molecule.folderTree.onContextMenuClick((item, treeNode) => {
    const { EXPLORER_CONTEXTMENU_OPEN_TO_SIDE } = molecule.builtin.getConstants();
    switch (item.id) {
        case EXPLORER_CONTEXTMENU_OPEN_TO_SIDE:
            openFile(treeNode);
            break;
        default:
            break;
    }
});
```

---

## Search 控制器

- 选择搜索结果打开文件：

```ts
molecule.search.onSelect((treeNode) => {
    if (treeNode.fileType === 'File') openFile({ id: treeNode.id, name: treeNode.name });
});
```

- 搜索输入与回车：

```ts
const searchByValue = (value: string) => {
    if (!value) return molecule.search.setResult([], 0);
    molecule.sidebar.setLoading(true);
    searchFileContents(value)
        .then((data) => {
            molecule.search.setResult(
                data.map((i) => ({
                    id: `${i.filename}_${i.startline}`,
                    filename: i.filename,
                    data: i.data,
                    path: i.path,
                    lineNumber: i.startline,
                })),
                data.length,
            );
            molecule.search.expandAll();
        })
        .finally(() => molecule.sidebar.setLoading(false));
};

molecule.search.onEnter(searchByValue);
molecule.search.onSearch(debounce(searchByValue, 1000));
```

---

## Editor 控制器

- 打开文件 Tab（含语言与面包屑）：

```ts
function openFile(treeNode: any) {
    molecule.editor.setLoading(true);
    getFileContent(treeNode.id as string)
        .then((data) => {
            const tabData = {
                id: treeNode.id,
                name: treeNode.name,
                icon: treeNode.icon || 'file',
                value: data,
                language: inferLanguage(treeNode.name),
                breadcrumb: String(treeNode.id)
                    .split('/')
                    .filter(Boolean)
                    .map((i) => ({ id: i, name: i })),
            };
            molecule.editor.open(tabData, molecule.editor.getState().groups?.at(0)?.id);
        })
        .catch((err) => {
            molecule.layout.setNotification(true);
            molecule.notification.add({ id: `getFileContent_${treeNode.id}`, value: err.message });
        })
        .finally(() => molecule.editor.setLoading(false));
}
```

- 关闭回调与状态联动：

```ts
molecule.editor.onClose((tabs) => {
    molecule.notification.open({ id: `close_tab_${Date.now()}`, value: `关闭了 ${tabs.length} 个 tab` });
});

molecule.editor.onCurrentChange((_, next) => {
    if (next.tabId) molecule.folderTree.setCurrent(next.tabId);
});
```

---

## MenuBar 控制器

- 选择项处理：

```ts
molecule.menuBar.onSelect((menuId) => {
    if (menuId === molecule.builtin.getConstants().MENUBAR_ITEM_ABOUT) {
        window.open('https://github.com/DTStack/molecule', '_blank');
    }
});
```

- 自定义订阅：

```ts
molecule.menuBar.subscribe('APP_DEBUG_ICON', () => {
    const quickPick = monaco.QuickInputService.createQuickPick();
    quickPick.busy = true;
    quickPick.items = [];
    quickPick.show();
});
```

---

## Notification 与 Layout 控制器

- 打开与添加通知、控制通知区域显隐：

```ts
molecule.layout.setNotification(true);
molecule.notification.add({ id: 'some_id', value: '消息内容' });
molecule.notification.open({ id: 'open_id', value: '已打开的消息' });
```

---

## Explorer 控制器

- 更新资源管理器标题：

```ts
const { EXPLORER_ITEM_WORKSPACE } = molecule.builtin.getConstants();
molecule.explorer.update({ id: EXPLORER_ITEM_WORKSPACE, name: tree.name });
```

---

## Grammar 贡献点

- 在扩展中注册 TextMate 语法与语言：

```ts
contributes: {
    [IContributeType.Grammar]: [
        { id: 'json', grammar: 'JSON.tmLanguage.json', scopeName: 'source.json', extensions: ['.json'] },
        { id: 'markdown', grammar: 'markdown.tmLanguage.json', scopeName: 'text.html.markdown' },
        { id: 'javascript', grammar: 'JavaScript.tmLanguage.json', scopeName: 'source.js' },
        { id: 'typescript', grammar: 'TypeScript.tmLanguage.json', scopeName: 'source.ts' },
        { id: 'typescriptreact', grammar: 'TypeScriptReact.tmLanguage.json', scopeName: 'source.tsx' },
    ],
}
```

---

## 常用辅助：语言推断示例

```ts
function inferLanguage(name: string | undefined): string {
    if (typeof name !== 'string') return 'plain';
    if (name.endsWith('.md')) return 'markdown';
    if (name.endsWith('.yml')) return 'yml';
    if (name.endsWith('.js')) return 'javascript';
    if (name.endsWith('.ts')) return 'typescript';
    if (name.endsWith('.tsx')) return 'typescriptreact';
    if (name.endsWith('.json')) return 'json';
    if (name.endsWith('.scss')) return 'css';
    if (name.endsWith('.html')) return 'html';
    return 'plain';
}
```

---

## 参考文件

- `app/src/App.tsx`
- `app/src/extensions/TestExtension.tsx`
- `app/src/extensions/grammars.ts`
- `app/mock/api.mock.ts`（演示工作区、文件与搜索的模拟接口）


