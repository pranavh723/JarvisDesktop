import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface SafetyModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  actionDescription: string;
}

export default function SafetyModal({ isOpen, onConfirm, onCancel, actionDescription }: SafetyModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-md" data-testid="safety-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <AlertTriangle className="text-destructive" size={24} />
            Safety Confirmation Required
          </DialogTitle>
          <DialogDescription>
            The requested action involves potentially risky operations. This action cannot be undone. 
            Are you sure you want to proceed?
          </DialogDescription>
        </DialogHeader>
        
        <div className="bg-muted p-3 rounded-lg my-4">
          <p className="text-sm font-mono" data-testid="action-description">
            {actionDescription || "No description available"}
          </p>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} data-testid="button-cancel-action">
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} data-testid="button-confirm-action">
            Yes, Proceed
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
