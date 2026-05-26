import { useState, useEffect } from "react";
import { useGetAgentConfig, useUpdateAgentConfig, useTestAgentConnection } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Settings2, RotateCcw, Save, CheckCircle, KeyRound, Bot, Sliders, FileText, Wifi, WifiOff, Loader2, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { toast } = useToast();
  const { data: config, isLoading, refetch } = useGetAgentConfig();
  const updateMutation = useUpdateAgentConfig();

  const testMutation = useTestAgentConnection();

  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [temperature, setTemperature] = useState(0.3);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [saved, setSaved] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    latencyMs: number | null;
    model: string | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (config) {
      setModel(config.model);
      setBaseUrl(config.baseUrl ?? "");
      setTemperature(config.temperature);
      setMaxTokens(config.maxTokens);
    }
  }, [config]);

  const handleSave = () => {
    updateMutation.mutate(
      {
        data: {
          model: model || undefined,
          baseUrl: baseUrl || undefined,
          apiKey: apiKey || undefined,
          temperature,
          maxTokens,
          systemPrompt: systemPrompt || undefined,
        },
      },
      {
        onSuccess: () => {
          setSaved(true);
          setApiKey("");
          refetch();
          toast({ title: "Settings saved", description: "Agent configuration updated successfully." });
          setTimeout(() => setSaved(false), 3000);
        },
        onError: () => {
          toast({ title: "Save failed", description: "Could not update settings. Please try again.", variant: "destructive" });
        },
      }
    );
  };

  const handleTest = () => {
    setTestResult(null);
    testMutation.mutate(undefined, {
      onSuccess: (data) =>
        setTestResult({
          ok: data.ok,
          latencyMs: data.latencyMs ?? null,
          model: data.model ?? null,
          error: data.error ?? null,
        }),
      onError: () =>
        setTestResult({ ok: false, latencyMs: null, model: null, error: "Request to server failed." }),
    });
  };

  const handleReset = () => {
    updateMutation.mutate(
      { data: { reset: true } },
      {
        onSuccess: () => {
          setApiKey("");
          setSystemPrompt("");
          refetch();
          toast({ title: "Settings reset", description: "Agent configuration restored to defaults." });
        },
        onError: () => {
          toast({ title: "Reset failed", description: "Could not reset settings.", variant: "destructive" });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-muted-foreground font-serif italic">Loading settings…</div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 pb-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-serif font-bold tracking-tight flex items-center gap-2">
            <Settings2 className="w-6 h-6 text-primary" />
            Agent Settings
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure the AI provider and model used to identify books.
            Changes apply immediately and reset when the server restarts.
          </p>
        </div>
        {config && (
          <Badge
            variant="outline"
            className={`shrink-0 mt-1 text-xs ${config.hasApiKey ? "text-green-700 border-green-200 bg-green-50" : "text-amber-700 border-amber-200 bg-amber-50"}`}
          >
            <KeyRound className="w-3 h-3 mr-1" />
            {config.hasApiKey ? "Key set" : "No key"}
          </Badge>
        )}
      </div>

      <div className="space-y-6">
        {/* Provider */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Bot className="w-4 h-4 text-primary" />
            Provider
          </div>

          <div className="space-y-2">
            <Label htmlFor="baseUrl">Base URL</Label>
            <Input
              id="baseUrl"
              placeholder="https://openrouter.ai/api/v1"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Any OpenAI-compatible endpoint — OpenRouter, OpenAI, a local Ollama instance, etc.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="apiKey">
              API Key
              <span className="ml-2 text-xs text-muted-foreground font-normal">(write-only — leave blank to keep current)</span>
            </Label>
            <Input
              id="apiKey"
              type="password"
              placeholder={config?.hasApiKey ? "••••••••  (key already set)" : "Enter your API key"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="font-mono text-sm"
              autoComplete="off"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="model">Model</Label>
            <Input
              id="model"
              placeholder="meta-llama/llama-4-maverick"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Must be a model available at your chosen provider (e.g. <code className="bg-muted px-1 rounded">gpt-4o-mini</code>, <code className="bg-muted px-1 rounded">meta-llama/llama-4-maverick</code>).
            </p>
          </div>

          {/* Connection tester */}
          <div className="rounded-lg border border-border/60 p-4 space-y-3 bg-muted/20">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="space-y-0.5">
                <p className="text-sm font-medium">Connection test</p>
                <p className="text-xs text-muted-foreground">
                  Sends a minimal request to verify the current provider and model respond correctly.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleTest}
                disabled={testMutation.isPending}
                className="shrink-0 gap-1.5"
              >
                {testMutation.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Zap className="w-3.5 h-3.5" />
                )}
                {testMutation.isPending ? "Testing…" : "Test connection"}
              </Button>
            </div>

            {testResult && (
              <div className={`flex items-start gap-2.5 rounded-md px-3 py-2.5 text-sm ${
                testResult.ok
                  ? "bg-green-50 border border-green-200 text-green-800"
                  : "bg-red-50 border border-red-200 text-red-800"
              }`}>
                {testResult.ok ? (
                  <Wifi className="w-4 h-4 mt-0.5 shrink-0" />
                ) : (
                  <WifiOff className="w-4 h-4 mt-0.5 shrink-0" />
                )}
                <div className="space-y-0.5 min-w-0">
                  {testResult.ok ? (
                    <p className="font-medium">
                      Connected — {testResult.latencyMs}ms
                      {testResult.model && (
                        <span className="font-normal ml-1 opacity-75">via {testResult.model}</span>
                      )}
                    </p>
                  ) : (
                    <>
                      <p className="font-medium">Connection failed</p>
                      {testResult.error && (
                        <p className="text-xs opacity-80 break-words font-mono">{testResult.error}</p>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        <Separator />

        {/* Generation params */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Sliders className="w-4 h-4 text-primary" />
            Generation
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Temperature</Label>
              <span className="text-sm font-mono tabular-nums text-muted-foreground w-8 text-right">
                {temperature.toFixed(1)}
              </span>
            </div>
            <Slider
              min={0}
              max={2}
              step={0.1}
              value={[temperature]}
              onValueChange={([v]) => setTemperature(v)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Lower values are more focused and deterministic; higher values are more creative.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="maxTokens">Max Tokens</Label>
              <span className="text-sm font-mono tabular-nums text-muted-foreground">{maxTokens}</span>
            </div>
            <Slider
              min={64}
              max={4096}
              step={64}
              value={[maxTokens]}
              onValueChange={([v]) => setMaxTokens(v)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Maximum tokens the model can use to generate search queries. 512–1024 is usually plenty.
            </p>
          </div>
        </section>

        <Separator />

        {/* System prompt */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileText className="w-4 h-4 text-primary" />
            System Prompt
            {config?.systemPromptCustomized && (
              <Badge variant="outline" className="text-xs ml-1 text-amber-700 border-amber-200 bg-amber-50">
                customized
              </Badge>
            )}
          </div>

          <div className="space-y-2">
            <Textarea
              placeholder="Leave blank to use the default BooqFindr librarian prompt…"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={6}
              className="font-mono text-sm resize-y"
            />
            <p className="text-xs text-muted-foreground">
              Overrides the built-in AI librarian persona. The prompt must instruct the model to respond with the required JSON format containing a <code className="bg-muted px-1 rounded">queries</code> array.
            </p>
          </div>
        </section>

        <Separator />

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="flex items-center gap-2"
          >
            {saved ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Saved
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save settings
              </>
            )}
          </Button>

          <Button
            variant="outline"
            onClick={handleReset}
            disabled={updateMutation.isPending}
            className="flex items-center gap-2 text-muted-foreground"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to defaults
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Settings are stored in memory and reset when the server restarts. To make changes permanent, update the corresponding environment variables.
        </p>
      </div>
    </div>
  );
}
