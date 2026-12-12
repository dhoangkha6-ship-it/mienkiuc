import type { AuthenticityLevel, HeritageCitation, QuestStatus } from '../content/types';
import { personalizeDialogueLine } from './CharacterCustomization';

export interface DialogueCondition {
  questId?: string;
  questStatusIn?: QuestStatus[];
  minTalkCount?: number;
  maxTalkCount?: number;
  requiresDiscoveredHotspot?: string;
}

export interface DialogueAction {
  type: 'start_quest' | 'complete_quest' | 'open_minigame';
  questId: string;
  miniGameId?: 'ceramic_matching' | 'timeline_order' | 'conservation_decision';
}

export interface DialogueChoice {
  id: string;
  label: string;
  nextNodeId: string | null; // null => đóng hộp thoại
  condition?: DialogueCondition;
  action?: DialogueAction;
}

export interface DialogueNode {
  id: string;
  lines: string[];
  choices?: DialogueChoice[];
  onEnterAction?: DialogueAction;
  citations?: HeritageCitation[];
  authenticityLevel?: AuthenticityLevel;
}

export interface DialogueEntryRule {
  nodeId: string;
  condition?: DialogueCondition;
}

export interface NPCDialogueTree {
  npcId: string;
  entryRules: DialogueEntryRule[];
  nodes: Record<string, DialogueNode>;
}

export interface DialogueRuntimeContext {
  getQuestStatus: (questId: string) => QuestStatus;
  getTalkCount: (npcId: string) => number;
  hasDiscoveredHotspot: (hotspotId: string) => boolean;
  getMissingEvidenceHint: (questId: string) => string;
  getPlayerName?: () => string;
  executeAction: (action: DialogueAction) => void;
}

export class DialogueEngine {
  private trees = new Map<string, NPCDialogueTree>();

  registerTrees(trees: NPCDialogueTree[]): void {
    for (const tree of trees) {
      this.trees.set(tree.npcId, tree);
    }
  }

  public evaluateCondition(cond: DialogueCondition | undefined, npcId: string, ctx: DialogueRuntimeContext): boolean {
    if (!cond) return true;

    if (cond.questId && cond.questStatusIn) {
      const status = ctx.getQuestStatus(cond.questId);
      if (!cond.questStatusIn.includes(status)) return false;
    }

    const talks = ctx.getTalkCount(npcId);
    if (cond.minTalkCount !== undefined && talks < cond.minTalkCount) return false;
    if (cond.maxTalkCount !== undefined && talks > cond.maxTalkCount) return false;

    if (cond.requiresDiscoveredHotspot && !ctx.hasDiscoveredHotspot(cond.requiresDiscoveredHotspot)) {
      return false;
    }

    return true;
  }

  public resolveStartNode(npcId: string, ctx: DialogueRuntimeContext): DialogueNode | null {
    const tree = this.trees.get(npcId);
    if (!tree) return null;

    for (const rule of tree.entryRules) {
      if (this.evaluateCondition(rule.condition, npcId, ctx)) {
        const node = tree.nodes[rule.nodeId];
        if (node) {
          return this.hydrateNode(node, npcId, ctx);
        }
      }
    }
    return null;
  }

  public resolveNodeById(npcId: string, nodeId: string, ctx: DialogueRuntimeContext): DialogueNode | null {
    const tree = this.trees.get(npcId);
    const node = tree?.nodes[nodeId];
    if (!node) return null;
    return this.hydrateNode(node, npcId, ctx);
  }

  private hydrateNode(node: DialogueNode, npcId: string, ctx: DialogueRuntimeContext): DialogueNode {
    if (node.onEnterAction) {
      ctx.executeAction(node.onEnterAction);
    }

    const playerName = ctx.getPlayerName?.()?.trim() ?? '';
    const resolvedLines = node.lines.map((line) => {
      const withHints = line.replace(/\{HINT:([a-zA-Z0-9_]+)\}/g, (_match, qId: string) =>
        ctx.getMissingEvidenceHint(qId)
      );
      return playerName ? personalizeDialogueLine(withHints, playerName) : withHints;
    });

    const visibleChoices = node.choices?.filter((ch) => this.evaluateCondition(ch.condition, npcId, ctx));

    return {
      ...node,
      lines: resolvedLines,
      choices: visibleChoices,
    };
  }
}

export const dialogueEngine = new DialogueEngine();
