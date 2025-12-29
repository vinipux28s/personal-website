import { useEffect, useRef, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import { useLogicHub } from '../api/signalr';
import type { LogicNode } from '../types/api';

// Color mappings for different node types
const nodeTypeColors: Record<string, { primary: string; secondary: string }> = {
  Default: { primary: '#0070f3', secondary: '#00c3ff' },
  Project: { primary: '#10b981', secondary: '#34d399' },
  Skill: { primary: '#8b5cf6', secondary: '#a78bfa' },
  Achievement: { primary: '#f59e0b', secondary: '#fbbf24' },
  Connection: { primary: '#ec4899', secondary: '#f472b6' },
};

export function LogicStream() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localNodesRef = useRef<LogicNode[]>([]);
  const [isInteractive, setIsInteractive] = useState(false);
  const animationFrameRef = useRef<number>(0);

  // SignalR hub connection
  const {
    nodes: hubNodes,
    activeConnections,
    isConnected,
    connectionError,
    updateNodePosition,
    addNode,
  } = useLogicHub({ autoConnect: true });

  // Initialize local nodes when hub provides data, or use defaults
  // Use a ref to track if we've initialized from hub data
  const initializedFromHubRef = useRef(false);
  
  useEffect(() => {
    // Only initialize from hub data once, then let local updates handle it
    if (hubNodes.length > 0 && !initializedFromHubRef.current) {
      localNodesRef.current = hubNodes.map(node => ({ ...node }));
      initializedFromHubRef.current = true;
    } else if (localNodesRef.current.length === 0) {
      // Initialize with default nodes if no hub data
      const canvas = canvasRef.current;
      if (!canvas) return;

      const nodeCount = 12;
      localNodesRef.current = [];
      for (let i = 0; i < nodeCount; i++) {
        const node: LogicNode = {
          id: i,
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          connections: [],
          type: 'Default',
        };

        // Create connections to 2-3 other nodes
        const numConnections = Math.floor(Math.random() * 2) + 2;
        for (let j = 0; j < numConnections; j++) {
          const targetId = Math.floor(Math.random() * nodeCount);
          if (targetId !== i && !node.connections.includes(targetId)) {
            node.connections.push(targetId);
          }
        }

        localNodesRef.current.push(node);
      }
    }
  }, [hubNodes]);

  // Handle incoming node updates from other clients (merge, don't replace)
  useEffect(() => {
    if (!initializedFromHubRef.current || hubNodes.length === 0) return;
    
    hubNodes.forEach(hubNode => {
      const localNode = localNodesRef.current.find(n => n.id === hubNode.id);
      if (localNode) {
        // Only update if the hub position is significantly different (from another client)
        const dx = Math.abs(localNode.x - hubNode.x);
        const dy = Math.abs(localNode.y - hubNode.y);
        // Only apply remote updates if they moved significantly (indicates another user moved it)
        if (dx > 50 || dy > 50) {
          localNode.x = hubNode.x;
          localNode.y = hubNode.y;
          localNode.vx = hubNode.vx;
          localNode.vy = hubNode.vy;
        }
      } else {
        // New node from another client
        localNodesRef.current.push({ ...hubNode });
      }
    });
  }, [hubNodes]);

  // Sync node position changes back to hub (throttled)
  const lastSyncRef = useRef<number>(0);
  const syncNodeToHub = useCallback((node: LogicNode) => {
    const now = Date.now();
    if (isConnected && now - lastSyncRef.current > 100) {
      lastSyncRef.current = now;
      updateNodePosition(node.id, node.x, node.y, node.vx, node.vy);
    }
  }, [isConnected, updateNodePosition]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      localNodesRef.current.forEach((node) => {
        const dx = mouseX - node.x;
        const dy = mouseY - node.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 100) {
          node.vx += dx * 0.0005;
          node.vy += dy * 0.0005;
          syncNodeToHub(node);
        }
      });
    };

    const handleClick = async (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Try to add node via SignalR if connected
      if (isConnected) {
        await addNode(clickX, clickY, undefined, 'Default');
      } else {
        // Fallback to local node creation
        const newNode: LogicNode = {
          id: localNodesRef.current.length,
          x: clickX,
          y: clickY,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          connections: [],
          type: 'Default',
        };

        // Connect to nearest nodes
        localNodesRef.current.forEach((node) => {
          const dx = node.x - clickX;
          const dy = node.y - clickY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < 150) {
            newNode.connections.push(node.id);
          }
        });

        localNodesRef.current.push(newNode);

        // Limit number of nodes
        if (localNodesRef.current.length > 20) {
          localNodesRef.current.shift();
        }
      }
    };

    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update and draw nodes
      localNodesRef.current.forEach((node) => {
        // Update position
        node.x += node.vx;
        node.y += node.vy;

        // Apply friction
        node.vx *= 0.98;
        node.vy *= 0.98;

        // Bounce off edges
        if (node.x < 0 || node.x > canvas.width) {
          node.vx *= -0.8;
          node.x = Math.max(0, Math.min(canvas.width, node.x));
        }
        if (node.y < 0 || node.y > canvas.height) {
          node.vy *= -0.8;
          node.y = Math.max(0, Math.min(canvas.height, node.y));
        }

        // Get colors based on node type
        const colors = nodeTypeColors[node.type || 'Default'] || nodeTypeColors.Default;

        // Draw connections
        node.connections.forEach((targetId) => {
          const target = localNodesRef.current.find(n => n.id === targetId);
          if (target) {
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(target.x, target.y);
            
            const gradient = ctx.createLinearGradient(node.x, node.y, target.x, target.y);
            gradient.addColorStop(0, `${colors.primary}4D`);
            gradient.addColorStop(1, `${colors.secondary}4D`);
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        });

        // Draw node
        ctx.beginPath();
        ctx.arc(node.x, node.y, 6, 0, Math.PI * 2);
        const nodeGradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, 6);
        nodeGradient.addColorStop(0, colors.primary);
        nodeGradient.addColorStop(1, colors.secondary);
        ctx.fillStyle = nodeGradient;
        ctx.fill();

        // Draw glow
        ctx.beginPath();
        ctx.arc(node.x, node.y, 12, 0, Math.PI * 2);
        const glowGradient = ctx.createRadialGradient(node.x, node.y, 6, node.x, node.y, 12);
        glowGradient.addColorStop(0, `${colors.primary}4D`);
        glowGradient.addColorStop(1, `${colors.primary}00`);
        ctx.fillStyle = glowGradient;
        ctx.fill();

        // Draw label if present
        if (node.label) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.font = '10px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(node.label, node.x, node.y + 20);
        }
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isConnected, addNode, syncNodeToHub]);

  return (
    <div className="relative">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="mb-2 text-white">Interactive Logic Stream</h3>
          <p className="text-sm text-gray-500">
            Real-time collaborative environment simulation • Click to add nodes
          </p>
        </div>
        <div className="flex items-center gap-3">
          {activeConnections > 0 && (
            <span className="text-xs text-gray-400">
              {activeConnections} active
            </span>
          )}
          <motion.div
            animate={{ opacity: isConnected ? [0.5, 1, 0.5] : 0.3 }}
            transition={{ duration: 2, repeat: Infinity }}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 ${
              isConnected 
                ? 'border-[#0070f3]/30 bg-[#0070f3]/10' 
                : connectionError 
                  ? 'border-red-500/30 bg-red-500/10'
                  : 'border-gray-500/30 bg-gray-500/10'
            }`}
          >
            <div className={`h-2 w-2 rounded-full ${
              isConnected ? 'bg-[#0070f3]' : connectionError ? 'bg-red-500' : 'bg-gray-500'
            }`} />
            <span className={`text-xs ${
              isConnected ? 'text-[#0070f3]' : connectionError ? 'text-red-400' : 'text-gray-400'
            }`}>
              {isConnected ? 'SignalR Active' : connectionError ? 'Disconnected' : 'Connecting...'}
            </span>
          </motion.div>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0a0a0f] to-[#14141c]">
        <canvas
          ref={canvasRef}
          className="h-[400px] w-full cursor-crosshair"
          onMouseEnter={() => setIsInteractive(true)}
          onMouseLeave={() => setIsInteractive(false)}
        />
      </div>
      {isInteractive && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 text-center text-xs text-gray-500"
        >
          Hover to interact • Click to spawn collaborative nodes
          {isConnected && ' • Synced with other viewers'}
        </motion.div>
      )}
    </div>
  );
}
