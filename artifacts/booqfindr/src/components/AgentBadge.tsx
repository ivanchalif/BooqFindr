import { useGetAgentConfig, getGetAgentConfigQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Bot } from "lucide-react";

export function AgentBadge() {
  const { data: config } = useGetAgentConfig({
    query: { queryKey: getGetAgentConfigQueryKey() }
  });

  if (!config) return null;

  return (
    <div className="mt-8 flex justify-center pb-4" data-testid="container-agent-badge">
      <Badge variant="secondary" className="font-mono text-[10px] flex items-center gap-1.5 py-1 px-2.5 opacity-60 hover:opacity-100 transition-opacity">
        <Bot className="w-3 h-3" />
        {config.model}
      </Badge>
    </div>
  );
}
