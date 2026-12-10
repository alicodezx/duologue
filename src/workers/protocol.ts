import type { AnalysisStage } from '@/features/analytics';
import type { Analysis, Pair } from '@/features/analytics/types';
import type { DateOrder } from '@/features/parser/dateDetection';
import type { FormatInfo, Message, ParseErrorCode, Participant } from '@/features/parser/whatsappParser';

export type Stage = 'read' | 'messages' | 'people' | AnalysisStage;

export type ToWorker =
  | { type: 'load'; text: string; dateOrder?: DateOrder }
  | { type: 'choose'; names: Pair<string> }
  | { type: 'regap'; sessionGapMs: number };

export interface ChatMeta {
  participants: Participant[];
  isGroup: boolean;
  format: FormatInfo;
  warnings: string[];
  systemMessages: number;
}

export type FromWorker =
  | { type: 'stage'; stage: Stage }
  | { type: 'error'; error: ParseErrorCode | 'internal'; detail: string; firstDate?: [number, number, number] }
  | { type: 'needs-pair'; meta: ChatMeta }
  | { type: 'result'; analysis: Analysis; messages?: Message[]; meta: ChatMeta };
