import { AppUpdateSection } from "./app-update/app-update-section";
import { AiAssistantSection } from "./ai-assistant/ai-assistant-section";
import { AttachmentFolderSection } from "./attachment-folder/attachment-folder-section";
import { CloudSyncSection } from "./cloud-sync/cloud-sync-section";
import { ImportDataSection } from "./import-data/import-data-section";

export function SettingsContent() {
  return (
    <>
      <ImportDataSection />
      <AttachmentFolderSection />
      <AiAssistantSection />
      <CloudSyncSection />
      <AppUpdateSection />
    </>
  );
}
