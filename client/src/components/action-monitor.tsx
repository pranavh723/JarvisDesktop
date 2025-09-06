import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, AlertCircle, List } from "lucide-react";

interface ActionStep {
  tool: string;
  args: Record<string, any>;
  why: string;
}

interface ActionPlan {
  id: string;
  goal: string;
  steps: ActionStep[];
  status: string;
  currentStep: number;
}

interface ActionMonitorProps {
  currentPlan: ActionPlan | null;
  onCancelPlan: () => void;
}

export default function ActionMonitor({ currentPlan, onCancelPlan }: ActionMonitorProps) {
  if (!currentPlan) {
    return (
      <Card>
        <CardContent className="p-6">
          <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
            <List className="text-primary" size={20} />
            Current Action Plan
          </h3>
          <div className="text-center py-8 text-muted-foreground">
            No active action plan
          </div>
        </CardContent>
      </Card>
    );
  }

  const getStepStatus = (stepIndex: number) => {
    if (stepIndex < currentPlan.currentStep) return 'completed';
    if (stepIndex === currentPlan.currentStep && currentPlan.status === 'executing') return 'executing';
    return 'pending';
  };

  const getStepIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="text-green-500" size={16} />;
      case 'executing':
        return <Clock className="text-primary animate-spin" size={16} />;
      case 'pending':
        return <div className="w-4 h-4 bg-muted-foreground rounded-full flex items-center justify-center text-xs font-bold">{currentPlan.currentStep + 1}</div>;
      default:
        return <AlertCircle className="text-red-500" size={16} />;
    }
  };

  const getStepDescription = (step: ActionStep) => {
    switch (step.tool) {
      case 'hotkey':
        return `Press ${Array.isArray(step.args.combo) ? step.args.combo.join('+') : step.args.combo}`;
      case 'type_text':
        return `Type "${step.args.text}"`;
      case 'key':
        return `Press ${step.args.key}`;
      case 'click':
        return `Click at (${step.args.x}, ${step.args.y})`;
      case 'wait':
        return `Wait ${step.args.seconds} seconds`;
      case 'launch':
        return `Launch ${step.args.app}`;
      case 'ocr_click':
        return `Click on "${step.args.text}"`;
      case 'screenshot':
        return 'Take screenshot';
      default:
        return `Execute ${step.tool}`;
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
          <List className="text-primary" size={20} />
          Current Action Plan
        </h3>
        
        <div className="mb-4">
          <h4 className="font-medium text-base mb-2" data-testid="plan-goal">{currentPlan.goal}</h4>
          <Badge variant={currentPlan.status === 'executing' ? 'default' : 'secondary'}>
            {currentPlan.status.toUpperCase()}
          </Badge>
        </div>
        
        <div className="space-y-3 mb-4">
          {currentPlan.steps.map((step, index) => {
            const status = getStepStatus(index);
            return (
              <div 
                key={index} 
                className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                  status === 'completed' ? 'bg-green-500/10 border border-green-500/20' :
                  status === 'executing' ? 'bg-primary/10 border border-primary/20' :
                  'bg-muted opacity-60'
                }`}
                data-testid={`step-${index}`}
              >
                <div className="flex-shrink-0">
                  {getStepIcon(status)}
                </div>
                <div className="flex-1">
                  <p className="font-medium">
                    {getStepDescription(step)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {step.tool} action • {status === 'completed' ? 'Completed' : status === 'executing' ? 'In progress...' : 'Pending'}
                  </p>
                  {step.why && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {step.why}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="destructive" 
            size="sm" 
            onClick={onCancelPlan}
            data-testid="button-cancel-plan"
          >
            Cancel Plan
          </Button>
          <Button 
            variant="secondary" 
            size="sm"
            data-testid="button-pause-plan"
          >
            Pause
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
