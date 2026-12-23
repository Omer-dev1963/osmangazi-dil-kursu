import { useMemo, useState } from 'react';
import { GitBranch, Info, ZoomIn, ZoomOut } from 'lucide-react';
import { QUESTIONS } from '../data/osmangaziDataset';
import {
  CEFR_LEVELS,
  CEFRLevel,
  PredictionResult,
  TrainedPlacementModel,
  TreeNode,
} from '../types/placement';

interface DecisionTreePanelProps {
  model: TrainedPlacementModel;
  activePrediction: PredictionResult | null;
}

interface PositionedNode {
  node: TreeNode;
  x: number;
  y: number;
  parentX?: number;
  parentY?: number;
  parentId?: string;
  edgeLabel?: '0' | '1';
}

const LEVEL_COLORS: Record<CEFRLevel, { bg: string; stroke: string; text: string }> = {
  A1: { bg: '#ecfeff', stroke: '#0e7490', text: '#0e7490' },
  A2: { bg: '#ecfdf5', stroke: '#047857', text: '#047857' },
  B1: { bg: '#eef2ff', stroke: '#3730a3', text: '#3730a3' },
  B2: { bg: '#faf5ff', stroke: '#7e22ce', text: '#7e22ce' },
  C1: { bg: '#fff7ed', stroke: '#9a3412', text: '#9a3412' },
};

function computeTreeLayout(root: TreeNode): {
  nodes: PositionedNode[];
  width: number;
  height: number;
} {
  const leafSpacing = 128;
  const levelHeight = 114;
  const padX = 76;
  const padY = 52;

  let leafCounter = 0;
  let maxDepth = 0;
  const positioned: PositionedNode[] = [];

  function assign(
    node: TreeNode,
    parent?: { id: string; x: number; y: number; edgeLabel: '0' | '1' },
  ): { x: number; y: number } {
    if (node.depth > maxDepth) maxDepth = node.depth;
    const y = padY + node.depth * levelHeight;

    if (node.kind === 'leaf') {
      const x = padX + leafCounter * leafSpacing;
      leafCounter += 1;
      positioned.push({
        node,
        x,
        y,
        parentId: parent?.id,
        parentX: parent?.x,
        parentY: parent?.y,
        edgeLabel: parent?.edgeLabel,
      });
      return { x, y };
    }

    const leftPos = assign(node.wrongBranch);
    const rightPos = assign(node.correctBranch);
    const x = (leftPos.x + rightPos.x) / 2;

    // Çocukların parent koordinatlarını güncelle
    for (const item of positioned) {
      if (item.node.id === node.wrongBranch.id) {
        item.parentId = node.id;
        item.parentX = x;
        item.parentY = y;
        item.edgeLabel = '0';
      } else if (item.node.id === node.correctBranch.id) {
        item.parentId = node.id;
        item.parentX = x;
        item.parentY = y;
        item.edgeLabel = '1';
      }
    }

    positioned.push({
      node,
      x,
      y,
      parentId: parent?.id,
      parentX: parent?.x,
      parentY: parent?.y,
      edgeLabel: parent?.edgeLabel,
    });

    return { x, y };
  }

  assign(root);

  const width = Math.max(680, padX * 2 + Math.max(1, leafCounter - 1) * leafSpacing);
  const height = Math.max(320, padY * 2 + maxDepth * levelHeight + 48);

  return { nodes: positioned, width, height };
}

