'use client'

import { useCallback, useMemo, useEffect } from 'react'
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  Connection,
  BackgroundVariant,
  EdgeChange,
  NodeChange,
  NodePositionChange,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import SkillNode from './SkillNode'

interface SkillTreeNode {
  _id: string
  label: string
  description?: string
  contentUrl?: string
  x: number
  y: number
  status?: string
  skilltreeId: string
}

interface SkillTreeEdge {
  _id: string
  source: string
  target: string
  skilltreeId: string
}

interface SkillTreeCanvasProps {
  nodes: SkillTreeNode[]
  edges: SkillTreeEdge[]
  onNodesChange?: (nodes: SkillTreeNode[]) => void
  onEdgeCreate?: (source: string, target: string) => void
  onEdgeDelete?: (edgeId: string) => void
  onNodeClick?: (nodeId: string) => void
  readOnly?: boolean
}

export default function SkillTreeCanvas({
  nodes: initialNodes,
  edges: initialEdges,
  onNodesChange,
  onEdgeCreate,
  onEdgeDelete,
  onNodeClick,
  readOnly = false
}: SkillTreeCanvasProps) {
  // Transform database nodes to React Flow format
  const reactFlowNodes: Node[] = useMemo(() => 
    initialNodes.map(node => ({
      id: node._id,
      type: 'skillNode',
      position: { x: node.x, y: node.y },
      data: {
        label: node.label,
        description: node.description,
        contentUrl: node.contentUrl,
        status: node.status || 'not-started',
        onClick: () => onNodeClick?.(node._id)
      },
    })), [initialNodes, onNodeClick]
  )

  // Transform database edges to React Flow format
  const reactFlowEdges: Edge[] = useMemo(() =>
    initialEdges.map(edge => ({
      id: edge._id,
      source: edge.source,
      target: edge.target,
      type: 'smoothstep',
      animated: false,
      style: { stroke: '#16a34a', strokeWidth: 2 },
    })), [initialEdges]
  )

  const [nodes, setNodes, onReactFlowNodesChange] = useNodesState(reactFlowNodes)
  const [edges, setEdges, onReactFlowEdgesChange] = useEdgesState(reactFlowEdges)

  // Update React Flow nodes when database data changes
  useEffect(() => {
    setNodes(reactFlowNodes)
  }, [reactFlowNodes, setNodes])

  // Update React Flow edges when database data changes  
  useEffect(() => {
    setEdges(reactFlowEdges)
  }, [reactFlowEdges, setEdges])

  const handleEdgesChange = useCallback((changes: EdgeChange<Edge>[]) => {
    if (readOnly) return
    
    onReactFlowEdgesChange(changes)
    
    // Handle edge deletions
    if (onEdgeDelete) {
      changes.forEach((change) => {
        if (change.type === 'remove') {
          onEdgeDelete(change.id)
        }
      })
    }
  }, [onReactFlowEdgesChange, onEdgeDelete, readOnly])

  const onConnect = useCallback(
    (params: Connection) => {
      if (readOnly || !params.source || !params.target) return
      
      // Create edge in database
      if (onEdgeCreate) {
        onEdgeCreate(params.source, params.target)
      }
    },
    [onEdgeCreate, readOnly]
  )

  const handleNodesChange = useCallback((changes: NodeChange<Node>[]) => {
    if (readOnly) return
    
    onReactFlowNodesChange(changes)
    
    // Update parent component when nodes are moved
    if (onNodesChange) {
      const positionChanges = changes.filter((c): c is NodePositionChange => 
        c.type === 'position'
      )
      
      if (positionChanges.length > 0) {
        const updatedNodes = nodes.map(node => {
          const positionChange = positionChanges.find(c => c.id === node.id)
          
          if (positionChange && positionChange.position) {
            return {
              _id: node.id,
              label: node.data.label as string,
              description: node.data.description as string | undefined,
              contentUrl: node.data.contentUrl as string | undefined,
              x: positionChange.position.x,
              y: positionChange.position.y,
              status: node.data.status as string | undefined,
              skilltreeId: 'current' // This should be set by parent
            }
          }
          return {
            _id: node.id,
            label: node.data.label as string,
            description: node.data.description as string | undefined,
            contentUrl: node.data.contentUrl as string | undefined,
            x: node.position.x,
            y: node.position.y,
            status: node.data.status as string | undefined,
            skilltreeId: 'current'
          }
        })
        onNodesChange(updatedNodes)
      }
    }
  }, [nodes, onReactFlowNodesChange, onNodesChange, readOnly])

  const nodeTypes = useMemo(
    () => ({
      skillNode: SkillNode,
    }),
    []
  )

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={readOnly ? undefined : handleEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        className="bg-gray-50"
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
        elementsSelectable={!readOnly}
      >
        <Controls showInteractive={!readOnly} />
        <MiniMap
          nodeColor={(node) => {
            switch (node.data?.status) {
              case 'completed': return '#22c55e'
              case 'in-progress': return '#f59e0b'
              default: return '#6b7280'
            }
          }}
          className="!bg-white"
        />
        <Background 
          variant={BackgroundVariant.Dots} 
          gap={20} 
          size={1}
          color="#e5e7eb"
        />
      </ReactFlow>
    </div>
  )
}