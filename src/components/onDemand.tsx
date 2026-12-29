import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { useI18n } from '../i18n';

type Dialog = { open?: boolean; onClose: () => void };

/** Keep the shell and unsaved editor mounted if a tool takes time to load or fails. */
function onDemand<P extends object>(load: () => Promise<ComponentType<P>>, dialog?: (props: P) => Dialog) {
  let cached: ComponentType<P> | undefined;
  return function OnDemand(props: P) {
    const modal = dialog?.(props);
    const open = modal?.open !== false;
    const [View, setView] = useState(() => cached);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
      if (View || !open || failed) return;
      let active = true;
      load().then(
        (component) => {
          cached = component;
          if (active) setView(() => component);
        },
        () => {
          if (active) setFailed(true);
        },
      );
      return () => {
        active = false;
      };
    }, [View, open, failed]);

    // Dialogs controlled by an open prop keep their local state between visits.
    if (View) return <View {...props} />;
    if (!open) return null;
    return <LoadNotice failed={failed} retry={() => setFailed(false)} onClose={modal?.onClose} />;
  };
}

function LoadNotice({ failed, retry, onClose }: { failed: boolean; retry: () => void; onClose?: () => void }) {
  const { t } = useI18n();
  const notice = (
    <div className="tool-notice" role={failed ? 'alert' : 'status'}>
      {t(failed ? 'app.toolFailed' : 'app.loadingTool')}
      {failed && (
        <button className="btn primary" onClick={retry}>
          {t('file.retry')}
        </button>
      )}
      {onClose && (
        <button className="btn" onClick={onClose}>
          {t('common.close')}
        </button>
      )}
    </div>
  );
  if (!onClose) return <div className="stage-loading">{notice}</div>;
  return (
    <div className="modal-backdrop">
      <div className="modal tool-loading">{notice}</div>
    </div>
  );
}

function dialog<P extends Dialog>(load: () => Promise<ComponentType<P>>) {
  return onDemand(load, (props) => props);
}

export const PanelsTab = onDemand(() => import('./PanelsTab').then((m) => m.PanelsTab));
export const CompareTab = onDemand(() => import('./CompareTab').then((m) => m.CompareTab));
export const OriginalTab = onDemand(() => import('./OriginalTab').then((m) => m.OriginalTab));
export const BookmarkDialog = dialog(() => import('./BookmarkDialog').then((m) => m.BookmarkDialog));
export const ExportDialog = dialog(() => import('./ExportDialog').then((m) => m.ExportDialog));
export const SettingsDialog = dialog(() => import('./SettingsDialog').then((m) => m.SettingsDialog));
export const PageHistoryDialog = dialog(() => import('./PageHistoryDialog').then((m) => m.PageHistoryDialog));
export const UndoHistoryDialog = dialog(() => import('./UndoHistoryDialog').then((m) => m.UndoHistoryDialog));
export const AddVolumeDialog = dialog(() => import('./LibraryDialogs').then((m) => m.AddVolumeDialog));
export const VolumeSettingsDialog = dialog(() => import('./LibraryDialogs').then((m) => m.VolumeSettingsDialog));
export const DataToolsDialog = dialog(() => import('./DataToolsDialog').then((m) => m.DataToolsDialog));
export const ProjectDialog = dialog(() => import('./ProjectDialog').then((m) => m.ProjectDialog));
export const ExchangeDialog = dialog(() => import('./ExchangeDialog').then((m) => m.ExchangeDialog));
export const DirRulesDialog = dialog(() => import('./DirRulesDialog').then((m) => m.DirRulesDialog));
export const PreprocessDialog = dialog(() => import('./PreprocessDialog').then((m) => m.PreprocessDialog));
export const PluginsDialog = dialog(() => import('./PluginsDialog').then((m) => m.PluginsDialog));
