import { ConnectionConfig } from '@/components/Connection/ConnectionConfig';
import { SendConfig } from '@/components/Connection/SendConfig';
import { MessageTemplateEditor } from '@/components/Template/MessageTemplateEditor';
import { ResponseRulesPanel } from '@/components/Template/ResponseRulesPanel';

export function SidePanel() {
  return (
    <aside className="w-80 bg-primary flex-shrink-0 p-4 overflow-y-auto space-y-4">
      <ConnectionConfig />
      <SendConfig />
      <MessageTemplateEditor />
      <ResponseRulesPanel />
    </aside>
  );
}