export function DecisionTreePanel({ model, activePrediction }: DecisionTreePanelProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>(model.root.id);
  const [zoom, setZoom] = useState<number>(1);

  const layout = useMemo(() => computeTreeLayout(model.root), [model.root]);

  const activeNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (!activePrediction) return set;
    for (const step of activePrediction.path) {
      set.add(step.nodeId);
    }
    set.add(activePrediction.leafNodeId);
    return set;
  }, [activePrediction]);

  const selectedNode = useMemo(() => {
    const found = layout.nodes.find((item) => item.node.id === selectedNodeId);
    return found ? found.node : model.root;
  }, [layout.nodes, selectedNodeId, model.root]);

  return (
    <div className="panel-inner">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Etkileşimli Sınıflandırma Ağacı (Decision Tree)</h2>
            <p className="card-subtitle">
              Kök düğümdeki soru en yüksek ayırt ediciliğe sahiptir. Sol dal{' '}
              <strong>Yanlış (0)</strong>, sağ dal <strong>Doğru (1)</strong> yolunu gösterir;
              düğümlere tıklayarak Gini ve öğrenci dağılımını inceleyin.
            </p>
          </div>

          <div className="toolbar">
            <span className="pill mono">
              <GitBranch size={14} aria-hidden="true" />
              Derinlik: {model.treeDepth} · {model.leafCount} yaprak
            </span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'nowrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                aria-label="Ağacı uzaklaştır"
                onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
              >
                <ZoomOut size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-sm mono"
                onClick={() => setZoom(1)}
              >
                %{Math.round(zoom * 100)}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                aria-label="Ağacı yakınlaştır"
                onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
              >
                <ZoomIn size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div
          className="scroll-region"
          tabIndex={0}
          role="region"
          aria-label="Etkileşimli karar ağacı diyagramı"
          style={{ background: 'var(--bg-canvas)', padding: '0.75rem', maxBlockSize: '560px' }}
        >
          <svg
            width={layout.width * zoom}
            height={layout.height * zoom}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            style={{ display: 'block', marginInline: 'auto' }}
            role="img"
            aria-label="Osmangazi Dil Kursu seviye tahmin karar ağacı"
          >
            {/* Kenarlar (Edges) */}
            {layout.nodes.map((item) => {
              if (item.parentX === undefined || item.parentY === undefined || !item.parentId) {
                return null;
              }
              const isHighlighted =
                activeNodeIds.has(item.node.id) && activeNodeIds.has(item.parentId);
              const midY = (item.parentY + item.y) / 2;
              const d = `M ${item.parentX} ${item.parentY + 26} C ${item.parentX} ${midY}, ${item.x} ${midY}, ${item.x} ${item.y - 26}`;
              const labelX = (item.parentX + item.x) / 2;
              const labelY = midY - 2;
              const isCorrectEdge = item.edgeLabel === '1';

              return (
                <g key={`edge-${item.node.id}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isHighlighted ? '#4f46e5' : '#cbd5e1'}
                    strokeWidth={isHighlighted ? 3.2 : 1.75}
                  />
                  <rect
                    x={labelX - 16}
                    y={labelY - 10}
                    width="32"
                    height="18"
                    rx="9"
                    fill={isCorrectEdge ? '#ecfdf3' : '#fef3f2'}
                    stroke={isCorrectEdge ? '#067647' : '#b42318'}
                    strokeWidth="1"
                  />
                  <text
                    x={labelX}
                    y={labelY + 3}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="var(--font-mono)"
                    fill={isCorrectEdge ? '#067647' : '#b42318'}
                  >
                    {isCorrectEdge ? '1' : '0'}
                  </text>
                </g>
              );
            })}

            {/* Düğümler (Nodes) */}
            {layout.nodes.map((item) => {
              const { node, x, y } = item;
              const isOnActivePath = activeNodeIds.has(node.id);
              const isSelected = selectedNode.id === node.id;

              if (node.kind === 'split') {
                const q = QUESTIONS[node.questionIndex];
                return (
                  <g
                    key={node.id}
                    transform={`translate(${x}, ${y})`}
                    style={{ cursor: 'pointer' }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Karar düğümü ${q.code}, derinlik ${node.depth}, ${node.sampleCount} öğrenci, Gini ${node.gini.toFixed(2)}`}
                    onClick={() => setSelectedNodeId(node.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedNodeId(node.id);
                      }
                    }}
                  >
                    <rect
                      x="-54"
                      y="-26"
                      width="108"
                      height="52"
                      rx="11"
                      fill={isOnActivePath ? '#eef2ff' : '#ffffff'}
                      stroke={isSelected ? '#f97316' : isOnActivePath ? '#4f46e5' : '#cbd5e1'}
                      strokeWidth={isSelected ? 3 : isOnActivePath ? 2.4 : 1.4}
                    />
                    <text
                      x="0"
                      y="-5"
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="700"
                      fontFamily="var(--font-mono)"
                      fill="#1a2321"
                    >
                      {q.code} ({q.targetLevel})
                    </text>
                    <text
                      x="0"
                      y="13"
                      textAnchor="middle"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fill="#485652"
                    >
                      n={node.sampleCount} · G={node.gini.toFixed(2)}
                    </text>
                  </g>
                );
              }

              const palette = LEVEL_COLORS[node.predictedLevel];
              return (
                <g
                  key={node.id}
                  transform={`translate(${x}, ${y})`}
                  style={{ cursor: 'pointer' }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Yaprak düğüm tahmin ${node.predictedLevel}, güven yüzde ${Math.round(node.confidence * 100)}, ${node.sampleCount} öğrenci`}
                  onClick={() => setSelectedNodeId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNodeId(node.id);
                    }
                  }}
                >
                  <rect
                    x="-46"
                    y="-25"
                    width="92"
                    height="50"
                    rx="14"
                    fill={palette.bg}
                    stroke={isSelected ? '#f97316' : isOnActivePath ? '#4f46e5' : palette.stroke}
                    strokeWidth={isSelected ? 3 : isOnActivePath ? 2.8 : 1.5}
                  />
                  <text
                    x="0"
                    y="-4"
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fontFamily="var(--font-mono)"
                    fill={palette.text}
                  >
                    {node.predictedLevel}
                  </text>
                  <text
                    x="0"
                    y="13"
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    fill="#485652"
                  >
                    %{Math.round(node.confidence * 100)} · n={node.sampleCount}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Seçili Düğüm İnceleyici */}
        <div
          className="card"
          style={{ marginBlockStart: '1rem', background: 'var(--bg-canvas)', padding: '1rem' }}
        >
          <div className="card-header" style={{ marginBlockEnd: '0.65rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Info size={16} color="var(--accent)" aria-hidden="true" />
              <h3 style={{ fontSize: '1rem' }}>
                {selectedNode.kind === 'split'
                  ? `Karar Düğümü: ${QUESTIONS[selectedNode.questionIndex].code} — ${QUESTIONS[selectedNode.questionIndex].topic}`
                  : `Yaprak Düğüm: Tahmin ${selectedNode.predictedLevel}`}
              </h3>
            </div>
            <div className="toolbar">
              <span className="pill mono">Derinlik: {selectedNode.depth}</span>
              <span className="pill mono">Öğrenci: {selectedNode.sampleCount}</span>
              <span className="pill mono">Gini: {selectedNode.gini.toFixed(3)}</span>
              {selectedNode.kind === 'split' && (
                <span className="pill pill-accent mono">
                  Kazanç: +{selectedNode.gain.toFixed(3)}
                </span>
              )}
            </div>
          </div>

          <div className="dist-bars">
            {CEFR_LEVELS.map((lvl) => {
              const count = selectedNode.distribution[lvl];
              const pct = selectedNode.sampleCount > 0 ? (count / selectedNode.sampleCount) * 100 : 0;
              return (
                <div key={lvl} className="dist-row">
                  <span className={`cefr-badge cefr-${lvl}`}>{lvl}</span>
                  <div className="bar-track" aria-hidden="true">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="mono" style={{ textAlign: 'end', color: 'var(--text-muted)' }}>
                    {count} (%{pct.toFixed(0)})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
