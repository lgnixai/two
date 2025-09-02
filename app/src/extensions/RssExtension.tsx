import { IExtension, IMoleculeContext } from '@dtinsight/molecule';

export const RssExtension: IExtension = {
    id: 'rss',
    name: 'RSS',
    activate(molecule: IMoleculeContext) {
        // 这里可以注册 RSS 相关的 UI/命令
        molecule.notification.info('RSS 扩展已启用');
    },
};


