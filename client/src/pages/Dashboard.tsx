import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useAnalyze, useAnalysisHistory } from "@/hooks/use-analysis";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResultCard } from "@/components/ResultCard";
import { Analysis } from "@shared/schema";
import { Scan, History, Sparkles, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Dashboard() {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const analyzeMutation = useAnalyze();
  const { data: history, isLoading: historyLoading } = useAnalysisHistory();
  const [lastResult, setLastResult] = useState<Analysis | null>(null);

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    try {
      const result = await analyzeMutation.mutateAsync(text);
      setLastResult(result);
    } catch (e) {
      // Handled by mutation error
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Analysis Input */}
        <div className="lg:col-span-7 space-y-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="glass-panel border-primary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-display tracking-wide">
                  <Scan className="text-primary" />
                  CONTENT ANALYZER
                </CardTitle>
                <CardDescription>
                  Paste news article or text snippet for forensic AI analysis.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="Paste text here to detect potential disinformation..."
                  className="min-h-[200px] bg-black/40 border-white/10 focus:border-primary/50 resize-y font-mono text-sm leading-relaxed"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <div className="flex justify-end">
                  <Button
                    size="lg"
                    onClick={handleAnalyze}
                    disabled={analyzeMutation.isPending || text.length < 10}
                    className="neon-button bg-primary text-background hover:bg-primary/90 font-bold tracking-widest w-full md:w-auto px-8"
                  >
                    {analyzeMutation.isPending ? (
                      <span className="flex items-center gap-2">
                        <Scan className="animate-spin h-4 w-4" /> PROCESSING...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4" /> ANALYZE CONTENT
                      </span>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Analysis Result Display */}
          <AnimatePresence mode="wait">
            {lastResult && (
              <ResultCard key={lastResult.id || 'new'} analysis={lastResult} />
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: History & Stats */}
        <div className="lg:col-span-5 space-y-8">
           {/* Info Card if no result yet */}
           {!lastResult && !user && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
               <Card className="border border-dashed border-white/20 bg-transparent">
                  <CardContent className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                    <AlertCircle className="w-12 h-12 mb-4 opacity-50" />
                    <h3 className="text-lg font-medium mb-2">Ready to Scan</h3>
                    <p className="max-w-xs">Log in to save your analysis history. Guest scans are temporary.</p>
                  </CardContent>
               </Card>
            </motion.div>
           )}

           {/* History Panel (Only for users) */}
           {user && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="h-full"
            >
              <Card className="glass-panel border-white/10 h-[600px] flex flex-col">
                <CardHeader className="pb-3 border-b border-white/5">
                  <CardTitle className="flex items-center gap-2 text-lg font-display tracking-wide">
                    <History className="text-secondary" />
                    ANALYSIS LOGS
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 p-0 overflow-hidden relative">
                  {historyLoading ? (
                    <div className="flex items-center justify-center h-full text-muted-foreground animate-pulse">
                      Loading archives...
                    </div>
                  ) : history?.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8 text-center">
                      <p>No prior scans found.</p>
                    </div>
                  ) : (
                    <ScrollArea className="h-full">
                      <div className="p-4 space-y-3">
                        {history?.map((item) => (
                          <div 
                            key={item.id}
                            onClick={() => setLastResult(item)}
                            className="group p-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-primary/30 transition-all cursor-pointer"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded border ${
                                item.label === 'Real' ? 'border-green-500/50 text-green-400 bg-green-500/10' :
                                item.label === 'Fake' ? 'border-red-500/50 text-red-400 bg-red-500/10' :
                                'border-yellow-500/50 text-yellow-400 bg-yellow-500/10'
                              }`}>
                                {item.label.toUpperCase()}
                              </span>
                              <span className="text-xs text-muted-foreground font-mono">
                                {new Date(item.createdAt!).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-sm text-foreground line-clamp-2 font-medium mb-2">
                              {item.text}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground group-hover:text-primary transition-colors">
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              Confidence: {item.confidence}%
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </motion.div>
           )}
        </div>
      </main>
    </div>
  );
}
