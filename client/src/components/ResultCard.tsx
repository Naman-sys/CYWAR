import { Analysis } from "@shared/schema";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle, ShieldAlert, FileText } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ResultCardProps {
  analysis: Analysis;
}

export function ResultCard({ analysis }: ResultCardProps) {
  const isFake = analysis.label.toLowerCase().includes("fake");
  const isReal = analysis.label.toLowerCase().includes("real");
  const isSuspicious = !isFake && !isReal;

  const colorClass = isReal ? "text-green-500" : isFake ? "text-red-500" : "text-yellow-500";
  const bgClass = isReal ? "bg-green-500/10" : isFake ? "bg-red-500/10" : "bg-yellow-500/10";
  const borderClass = isReal ? "border-green-500/30" : isFake ? "border-red-500/30" : "border-yellow-500/30";
  
  const Icon = isReal ? CheckCircle : isFake ? ShieldAlert : AlertTriangle;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, type: "spring" }}
      className="w-full"
    >
      <Card className={cn("glass-panel overflow-hidden border-2", borderClass)}>
        <div className={cn("absolute inset-0 opacity-5 pointer-events-none", bgClass)} />
        
        <CardHeader className="pb-2 border-b border-white/5 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={cn("p-2 rounded-full", bgClass, colorClass)}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg font-display tracking-wider text-foreground">ANALYSIS RESULT</CardTitle>
                <div className={cn("text-2xl font-bold uppercase tracking-widest text-glow", colorClass)}>
                  {analysis.label}
                </div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-muted-foreground uppercase tracking-wider block mb-1">Confidence Score</span>
              <span className="text-3xl font-mono font-bold text-foreground">{analysis.confidence}%</span>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-6 relative z-10 space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs uppercase tracking-wider text-muted-foreground">
              <span>Trust Level</span>
              <span>{analysis.confidence}% Verified</span>
            </div>
            <Progress 
              value={analysis.confidence} 
              className="h-2 bg-secondary/20" 
              indicatorClassName={cn("transition-all duration-1000 ease-out", isReal ? "bg-green-500" : isFake ? "bg-red-500" : "bg-yellow-500")} 
            />
          </div>
          
          <div className="bg-black/30 rounded-lg p-4 border border-white/5">
            <h4 className="flex items-center gap-2 text-sm font-medium text-primary mb-2">
              <FileText className="h-4 w-4" /> AI Explanation
            </h4>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {analysis.explanation}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
