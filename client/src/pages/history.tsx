import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { History, Search, Filter, Download, Calendar, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react";

interface ActionLog {
  id: string;
  action: string;
  status: string;
  timestamp: string;
  details: any;
}

interface VoiceCommand {
  id: string;
  transcription: string;
  confidence: number;
  aiResponse: string;
  timestamp: string;
}

export default function HistoryPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const { data: actionLogs } = useQuery<ActionLog[]>({
    queryKey: ['/api/recent-logs'],
    refetchInterval: 30000,
  });

  const { data: voiceCommands } = useQuery<VoiceCommand[]>({
    queryKey: ['/api/voice-commands'],
    refetchInterval: 30000,
  });

  const filteredLogs = actionLogs?.filter(log => {
    const matchesSearch = log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         log.status.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || log.status === statusFilter;
    return matchesSearch && matchesStatus;
  }) || [];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="text-green-500" size={16} />;
      case 'failed':
        return <XCircle className="text-red-500" size={16} />;
      default:
        return <AlertCircle className="text-yellow-500" size={16} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'failed':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      default:
        return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
    }
  };

  return (
    <div className="flex-1 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <History className="text-primary" size={24} />
            Action History
          </h1>
          <p className="text-muted-foreground">Review all executed commands and their results</p>
        </div>
        <Button variant="outline" data-testid="button-export-history">
          <Download size={16} className="mr-2" />
          Export History
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-4 items-center">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
                <Input
                  placeholder="Search actions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-history"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
              </SelectContent>
            </Select>
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-40" data-testid="select-date-filter">
                <SelectValue placeholder="Filter by date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Action Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="text-primary" size={20} />
            Recent Actions ({filteredLogs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredLogs.length > 0 ? (
            <div className="space-y-3">
              {filteredLogs.map((log, index) => (
                <div 
                  key={log.id || index} 
                  className="flex items-center gap-4 p-4 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
                  data-testid={`log-entry-${index}`}
                >
                  <div className="flex-shrink-0">
                    {getStatusIcon(log.status)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{log.action.toUpperCase()}</span>
                      <Badge className={getStatusColor(log.status)}>
                        {log.status.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(log.timestamp).toLocaleString()}
                    </p>
                    {log.details && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {JSON.stringify(log.details).substring(0, 100)}...
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No actions found matching your filters
            </div>
          )}
        </CardContent>
      </Card>

      {/* Voice Commands History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="text-primary" size={20} />
            Voice Commands History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {voiceCommands && voiceCommands.length > 0 ? (
            <div className="space-y-3">
              {voiceCommands.slice(0, 10).map((command, index) => (
                <div 
                  key={command.id || index}
                  className="p-4 bg-secondary rounded-lg"
                  data-testid={`voice-command-${index}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-medium">"{command.transcription}"</span>
                    <span className="text-sm text-muted-foreground">
                      {command.confidence}% confidence
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    AI Response: {command.aiResponse}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(command.timestamp).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No voice commands recorded yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}